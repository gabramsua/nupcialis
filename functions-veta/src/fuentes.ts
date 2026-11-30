/**
 * Las fuentes que sube Carmen, a WOFF2 (REQUISITOS de Veta §6.4).
 *
 * El panel crea `fuentes/{id}` con una entrada por fichero (peso y estilo,
 * `url: null`) y sube el original a `fuentes/originales/<id>__<archivo>.<ext>`.
 * Aquí se convierte, se deja en `fuentes/web/<id>/<archivo>.woff2` (público) y
 * se apunta la URL. Las bodas que la usan se vuelven a proyectar.
 *
 * Como `vetaVariantesImagen`, en la región del bucket.
 */

import { onDocumentDeleted } from 'firebase-functions/v2/firestore';
import { onObjectFinalized } from 'firebase-functions/v2/storage';

import { app, bucket, db } from '../../functions/src/firebase';
import { getStorage } from 'firebase-admin/storage';
import { urlPublica } from '../../projects/veta/src/app/dominio/galeria';
import {
  idsDeRutaOriginalFuente,
  rutaWebFuente,
} from '../../projects/veta/src/app/dominio/fuentes';
import { aWoff2 } from './conversion-fuente';
import { reproyectarBodasConFuente } from './proyeccion-veta';
import { REGION, REGION_BUCKET } from './region';

export const vetaConvertirFuente = onObjectFinalized(
  { region: REGION_BUCKET, memory: '512MiB', timeoutSeconds: 120 },
  async (evento) => {
    const ids = idsDeRutaOriginalFuente(evento.data.name);
    if (!ids) return;
    const { fuenteId, archivoId } = ids;
    const ref = db().collection('fuentes').doc(fuenteId);

    try {
      const almacen = getStorage(app()).bucket(evento.data.bucket);
      const [original] = await almacen.file(evento.data.name).download();
      const woff2 = await aWoff2(original);
      const destino = rutaWebFuente(fuenteId, archivoId);
      await almacen.file(destino).save(woff2, {
        contentType: 'font/woff2',
        metadata: { cacheControl: 'public, max-age=31536000, immutable' },
        resumable: false,
      });
      await ref.update({
        [`ficheros.${archivoId}.url`]: urlPublica(almacen.name, destino),
        [`ficheros.${archivoId}.fallido`]: false,
      });
      await reproyectarBodasConFuente(fuenteId);
    } catch (error) {
      console.error('vetaConvertirFuente', fuenteId, archivoId, error);
      await ref.update({ [`ficheros.${archivoId}.fallido`]: true }).catch(() => undefined);
    }
  },
);

/** Borrar la fuente borra sus ficheros. Quitar un solo fichero lo hace el panel. */
export const vetaLimpiarFuenteBorrada = onDocumentDeleted(
  { document: 'fuentes/{id}', region: REGION },
  async (evento) => {
    const id = evento.params['id'];
    if (!/^[A-Za-z0-9-]{1,64}$/.test(id)) return;
    const almacen = bucket();
    await Promise.all([
      almacen.deleteFiles({ prefix: `fuentes/web/${id}/` }),
      almacen.deleteFiles({ prefix: `fuentes/originales/${id}__` }),
    ]);
  },
);
