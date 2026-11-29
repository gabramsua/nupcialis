/**
 * Mantiene al día `weddings/{id}/public/site` en el proyecto de Veta.
 *
 * Es la proyección de Nupcialis tal cual (`functions/src/infra/proyeccion.ts`):
 * el mismo documento, el mismo saneado del HTML (regla de oro 4) y la misma
 * lista blanca de lo que sale al público. Veta solo pone los triggers, porque
 * las funciones de Nupcialis no se despliegan en veta-webs.
 *
 * Lo propio de Veta (programa en imagen y «Cómo llegar») va aparte, en
 * `public/veta` (`proyeccion-veta.ts`).
 */

import { onDocumentWritten } from 'firebase-functions/v2/firestore';

import { db } from '../../functions/src/firebase';
import { reconstruirProyeccion } from '../../functions/src/infra/proyeccion';
import { proyectarVeta } from './proyeccion-veta';
import { REGION } from './region';

function alCambiar(documento: string) {
  return onDocumentWritten({ document: documento, region: REGION }, async (evento) => {
    const weddingId = evento.params['weddingId'];
    // Si la boda se ha borrado, no hay nada que proyectar: lo limpia `limpieza.ts`.
    if (!weddingId || (documento === 'weddings/{weddingId}' && !evento.data?.after.exists)) return;
    await reconstruirProyeccion(weddingId);
    // Lo de Veta solo depende del documento de la boda (y de la galería, que
    // tiene su propio disparador en `galeria.ts`).
    if (documento === 'weddings/{weddingId}') {
      await proyectarVeta(weddingId);
      await slugActivo(evento.data?.after.get('slug'), weddingId);
    }
  });
}

export const vetaProyeccionBoda = alCambiar('weddings/{weddingId}');
export const vetaProyeccionFaqs = alCambiar('weddings/{weddingId}/faqs/{id}');
export const vetaProyeccionUbicaciones = alCambiar('weddings/{weddingId}/locations/{id}');
export const vetaProyeccionCronologia = alCambiar('weddings/{weddingId}/timelineEvents/{id}');

/**
 * Las bodas creadas antes de que el slug llevara `status: 'active'` salían «no
 * encontradas» en la web (la de Nupcialis trata un slug sin estado como en
 * cuarentena). Se arreglan solas en cuanto se tocan.
 */
async function slugActivo(slug: unknown, weddingId: string): Promise<void> {
  if (typeof slug !== 'string' || slug === '') return;
  const ref = db().collection('slugs').doc(slug);
  const datos = (await ref.get()).data();
  if (datos?.['weddingId'] === weddingId && datos['status'] !== 'active') {
    await ref.update({ status: 'active' });
  }
}
