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

import { onDocumentDeleted } from 'firebase-functions/v2/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onObjectFinalized } from 'firebase-functions/v2/storage';
import sharp from 'sharp';

import { EXIGIR_APP_CHECK, app, bucket, db } from '../../functions/src/firebase';
import { getStorage } from 'firebase-admin/storage';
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
    const id = idDeRutaOriginal(evento.data.name);
    if (id) await procesarImagen(id, evento.data.name, evento.data.bucket);
  },
);

/**
 * «Reintentar» desde la galería: vuelve a sacar las variantes de una imagen
 * cuyo original ya está subido (porque la función falló, o porque no estaba
 * desplegada cuando se subió). Solo el estudio.
 */
export const vetaReprocesarImagen = onCall<{ id?: unknown }>(
  {
    region: REGION,
    memory: '2GiB',
    timeoutSeconds: 300,
    cpu: 2,
    enforceAppCheck: EXIGIR_APP_CHECK,
  },
  async (peticion) => {
    const token = peticion.auth?.token;
    if (token?.['estudio'] !== true && token?.['superadmin'] !== true) {
      throw new HttpsError('permission-denied', 'No tienes permiso para esta operación.');
    }
    const id = typeof peticion.data?.id === 'string' ? peticion.data.id : '';
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id))
      throw new HttpsError('invalid-argument', 'Id no válido.');

    const almacen = bucket();
    for (const ext of ['png', 'jpg'] as const) {
      const ruta = `galeria/originales/${id}.${ext}`;
      const [existe] = await almacen.file(ruta).exists();
      if (existe) {
        await db().collection('galeria').doc(id).set({ fallida: false }, { merge: true });
        await procesarImagen(id, ruta, almacen.name);
        return { ok: true };
      }
    }
    // Sin original no hay nada que procesar: la ficha no sirve.
    throw new HttpsError('not-found', 'No está el original. Bórrala y súbela otra vez.');
  },
);

async function procesarImagen(id: string, ruta: string, nombreBucket: string): Promise<void> {
  const ref = db().collection('galeria').doc(id);
  try {
    const almacen = getStorage(app()).bucket(nombreBucket);
    const [original] = await almacen.file(ruta).download();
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
      await almacen.file(destino).save(webp, {
        contentType: 'image/webp',
        // Una variante no cambia nunca: si cambia la imagen, cambia el id.
        metadata: { cacheControl: 'public, max-age=31536000, immutable' },
        resumable: false,
      });
      variantes[String(ancho)] = urlPublica(almacen.name, destino);
    }

    await ref.set(
      { variantes, ancho: width ?? null, alto: height ?? null, fallida: false },
      { merge: true },
    );
    await reproyectarBodasConImagen(id);
  } catch (error) {
    // Cualquier fallo, también uno de configuración, deja la imagen como
    // «no se ha podido preparar» con su botón de reintentar: nunca
    // «Preparando…» para siempre.
    console.error('vetaVariantesImagen', id, error);
    await ref.set({ fallida: true }, { merge: true });
  }
}

export const vetaLimpiarImagenBorrada = onDocumentDeleted(
  { document: 'galeria/{id}', region: REGION },
  async (evento) => {
    const id = evento.params['id'];
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return;
    const almacen = bucket();
    await Promise.all([
      almacen.deleteFiles({ prefix: `galeria/variantes/${id}/` }),
      almacen.file(`galeria/originales/${id}.png`).delete({ ignoreNotFound: true }),
      almacen.file(`galeria/originales/${id}.jpg`).delete({ ignoreNotFound: true }),
    ]);
  },
);
