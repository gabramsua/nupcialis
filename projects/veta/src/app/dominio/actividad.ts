/**
 * El registro de actividad del superadmin: qué ha hecho quién, en qué boda y
 * cuándo (Gabriel, 2026-12-10).
 *
 * Lo escribe el servidor (`functions-veta/src/actividad.ts`) cada vez que
 * alguien con sesión cambia una boda o el catálogo; el panel solo lo lee. Este
 * fichero es puro y lo comparten los dos: el servidor decide **qué operación**
 * fue a partir del antes y el después del documento, y el panel la cuenta en
 * palabras y agrupa las seguidas.
 *
 * Nunca entra nada de los invitados: las respuestas (`sobres`) y las claves
 * (`privado`) las escribe el servidor, y lo que escribe el servidor no se
 * registra.
 */

export type TipoOperacion =
  // La boda
  | 'bodaCreada'
  | 'bodaBorrada'
  | 'publicada'
  | 'aBorrador'
  | 'archivada'
  | 'reactivada'
  | 'direccion'
  | 'datos'
  | 'infoCompleta'
  | 'plantilla'
  | 'paleta'
  | 'fuentes'
  | 'portada'
  | 'secciones'
  | 'textos'
  | 'comoLlegar'
  | 'programa'
  | 'otros'
  // Lo de dentro de la boda (preguntas frecuentes, mapa, formulario…)
  | 'modulo'
  // El catálogo del estudio
  | 'catalogo';

export type Accion = 'creado' | 'editado' | 'borrado';

export interface Operacion {
  readonly tipo: TipoOperacion;
  /** Lo que hace falta para contarla: de qué a qué, qué campos, qué módulo… */
  readonly detalle: Readonly<Record<string, string>>;
}

type Doc = Readonly<Record<string, unknown>>;

/** Campos que tocan el servidor o el propio guardado y no dicen nada de lo que hizo nadie. */
const IGNORADOS = new Set([
  'updatedAt',
  'createdAt',
  'veta.imagenesUsadas',
  'veta.fuentesUsadas',
  'veta.respuestasActivadasEn',
  'counters',
  'loginCount',
  'quizPlayCount',
]);

/** Qué parte del documento de la boda es cada operación. El orden manda. */
const PARTES: readonly (readonly [TipoOperacion, readonly string[]])[] = [
  ['plantilla', ['theme.templateId']],
  ['paleta', ['theme.palette', 'veta.paleta']],
  ['fuentes', ['theme.fonts', 'veta.fuentes']],
  [
    'portada',
    ['theme.heroImagePath', 'theme.heroImageUrl', 'veta.portadaId', 'veta.portada', 'veta.fondo'],
  ],
  [
    'datos',
    [
      'couple',
      'weddingDate',
      'weddingTime',
      'ceremonyType',
      'veta.launchDate',
      'veta.venueId',
      'veta.churchId',
    ],
  ],
  ['secciones', ['content', 'modules', 'layout']],
  ['textos', ['veta.textos']],
  ['comoLlegar', ['veta.comoLlegar']],
  ['programa', ['veta.programa']],
];

/** El valor en una ruta con puntos: `theme.templateId`. */
function en(doc: Doc | undefined, ruta: string): unknown {
  let valor: unknown = doc;
  for (const parte of ruta.split('.')) {
    if (valor === null || typeof valor !== 'object') return undefined;
    valor = (valor as Record<string, unknown>)[parte];
  }
  return valor;
}

/** Igualdad por contenido, sin importar el orden de las claves. */
function igual(a: unknown, b: unknown): boolean {
  return estable(a) === estable(b);
}

function estable(valor: unknown): string {
  if (valor === undefined) return 'undefined';
  if (valor === null || typeof valor !== 'object') return JSON.stringify(valor);
  if (Array.isArray(valor)) return `[${valor.map(estable).join(',')}]`;
  // Un Timestamp de Firestore (o una Date) se compara por su instante.
  const t = valor as { toMillis?: () => number; getTime?: () => number };
  if (typeof t.toMillis === 'function') return `T${t.toMillis()}`;
  if (typeof t.getTime === 'function') return `T${t.getTime()}`;
  const o = valor as Record<string, unknown>;
  return `{${Object.keys(o)
    .sort()
    .map((k) => `${k}:${estable(o[k])}`)
    .join(',')}}`;
}

/** Las rutas (hasta dos niveles) que han cambiado, sin las ignoradas. */
export function rutasCambiadas(antes: Doc | undefined, despues: Doc | undefined): string[] {
  const rutas: string[] = [];
  const claves = new Set([...Object.keys(antes ?? {}), ...Object.keys(despues ?? {})]);
  for (const k of claves) {
    const a = antes?.[k];
    const d = despues?.[k];
    if (igual(a, d)) continue;
    const anidado = (v: unknown) => v !== null && typeof v === 'object' && !Array.isArray(v);
    if (anidado(a) || anidado(d)) {
      const sub = new Set([
        ...Object.keys((a as Doc | undefined) ?? {}),
        ...Object.keys((d as Doc | undefined) ?? {}),
      ]);
      const hijos = [...sub].filter(
        (s) => !igual(en(antes, `${k}.${s}`), en(despues, `${k}.${s}`)),
      );
      if (hijos.length > 0 && anidado(a) && anidado(d)) {
        rutas.push(...hijos.map((s) => `${k}.${s}`));
        continue;
      }
    }
    rutas.push(k);
  }
  return rutas.filter((r) => !IGNORADOS.has(r));
}

function texto(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function cambioDeEstado(antes: unknown, despues: unknown): TipoOperacion | null {
  if (antes === despues || typeof despues !== 'string') return null;
  if (despues === 'archived') return 'archivada';
  if (antes === 'archived') return 'reactivada';
  if (despues === 'active') return 'publicada';
  if (despues === 'draft') return 'aBorrador';
  return null;
}

/**
 * Qué operaciones hay en un cambio del documento de una boda. Una escritura
 * puede llevar varias (editar los datos cambia novios y dirección a la vez).
 */
export function operacionesDeBoda(antes: Doc | undefined, despues: Doc | undefined): Operacion[] {
  if (!antes && despues) return [{ tipo: 'bodaCreada', detalle: {} }];
  if (antes && !despues) return [{ tipo: 'bodaBorrada', detalle: {} }];
  if (!antes || !despues) return [];

  const ops: Operacion[] = [];
  const quedan = new Set(rutasCambiadas(antes, despues));
  const tomar = (prefijos: readonly string[]) => {
    const tocadas = [...quedan].filter((r) =>
      prefijos.some((p) => r === p || r.startsWith(`${p}.`) || p.startsWith(`${r}.`)),
    );
    for (const r of tocadas) quedan.delete(r);
    return tocadas;
  };

  if (tomar(['status']).length > 0) {
    const tipo = cambioDeEstado(antes['status'], despues['status']);
    if (tipo) ops.push({ tipo, detalle: {} });
  }
  if (tomar(['slug']).length > 0) {
    ops.push({
      tipo: 'direccion',
      detalle: { antes: texto(antes['slug']), despues: texto(despues['slug']) },
    });
  }
  if (tomar(['veta.infoCompleta']).length > 0) {
    ops.push({
      tipo: 'infoCompleta',
      detalle: { valor: en(despues, 'veta.infoCompleta') === true ? 'si' : 'no' },
    });
  }
  for (const [tipo, prefijos] of PARTES) {
    const tocadas = tomar(prefijos);
    if (tocadas.length === 0) continue;
    if (tipo === 'plantilla') {
      ops.push({
        tipo,
        detalle: {
          antes: texto(en(antes, 'theme.templateId')),
          despues: texto(en(despues, 'theme.templateId')),
        },
      });
    } else if (tipo === 'textos' && tocadas.length > 0) {
      // Cuáles de los textos, un nivel más abajo de lo que mira `rutasCambiadas`.
      const a = (en(antes, 'veta.textos') ?? {}) as Doc;
      const d = (en(despues, 'veta.textos') ?? {}) as Doc;
      const cuales = [...new Set([...Object.keys(a), ...Object.keys(d)])].filter(
        (k) => !igual(a[k], d[k]),
      );
      ops.push({ tipo, detalle: { cuales: cuales.join(',') } });
    } else {
      ops.push({ tipo, detalle: { campos: tocadas.join(',') } });
    }
  }
  if (quedan.size > 0) ops.push({ tipo: 'otros', detalle: { campos: [...quedan].join(',') } });
  return ops;
}

/** Lo que hay dentro de una boda y se registra. Lo demás (sobres, privado, public) no. */
export const MODULOS_DE_BODA = [
  'faqs',
  'formQuestions',
  'locations',
  'timelineEvents',
  'gifts',
  'accommodations',
  'weddingParty',
] as const;

/** Las colecciones del estudio que se registran. */
export const CATALOGOS = [
  'galeria',
  'carpetas',
  'lugares',
  'paletas',
  'fuentes',
  'plantillasFormulario',
  'plantillasFaq',
  'ajustes',
] as const;

export function accion(antes: unknown, despues: unknown): Accion {
  if (!antes) return 'creado';
  if (!despues) return 'borrado';
  return 'editado';
}

/**
 * Un cambio en el catálogo o en un módulo de la boda que no merece línea: el
 * servidor rellenando variantes de una imagen, o guardar sin cambiar nada.
 */
export function cambioVacio(antes: Doc | undefined, despues: Doc | undefined): boolean {
  return (
    antes !== undefined && despues !== undefined && rutasCambiadas(antes, despues).length === 0
  );
}

// ── Lo que se guarda y lo que lee el panel ───────────────────────────────────

/** `actividad/{id}`. */
export interface EntradaDeActividad {
  readonly id: string;
  readonly cuando: Date | null;
  readonly uid: string;
  readonly email: string;
  readonly tipo: TipoOperacion;
  readonly detalle: Readonly<Record<string, string>>;
  /** La boda, con el nombre que tenía entonces. */
  readonly boda: { readonly id: string; readonly nombre: string } | null;
  /** Lo del catálogo o del módulo: colección, id y nombre. */
  readonly objeto: {
    readonly coleccion: string;
    readonly id: string;
    readonly nombre: string;
    readonly accion: Accion;
  } | null;
}

/** Varias entradas seguidas iguales, en una línea: «editó los textos 12 veces». */
export interface GrupoDeActividad {
  readonly clave: string;
  readonly primera: EntradaDeActividad;
  readonly veces: number;
  readonly desde: Date | null;
  readonly hasta: Date | null;
}

const VENTANA_MS = 30 * 60_000;

function firma(e: EntradaDeActividad): string {
  return [
    e.uid,
    e.tipo,
    e.boda?.id ?? '',
    e.objeto?.coleccion ?? '',
    e.objeto?.id ?? '',
    e.objeto?.accion ?? '',
    e.tipo === 'textos' ? (e.detalle['cuales'] ?? '') : '',
  ].join('|');
}

/**
 * Junta las entradas seguidas de la misma persona, operación y boda si van a
 * menos de media hora unas de otras. Las entradas vienen de la más reciente a
 * la más antigua.
 */
export function agrupar(entradas: readonly EntradaDeActividad[]): GrupoDeActividad[] {
  const grupos: GrupoDeActividad[] = [];
  for (const e of entradas) {
    const ultimo = grupos.at(-1);
    const t = e.cuando?.getTime() ?? 0;
    const cerca = ultimo?.desde && Math.abs((ultimo.desde.getTime() ?? 0) - t) <= VENTANA_MS;
    if (ultimo && firma(ultimo.primera) === firma(e) && cerca) {
      grupos[grupos.length - 1] = { ...ultimo, veces: ultimo.veces + 1, desde: e.cuando };
    } else {
      grupos.push({ clave: e.id, primera: e, veces: 1, desde: e.cuando, hasta: e.cuando });
    }
  }
  return grupos;
}

// ── Filtros del panel ────────────────────────────────────────────────────────

export interface FiltroDeActividad {
  readonly texto: string;
  readonly bodaId: string | null;
  readonly tipo: TipoOperacion | 'catalogo' | null;
  readonly email: string | null;
  /** `AAAA-MM-DD`, incluidos. */
  readonly desde: string | null;
  readonly hasta: string | null;
}

export const SIN_FILTRO_DE_ACTIVIDAD: FiltroDeActividad = {
  texto: '',
  bodaId: null,
  tipo: null,
  email: null,
  desde: null,
  hasta: null,
};

function dia(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function normalizar(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function filtrarActividad(
  entradas: readonly EntradaDeActividad[],
  f: FiltroDeActividad,
): EntradaDeActividad[] {
  const palabras = normalizar(f.texto).split(/\s+/).filter(Boolean);
  return entradas.filter((e) => {
    if (f.bodaId && e.boda?.id !== f.bodaId) return false;
    if (f.tipo && e.tipo !== f.tipo) return false;
    if (f.email && e.email !== f.email) return false;
    if (f.desde && (!e.cuando || dia(e.cuando) < f.desde)) return false;
    if (f.hasta && (!e.cuando || dia(e.cuando) > f.hasta)) return false;
    if (palabras.length === 0) return true;
    const todo = normalizar(
      [e.email, e.boda?.nombre, e.objeto?.nombre, e.tipo, ...Object.values(e.detalle)].join(' '),
    );
    return palabras.every((p) => todo.includes(p));
  });
}
