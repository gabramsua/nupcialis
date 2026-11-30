/**
 * `weddings/{id}/public/veta`: lo propio de Veta en la web (programa en imagen,
 * «Cómo llegar», fuentes y textos), con las imágenes de la galería ya como `srcset` y el texto
 * saneado con el mismo código que Nupcialis (regla de oro 5).
 *
 * Va aparte de `public/site` para no tocar la proyección de Nupcialis: la web
 * de Veta lee las dos.
 */

import { sanearHtml } from '../../functions/src/dominio/html';
import { db } from '../../functions/src/firebase';
import {
  TEXTOS,
  MAX_TEXTO_BODA,
  leerTextosBoda,
  proyectarTextos,
} from '../../projects/veta/src/app/dominio/textos-boda';
import {
  fuentePublica,
  type FuentePublica,
  leerFuenteGuardada,
  leerFuentesDeBoda,
  precargada,
  type Fuente,
} from '../../projects/veta/src/app/dominio/fuentes';
import { leerVariantes } from '../../projects/veta/src/app/dominio/galeria';
import {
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

  const publica = proyectarWebVeta(web, imagenes);
  const elegidas = leerFuentesDeBoda(boda.get('veta.fuentes'));
  // El texto de «Cómo llegar» de antes (sin fuente) se lee como punto de partida.
  const textosGuardados = leerTextosBoda(
    boda.get('veta.textos'),
    boda.get('veta.comoLlegar.texto'),
  );
  const idsFuentes = new Set(
    [elegidas.titulos, elegidas.texto, ...TEXTOS.map((c) => textosGuardados[c].fuenteId)].filter(
      (x): x is string => !!x,
    ),
  );
  const cargadas = new Map<string, FuentePublica | null>();
  await Promise.all(
    [...idsFuentes].map(async (id) => cargadas.set(id, fuentePublica(await cargarFuente(id)))),
  );
  const fuente = (id: string | null) => (id ? (cargadas.get(id) ?? null) : null);

  const fuentes = { titulos: fuente(elegidas.titulos), texto: fuente(elegidas.texto) };
  // Los textos de la portada, «Cómo llegar», la iglesia y la hacienda: saneados aquí (regla 5).
  const textos = proyectarTextos(
    textosGuardados,
    (html) => sanearHtml(html, MAX_TEXTO_BODA),
    fuente,
  );
  await destino.set(
    JSON.parse(JSON.stringify({ ...publica, fuentes, textos })) as Record<string, unknown>,
  );
}

/** Cuando una imagen termina de procesarse, las bodas que la usan se vuelven a proyectar. */
export async function reproyectarBodasConImagen(imagenId: string): Promise<void> {
  const bodas = await db()
    .collection('weddings')
    .where('veta.imagenesUsadas', 'array-contains', imagenId)
    .get();
  await Promise.all(bodas.docs.map((b) => proyectarVeta(b.id)));
}

async function cargarFuente(id: string | null): Promise<Fuente | null> {
  if (!id) return null;
  const pre = precargada(id);
  if (pre) return pre;
  const snap = await db().collection('fuentes').doc(id).get();
  return snap.exists ? leerFuenteGuardada(id, snap.data() ?? {}) : null;
}

/** Cuando una fuente subida termina de convertirse, las bodas que la usan se vuelven a proyectar. */
export async function reproyectarBodasConFuente(fuenteId: string): Promise<void> {
  const bodas = await db()
    .collection('weddings')
    .where('veta.fuentesUsadas', 'array-contains', fuenteId)
    .get();
  await Promise.all(bodas.docs.map((b) => proyectarVeta(b.id)));
}
