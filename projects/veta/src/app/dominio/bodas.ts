/**
 * El listado de bodas de Carmen (REQUISITOS de Veta §4.2): filtrar por todos
 * los campos y agrupar por hacienda, iglesia o «info completa».
 *
 * Puro y sin Firebase: con las decenas de bodas que lleva un estudio al año,
 * todo cabe en memoria y filtrar en el navegador responde al teclear, sin una
 * consulta ni un índice por cada combinación de filtros.
 */

import { normalizarSlug, validarSlug, type ResultadoSlug } from '@nupcialis/core/tenant/slug';

import type { EstadoBoda } from './avisos';

export interface BodaDelListado {
  readonly id: string;
  readonly slug: string;
  readonly novio: string;
  readonly novia: string;
  /** `AAAA-MM-DD`. */
  readonly fecha: string;
  /** `AAAA-MM-DD`, o `null` si aún no se sabe. */
  readonly lanzamiento: string | null;
  readonly haciendaId: string | null;
  readonly haciendaNombre: string | null;
  /** Sin iglesia es una ceremonia civil. */
  readonly iglesiaId: string | null;
  readonly iglesiaNombre: string | null;
  readonly status: EstadoBoda;
  readonly infoCompleta: boolean;
  /** Para el chip «sin activar». Opcionales: el dominio del listado no los necesita. */
  readonly confirmacionVisible?: boolean;
  readonly respuestasActivadas?: boolean;
}

/** Cada campo vacío (`undefined` o `null`) es «sin filtro». */
export interface FiltroBodas {
  readonly texto?: string;
  readonly fechaDesde?: string | null;
  readonly fechaHasta?: string | null;
  readonly lanzamientoDesde?: string | null;
  readonly lanzamientoHasta?: string | null;
  /** Un id, o `'ninguna'` para las que no tienen. */
  readonly haciendaId?: string | null;
  readonly iglesiaId?: string | null;
  /** Un estado, o `'vigentes'`: en borrador y publicadas (las que se trabajan). */
  readonly status?: FiltroDeEstado | null;
  readonly infoCompleta?: boolean | null;
}

export type FiltroDeEstado = EstadoBoda | 'vigentes';

/**
 * Con lo que abre el listado: las vigentes, en borrador y publicadas, que son
 * las que se trabajan. Las archivadas, eligiéndolas (Gabriel, 2026-12-01).
 */
export const FILTRO_INICIAL: FiltroBodas = { status: 'vigentes' };

/** ¿Tiene algo distinto del inicial? Es lo que «Quitar filtros» deshace. */
export function filtroTocado(filtro: FiltroBodas): boolean {
  const claves = new Set([...Object.keys(filtro), ...Object.keys(FILTRO_INICIAL)]);
  const normal = (v: unknown) => (v === undefined || v === '' ? null : v);
  return [...claves].some(
    (k) =>
      normal(filtro[k as keyof FiltroBodas]) !== normal(FILTRO_INICIAL[k as keyof FiltroBodas]),
  );
}

export const SIN_LUGAR = 'ninguna';

/** Minúsculas y sin tildes: «Maria» encuentra a «María». */
export function plegar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function filtrarBodas(
  bodas: readonly BodaDelListado[],
  filtro: FiltroBodas,
): readonly BodaDelListado[] {
  const palabras = plegar(filtro.texto ?? '')
    .split(/\s+/)
    .filter((p) => p !== '');

  return bodas.filter((b) => {
    if (palabras.length > 0) {
      const donde = plegar(
        [b.novio, b.novia, b.slug, b.haciendaNombre ?? '', b.iglesiaNombre ?? ''].join(' '),
      );
      // Todas las palabras, en cualquier orden: «ana cortijo» encuentra a Ana en
      // el Cortijo aunque una esté en los nombres y la otra en la hacienda.
      if (!palabras.every((p) => donde.includes(p))) return false;
    }

    if (!enRango(b.fecha, filtro.fechaDesde, filtro.fechaHasta)) return false;

    if (filtro.lanzamientoDesde || filtro.lanzamientoHasta) {
      if (b.lanzamiento === null) return false;
      if (!enRango(b.lanzamiento, filtro.lanzamientoDesde, filtro.lanzamientoHasta)) return false;
    }

    if (!casaLugar(b.haciendaId, filtro.haciendaId)) return false;
    if (!casaLugar(b.iglesiaId, filtro.iglesiaId)) return false;
    if (filtro.status === 'vigentes') {
      if (b.status === 'archived') return false;
    } else if (filtro.status && b.status !== filtro.status) {
      return false;
    }
    if (typeof filtro.infoCompleta === 'boolean' && b.infoCompleta !== filtro.infoCompleta) {
      return false;
    }

    return true;
  });
}

/** Las fechas `AAAA-MM-DD` se ordenan como texto: no hace falta convertirlas. */
function enRango(fecha: string, desde?: string | null, hasta?: string | null): boolean {
  if (desde && fecha < desde) return false;
  if (hasta && fecha > hasta) return false;
  return true;
}

function casaLugar(id: string | null, filtro?: string | null): boolean {
  if (!filtro) return true;
  if (filtro === SIN_LUGAR) return id === null;
  return id === filtro;
}

/** Por fecha de boda, la más próxima primero; los nombres desempatan. */
export function ordenarPorFecha(bodas: readonly BodaDelListado[]): readonly BodaDelListado[] {
  return [...bodas].sort(
    (a, b) => a.fecha.localeCompare(b.fecha) || a.novia.localeCompare(b.novia, 'es'),
  );
}

export type AgruparPor = 'hacienda' | 'iglesia' | 'infoCompleta';

export interface GrupoDeBodas {
  /** Id del lugar, `'ninguna'`, o `'si'`/`'no'` para la info completa. */
  readonly clave: string;
  /** El nombre que se enseña; `null` cuando lo pone la traducción (sin lugar, sí, no). */
  readonly nombre: string | null;
  readonly bodas: readonly BodaDelListado[];
}

/**
 * Agrupa respetando el orden de fecha dentro de cada grupo.
 *
 * Los grupos van por nombre, y «sin hacienda» o «sin iglesia» (civil) al final:
 * es el cajón de lo que falta por decidir, no un lugar más. En «info completa»
 * va primero el «no», que es el que pide trabajo.
 */
export function agruparBodas(
  bodas: readonly BodaDelListado[],
  por: AgruparPor,
): readonly GrupoDeBodas[] {
  const grupos = new Map<string, { nombre: string | null; bodas: BodaDelListado[] }>();

  for (const boda of ordenarPorFecha(bodas)) {
    const { clave, nombre } = claveDeGrupo(boda, por);
    const grupo = grupos.get(clave) ?? { nombre, bodas: [] };
    grupo.bodas.push(boda);
    grupos.set(clave, grupo);
  }

  const lista = [...grupos.entries()].map(([clave, g]) => ({ clave, ...g }));

  if (por === 'infoCompleta') {
    return lista.sort((a, b) => (a.clave === 'no' ? -1 : b.clave === 'no' ? 1 : 0));
  }

  return lista.sort((a, b) => {
    if (a.clave === SIN_LUGAR) return 1;
    if (b.clave === SIN_LUGAR) return -1;
    return (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es');
  });
}

function claveDeGrupo(
  boda: BodaDelListado,
  por: AgruparPor,
): { clave: string; nombre: string | null } {
  switch (por) {
    case 'infoCompleta':
      return { clave: boda.infoCompleta ? 'si' : 'no', nombre: null };
    case 'hacienda':
      return boda.haciendaId
        ? { clave: boda.haciendaId, nombre: boda.haciendaNombre ?? boda.haciendaId }
        : { clave: SIN_LUGAR, nombre: null };
    case 'iglesia':
      return boda.iglesiaId
        ? { clave: boda.iglesiaId, nombre: boda.iglesiaNombre ?? boda.iglesiaId }
        : { clave: SIN_LUGAR, nombre: null };
  }
}

/**
 * El subdominio que se propone al escribir los nombres: «Juan» y «María» →
 * `juanymaria`. Carmen lo cambia si los novios quieren otro (§4.5).
 *
 * Sin guiones a propósito, que es como lo dicta la gente por teléfono. Si no
 * cabe, se queda en los nombres de pila.
 */
export function proponerSlug(novio: string, novia: string): string {
  const pila = (nombre: string) =>
    normalizarSlug(nombre.trim().split(/\s+/)[0] ?? '').replace(/-/g, '');
  const a = pila(novio);
  const b = pila(novia);
  if (!a || !b) return a || b;
  return `${a}y${b}`;
}

/**
 * Además de los reservados de Nupcialis (`www`, `admin`…), `webs`: el panel
 * vive en `<dominio>/webs`, y `webs.<dominio>` parecería la misma cosa.
 */
export const SLUGS_RESERVADOS_VETA: ReadonlySet<string> = new Set(['webs']);

export function validarSlugVeta(slug: string): ResultadoSlug {
  const base = validarSlug(slug);
  if (base.ok && SLUGS_RESERVADOS_VETA.has(slug)) return { ok: false, motivo: 'reservado' };
  return base;
}
