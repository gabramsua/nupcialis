/**
 * Encontrar una acuarela para reutilizarla (Gabriel, 2026-12-02): por la
 * hacienda o la iglesia de la boda para la que se pintó, o escribiendo
 * cualquier cosa (los novios, la carpeta, el nombre de la imagen). Puro.
 *
 * La galería no guarda en cada imagen de qué lugar es. Lo que sí hay es la
 * carpeta de cada boda (`boda-<weddingId>`, ver `GaleriaStore.carpetaDeBoda`),
 * y de la boda sale su hacienda y su iglesia. Las carpetas que Carmen crea a
 * mano («Iglesias», «Varios») no tienen boda: se encuentran por el texto.
 */

import type { BodaDelListado } from './bodas';
import { normalizar } from './explorador';
import type { Carpeta, Imagen } from './galeria';

const PREFIJO_BODA = 'boda-';

export interface BodaDeCarpeta {
  readonly nombres: string;
  /** `AAAA-MM-DD`. */
  readonly fecha: string | null;
  readonly haciendaId: string | null;
  readonly haciendaNombre: string | null;
  readonly iglesiaId: string | null;
  readonly iglesiaNombre: string | null;
}

export interface FiltroGaleria {
  readonly texto: string;
  readonly haciendaId: string | null;
  readonly iglesiaId: string | null;
}

export const SIN_FILTRO_GALERIA: FiltroGaleria = { texto: '', haciendaId: null, iglesiaId: null };

export function filtroGaleriaPuesto(f: FiltroGaleria): boolean {
  return f.texto.trim() !== '' || f.haciendaId !== null || f.iglesiaId !== null;
}

/** La boda de cada carpeta de boda, por id de carpeta. */
export function bodasDeCarpetas(
  bodas: readonly BodaDelListado[],
): ReadonlyMap<string, BodaDeCarpeta> {
  return new Map(
    bodas.map((b) => [
      `${PREFIJO_BODA}${b.id}`,
      {
        nombres: [b.novio, b.novia].filter(Boolean).join(' y '),
        fecha: b.fecha || null,
        haciendaId: b.haciendaId,
        haciendaNombre: b.haciendaNombre,
        iglesiaId: b.iglesiaId,
        iglesiaNombre: b.iglesiaNombre,
      },
    ]),
  );
}

export interface GrupoGaleria {
  readonly carpeta: Carpeta;
  readonly boda: BodaDeCarpeta | null;
  readonly imagenes: readonly Imagen[];
}

/** Las carpetas con sus imágenes, y las huérfanas en una «sin carpeta» (id `''`). */
function grupos(
  carpetas: readonly Carpeta[],
  imagenes: readonly Imagen[],
  bodas: ReadonlyMap<string, BodaDeCarpeta>,
  sinCarpeta: string,
): GrupoGaleria[] {
  const ids = new Set(carpetas.map((c) => c.id));
  const huerfanas = imagenes.filter((i) => !ids.has(i.carpetaId));
  const todas: GrupoGaleria[] = carpetas.map((carpeta) => ({
    carpeta,
    boda: bodas.get(carpeta.id) ?? null,
    imagenes: imagenes.filter((i) => i.carpetaId === carpeta.id),
  }));
  if (huerfanas.length > 0) {
    todas.push({
      carpeta: { id: '', nombre: sinCarpeta, orden: Infinity },
      boda: null,
      imagenes: huerfanas,
    });
  }
  return todas;
}

/**
 * Lo que encaja con el filtro, agrupado por carpeta. Las carpetas de boda van
 * de la boda más reciente a la más antigua; las demás, al final.
 */
export function buscarEnGaleria(
  carpetas: readonly Carpeta[],
  imagenes: readonly Imagen[],
  bodas: ReadonlyMap<string, BodaDeCarpeta>,
  filtro: FiltroGaleria,
  sinCarpeta = '',
): readonly GrupoGaleria[] {
  const palabras = normalizar(filtro.texto).split(' ').filter(Boolean);
  return grupos(carpetas, imagenes, bodas, sinCarpeta)
    .filter(({ boda }) => {
      if (filtro.haciendaId !== null && boda?.haciendaId !== filtro.haciendaId) return false;
      if (filtro.iglesiaId !== null && boda?.iglesiaId !== filtro.iglesiaId) return false;
      return true;
    })
    .map((g) => {
      const deLaCarpeta = [
        g.carpeta.nombre,
        g.boda?.nombres,
        g.boda?.haciendaNombre,
        g.boda?.iglesiaNombre,
      ].join(' ');
      return {
        ...g,
        imagenes: g.imagenes.filter((i) => {
          const texto = normalizar(`${deLaCarpeta} ${i.nombre}`);
          return palabras.every((p) => texto.includes(p));
        }),
      };
    })
    .filter((g) => g.imagenes.length > 0)
    .sort(
      (a, b) =>
        (a.boda ? 0 : 1) - (b.boda ? 0 : 1) ||
        (b.boda?.fecha ?? '').localeCompare(a.boda?.fecha ?? '') ||
        a.carpeta.orden - b.carpeta.orden,
    );
}

/** Lo que hace falta de un sitio del catálogo: su acuarela asociada (V-20). */
export interface LugarConAcuarela {
  readonly id: string;
  readonly tipo: 'hacienda' | 'iglesia';
  readonly nombre: string;
  readonly imagenId?: string | null;
}

export interface AcuarelaDeLugar {
  readonly lugar: LugarConAcuarela;
  /** `null` si el sitio no tiene, o si la imagen ya no está en la galería. */
  readonly imagen: Imagen | null;
}

/**
 * La acuarela de cada sitio elegido en el filtro (V-20, opción C): lo primero
 * que se enseña al buscar por un sitio, porque es la que se reutiliza.
 */
export function acuarelasDeLosLugares(
  filtro: FiltroGaleria,
  lugares: readonly LugarConAcuarela[],
  imagenes: readonly Imagen[],
): readonly AcuarelaDeLugar[] {
  return [filtro.iglesiaId, filtro.haciendaId]
    .map((id) => lugares.find((l) => l.id === id))
    .filter((l): l is LugarConAcuarela => l !== undefined)
    .map((lugar) => ({
      lugar,
      imagen: imagenes.find((i) => i.id === lugar.imagenId) ?? null,
    }));
}

export interface LugarConImagenes {
  readonly id: string;
  readonly nombre: string;
  /** Imágenes en las carpetas de sus bodas. */
  readonly n: number;
}

/**
 * Las haciendas (o iglesias) que tienen alguna imagen en la galería —su
 * acuarela asociada o imágenes en las carpetas de sus bodas—, por nombre. Las
 * que no tienen ninguna no se ofrecen: elegirlas no daría nada.
 */
export function lugaresConImagenes(
  carpetas: readonly Carpeta[],
  imagenes: readonly Imagen[],
  bodas: ReadonlyMap<string, BodaDeCarpeta>,
  tipo: 'hacienda' | 'iglesia',
  catalogo: readonly LugarConAcuarela[] = [],
): readonly LugarConImagenes[] {
  const cuenta = new Map<string, LugarConImagenes>();
  const existe = new Set(imagenes.map((i) => i.id));
  for (const l of catalogo) {
    if (l.tipo === tipo && l.imagenId && existe.has(l.imagenId)) {
      cuenta.set(l.id, { id: l.id, nombre: l.nombre, n: 1 });
    }
  }
  for (const g of grupos(carpetas, imagenes, bodas, '')) {
    const id = tipo === 'hacienda' ? g.boda?.haciendaId : g.boda?.iglesiaId;
    const nombre = tipo === 'hacienda' ? g.boda?.haciendaNombre : g.boda?.iglesiaNombre;
    if (!id || !nombre || g.imagenes.length === 0) continue;
    const antes = cuenta.get(id);
    cuenta.set(id, { id, nombre, n: (antes?.n ?? 0) + g.imagenes.length });
  }
  return [...cuenta.values()].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }),
  );
}
