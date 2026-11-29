/**
 * Mantiene al día `weddings/{id}/public/site` en el proyecto de Veta.
 *
 * Es la proyección de Nupcialis tal cual (`functions/src/infra/proyeccion.ts`):
 * el mismo documento, el mismo saneado del HTML (regla de oro 4) y la misma
 * lista blanca de lo que sale al público. Veta solo pone los triggers, porque
 * las funciones de Nupcialis no se despliegan en veta-webs.
 *
 * Lo propio de Veta (programa en imagen, «Cómo llegar» con plantillas, fuentes
 * y paleta de Carmen) se añadirá aquí encima cuando exista (V3.2, V3.3).
 */

import { onDocumentWritten } from 'firebase-functions/v2/firestore';

import { reconstruirProyeccion } from '../../functions/src/infra/proyeccion';
import { REGION } from './region';

function alCambiar(documento: string) {
  return onDocumentWritten({ document: documento, region: REGION }, async (evento) => {
    const weddingId = evento.params['weddingId'];
    // Si la boda se ha borrado, no hay nada que proyectar: lo limpia `limpieza.ts`.
    if (!weddingId || (documento === 'weddings/{weddingId}' && !evento.data?.after.exists)) return;
    await reconstruirProyeccion(weddingId);
  });
}

export const vetaProyeccionBoda = alCambiar('weddings/{weddingId}');
export const vetaProyeccionFaqs = alCambiar('weddings/{weddingId}/faqs/{id}');
export const vetaProyeccionUbicaciones = alCambiar('weddings/{weddingId}/locations/{id}');
export const vetaProyeccionCronologia = alCambiar('weddings/{weddingId}/timelineEvents/{id}');
