/**
 * Al borrar una boda desde el panel, el navegador borra su documento y su slug
 * (REQUISITOS de Veta §4.2). Firestore no borra solas las subcolecciones
 * —preguntas, FAQ, ubicaciones, sobres, claves, la proyección pública—, así
 * que esto se encarga del resto.
 *
 * Las imágenes de la galería **no** se tocan: son de Carmen y se reutilizan.
 */

import { onDocumentDeleted } from 'firebase-functions/v2/firestore';

import { db } from '../../functions/src/firebase';
import { REGION } from './region';

export const vetaLimpiarBodaBorrada = onDocumentDeleted(
  { document: 'weddings/{weddingId}', region: REGION },
  async (evento) => {
    const weddingId = evento.params['weddingId'];
    if (!weddingId) return;
    // `recursiveDelete` sobre el documento (ya borrado) recorre y borra sus
    // subcolecciones. Idempotente: si se repite el evento, no encuentra nada.
    await db().recursiveDelete(db().collection('weddings').doc(weddingId));
  },
);
