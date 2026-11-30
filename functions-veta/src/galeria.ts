/**
 * Las variantes WebP de la galería de Carmen (REQUISITOS de Veta §6.5, `V-06`).
 *
 * Carmen sube el original (3000 px, hasta 25 MB) a `galeria/originales/<id>.<ext>`
 * y ya ha creado `galeria/<id>` en Firestore. Al terminar la subida:
 *
 * 1. Se lee el original una vez y se sacan las cuatro variantes (480, 960, 1600
 *    y 2400 px en el lado largo; nunca se agranda).
 * 2. Se suben a `galeria/variantes/<id>/<ancho>.webp`, que se leen sin token.
 * 3. Se apuntan en `galeria/<id>`: ancho y alto del original y las URL. La
 *    pantalla de Carmen las ve llegar y la imagen pasa a poder usarse.
 *
 * Al borrar `galeria/<id>` se borran el original y las variantes.
 *
 * No se llama a sí misma: escribe en `variantes/`, que no dispara esta función
 * (`idDeRutaOriginal` solo acepta `originales/`).
 */

import { getStorage } from 'firebase-admin/storage';
import { onDocumentDeleted } from 'firebase-functions/v2/firestore';
import { onObjectFinalized } from 'firebase-functions/v2/storage';
import sharp from 'sharp';

import { db } from '../../functions/src/firebase';
import {
  ANCHOS,
  idDeRutaOriginal,
  rutaVariante,
  urlPublica,
} from '../../projects/veta/src/app/dominio/galeria';
import { reproyectarBodasConImagen } from './proyeccion-veta';
import { REGION, REGION_BUCKET } from './region';

export const vetaVariantesImagen = onObjectFinalized(
  { region: REGION_BUCKET, memory: '2GiB', timeoutSeconds: 300, cpu: 2 },
  async (evento) => {
    const ruta = evento.data.name;
    const id = idDeRutaOriginal(ruta);
    if (!id) return;

    const bucket = getStorage().bucket(evento.data.bucket);
    const ref = db().collection('galeria').doc(id);

    try {
      const [original] = await bucket.file(ruta).download();
      // `rotate()` sin argumentos endereza según el EXIF: una foto del móvil
      // no sale tumbada en la web.
      const base = sharp(original, { limitInputPixels: 80_000_000 }).rotate();
      const { width, height } = await base.metadata();

      const variantes: Record<string, string> = {};
      for (const ancho of ANCHOS) {
        const destino = rutaVariante(id, ancho);
        const webp = await base
          .clone()
          .resize({ width: ancho, height: ancho, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82, alphaQuality: 90 })
          .toBuffer();
        await bucket.file(destino).save(webp, {
          contentType: 'image/webp',
          // Una variante no cambia nunca: si cambia la imagen, cambia el id.
          metadata: { cacheControl: 'public, max-age=31536000, immutable' },
          resumable: false,
        });
        variantes[String(ancho)] = urlPublica(bucket.name, destino);
      }

      await ref.set(
        { variantes, ancho: width ?? null, alto: height ?? null, fallida: false },
        { merge: true },
      );
      await reproyectarBodasConImagen(id);
    } catch (error) {
      console.error('vetaVariantesImagen', id, error);
      await ref.set({ fallida: true }, { merge: true });
    }
  },
);

export const vetaLimpiarImagenBorrada = onDocumentDeleted(
  { document: 'galeria/{id}', region: REGION },
  async (evento) => {
    const id = evento.params['id'];
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return;
    const bucket = getStorage().bucket();
    await Promise.all([
      bucket.deleteFiles({ prefix: `galeria/variantes/${id}/` }),
      bucket.file(`galeria/originales/${id}.png`).delete({ ignoreNotFound: true }),
      bucket.file(`galeria/originales/${id}.jpg`).delete({ ignoreNotFound: true }),
    ]);
  },
);
