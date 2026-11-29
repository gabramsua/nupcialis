/**
 * `weddings/{id}/public/veta`: lo propio de Veta en la web (programa en imagen
 * y «Cómo llegar»), con las imágenes de la galería ya como `srcset` y el texto
 * saneado con el mismo código que Nupcialis (regla de oro 5).
 *
 * Va aparte de `public/site` para no tocar la proyección de Nupcialis: la web
 * de Veta lee las dos.
 */

import { sanearHtml } from '../../functions/src/dominio/html';
import { db } from '../../functions/src/firebase';
import { leerVariantes } from '../../projects/veta/src/app/dominio/galeria';
import {
  MAX_TEXTO_COMO_LLEGAR,
  imagenesUsadas,
  leerWebVeta,
  proyectarWebVeta,
  type ImagenParaProyectar,
} from '../../projects/veta/src/app/dominio/web-veta';

export async function proyectarVeta(weddingId: string): Promise<void> {
  const destino = db().doc(`weddings/${weddingId}/public/veta`);
  const boda = await db().doc(`weddings/${weddingId}`).get();
  if (!boda.exists) {
    await destino.delete();
    return;
  }

  const web = leerWebVeta(boda.get('veta'));
  const ids = imagenesUsadas(web);
  const docs = ids.length
    ? await db().getAll(...ids.map((id) => db().collection('galeria').doc(id)))
    : [];

  const imagenes = new Map<string, ImagenParaProyectar>();
  for (const d of docs) {
    if (!d.exists) continue;
    const ancho = d.get('ancho') as unknown;
    const alto = d.get('alto') as unknown;
    imagenes.set(d.id, {
      variantes: leerVariantes(d.get('variantes')),
      ancho: typeof ancho === 'number' ? ancho : null,
      alto: typeof alto === 'number' ? alto : null,
    });
  }

  const publica = proyectarWebVeta(web, imagenes, (html) =>
    sanearHtml(html, MAX_TEXTO_COMO_LLEGAR),
  );
  await destino.set(JSON.parse(JSON.stringify(publica)) as Record<string, unknown>);
}

/** Cuando una imagen termina de procesarse, las bodas que la usan se vuelven a proyectar. */
export async function reproyectarBodasConImagen(imagenId: string): Promise<void> {
  const bodas = await db()
    .collection('weddings')
    .where('veta.imagenesUsadas', 'array-contains', imagenId)
    .get();
  await Promise.all(bodas.docs.map((b) => proyectarVeta(b.id)));
}
