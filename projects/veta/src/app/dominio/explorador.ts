/**
 * El explorador de las respuestas de los novios: quién viene, quién no, qué
 * menú, quién necesita autobús… con nombres, no solo números. Puro: sin
 * Angular ni WebCrypto, para probarlo entero.
 *
 * El formulario lo puede cambiar Carmen, así que nada aquí supone preguntas
 * fijas: cualquier pregunta con opciones se filtra por sus opciones, y
 * cualquiera de texto por «la ha contestado / no». Algunas tienen un **papel**
 * (el nombre, la asistencia, el menú…) que la pantalla aprovecha para destacar;
 * si no se encuentra, la pregunta sigue ahí como una más.
 */

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';

import { valorLegible, type RespuestaAbierta, type Textos } from './respuestas';

export type Rol = 'nombre' | 'asistencia' | 'menu' | 'alergias' | 'autobus' | 'alojamiento';

/** Los valores de filtro que no son opciones de la pregunta. */
export const SIN_RESPUESTA = '·sin';
export const CON_RESPUESTA = '·con';
export const SI = 'si';
export const NO = 'no';

/** Lo que el servidor apunta en `mapsTo` de las preguntas de fábrica. */
const POR_CAMPO: Readonly<Record<string, Rol>> = {
  rsvpStatus: 'asistencia',
  menu: 'menu',
  allergies: 'alergias',
  needsTransport: 'autobus',
  needsAccommodation: 'alojamiento',
};

/**
 * Si no viene `mapsTo` (preguntas creadas a mano, o un servidor de antes), por
 * el tipo y la etiqueta. En orden: el primero que encaja se queda el papel.
 */
const POR_ETIQUETA: readonly (readonly [Rol, readonly Pregunta['type'][], RegExp])[] = [
  ['asistencia', ['boolean'], /vendr|asist|vien[es]/i],
  ['menu', ['select', 'radio'], /men[uú]/i],
  ['alergias', ['text', 'textarea'], /alerg|intoler/i],
  ['autobus', ['boolean'], /autob[uú]s|\bbus\b/i],
  ['alojamiento', ['boolean'], /aloj|hotel|dormir/i],
  ['nombre', ['text'], /nombre/i],
];

/** El papel de cada pregunta, por id. Cada papel, como mucho una vez. */
export function rolesDe(preguntas: readonly Pregunta[]): ReadonlyMap<string, Rol> {
  const ordenadas = [...preguntas].sort((a, b) => a.order - b.order);
  const roles = new Map<string, Rol>();
  const usados = new Set<Rol>();
  const poner = (id: string, rol: Rol) => {
    if (roles.has(id) || usados.has(rol)) return;
    roles.set(id, rol);
    usados.add(rol);
  };

  for (const p of ordenadas) {
    const rol = p.mapsTo ? POR_CAMPO[p.mapsTo] : undefined;
    if (rol) poner(p.id, rol);
  }
  for (const [rol, tipos, patron] of POR_ETIQUETA) {
    const p = ordenadas.find(
      (x) => !roles.has(x.id) && tipos.includes(x.type) && patron.test(x.label),
    );
    if (p) poner(p.id, rol);
  }
  // Sin una pregunta que diga «nombre», la primera de texto corto: en Veta es
  // la primera del formulario, y sin ella las respuestas no tienen dueño.
  const primeraDeTexto = ordenadas.find((x) => !roles.has(x.id) && x.type === 'text');
  if (primeraDeTexto) poner(primeraDeTexto.id, 'nombre');
  return roles;
}

export interface Opcion {
  readonly valor: string;
  readonly etiqueta: string;
}

export interface Columna {
  readonly id: string;
  readonly pregunta: Pregunta;
  readonly rol: Rol | null;
  /** `opciones`: se filtra por cada opción. `texto`: por si la han contestado. */
  readonly clase: 'opciones' | 'texto';
  readonly opciones: readonly Opcion[];
}

export interface Fila {
  readonly id: string;
  readonly recibida: Date | null;
  readonly nombre: string;
  /** `null` si no hay pregunta de asistencia o no la contestó. */
  readonly asiste: boolean | null;
  /** Por pregunta, los valores de filtro de esta respuesta. */
  readonly valores: Readonly<Record<string, readonly string[]>>;
  /** Por pregunta, lo que leería una persona. Vacío si no contestó. */
  readonly textos: Readonly<Record<string, string>>;
  /** Todo junto y normalizado, para el buscador. */
  readonly busqueda: string;
  /** Cuántas respuestas hay con este mismo nombre (1 si es la única). */
  readonly repeticiones: number;
  /** La más reciente de las que llevan su nombre. */
  readonly esLaUltima: boolean;
}

export interface Tabla {
  readonly columnas: readonly Columna[];
  readonly filas: readonly Fila[];
  readonly roles: ReadonlyMap<string, Rol>;
  /** La columna de cada papel, si la hay. */
  readonly porRol: Readonly<Partial<Record<Rol, Columna>>>;
}

/** Minúsculas y sin tildes: «José» se encuentra escribiendo «jose». */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function vacio(valor: unknown): boolean {
  return (
    valor === undefined ||
    valor === null ||
    valor === '' ||
    (Array.isArray(valor) && valor.length === 0)
  );
}

function esSi(valor: unknown): boolean {
  return valor === true || valor === 'true';
}

function columnaDe(pregunta: Pregunta, rol: Rol | null, textos: Textos): Columna {
  switch (pregunta.type) {
    case 'boolean':
      return {
        id: pregunta.id,
        pregunta,
        rol,
        clase: 'opciones',
        opciones: [
          { valor: SI, etiqueta: textos.si },
          { valor: NO, etiqueta: textos.no },
        ],
      };
    case 'select':
    case 'radio':
    case 'checkbox':
      return {
        id: pregunta.id,
        pregunta,
        rol,
        clase: 'opciones',
        opciones: pregunta.options.map((o) => ({ valor: o.value, etiqueta: o.label })),
      };
    default:
      return { id: pregunta.id, pregunta, rol, clase: 'texto', opciones: [] };
  }
}

/** Los valores de filtro de una respuesta a una pregunta. */
export function valoresDe(columna: Columna, valor: unknown): readonly string[] {
  if (vacio(valor)) return [SIN_RESPUESTA];
  if (columna.clase === 'texto') return [CON_RESPUESTA];
  if (columna.pregunta.type === 'boolean') return [esSi(valor) ? SI : NO];
  return Array.isArray(valor) ? valor.map(String) : [String(valor)];
}

/**
 * Las preguntas en su orden, con las respuestas ya leídas. Las preguntas que
 * nadie ha contestado no salen: serían columnas vacías.
 */
export function construirTabla(
  preguntas: readonly Pregunta[],
  abiertas: readonly RespuestaAbierta[],
  textos: Textos,
): Tabla {
  const roles = rolesDe(preguntas);
  const contestadas = new Set(
    abiertas.flatMap((a) => Object.keys(a.respuestas).filter((k) => !vacio(a.respuestas[k]))),
  );
  const columnas = [...preguntas]
    .filter((p) => contestadas.has(p.id))
    .sort((a, b) => a.order - b.order)
    .map((p) => columnaDe(p, roles.get(p.id) ?? null, textos));

  const porRol: Partial<Record<Rol, Columna>> = {};
  for (const c of columnas) if (c.rol) porRol[c.rol] = c;

  const nombreDe = (a: RespuestaAbierta) => {
    const c = porRol.nombre;
    const v = c ? a.respuestas[c.id] : undefined;
    return typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '';
  };

  // Quien contesta dos veces (se permite: V-14) cuenta una, la última.
  const grupos = new Map<string, RespuestaAbierta[]>();
  for (const a of abiertas) {
    const clave = normalizar(nombreDe(a));
    if (clave === '') continue;
    grupos.set(clave, [...(grupos.get(clave) ?? []), a]);
  }
  const ultimaDe = new Map<string, string>();
  for (const [clave, lista] of grupos) {
    const ultima = lista.reduce((m, a) =>
      (a.recibida?.getTime() ?? 0) >= (m.recibida?.getTime() ?? 0) ? a : m,
    );
    ultimaDe.set(clave, ultima.id);
  }

  const filas = abiertas.map((a): Fila => {
    const nombre = nombreDe(a);
    const clave = normalizar(nombre);
    const valores: Record<string, readonly string[]> = {};
    const legibles: Record<string, string> = {};
    const asistencia = porRol.asistencia;
    const crudo = asistencia ? a.respuestas[asistencia.id] : undefined;
    const noViene = asistencia !== undefined && !vacio(crudo) && !esSi(crudo);
    for (const c of columnas) {
      // A quien no viene no se le pregunta el menú ni el autobús: no es que
      // no lo haya contestado, es que no le toca. No cuenta en «sin contestar».
      const noLeToca = noViene && c !== asistencia && vacio(a.respuestas[c.id]);
      valores[c.id] = noLeToca ? [] : valoresDe(c, a.respuestas[c.id]);
      const l = valorLegible(c.pregunta, a.respuestas[c.id], textos);
      legibles[c.id] = l === null ? '' : String(l);
    }
    return {
      id: a.id,
      recibida: a.recibida,
      nombre,
      asiste: asistencia && !vacio(crudo) ? esSi(crudo) : null,
      valores,
      textos: legibles,
      busqueda: normalizar(Object.values(legibles).join(' ')),
      repeticiones: clave === '' ? 1 : (grupos.get(clave)?.length ?? 1),
      esLaUltima: clave === '' || ultimaDe.get(clave) === a.id,
    };
  });

  return { columnas, filas, roles, porRol };
}

// ── Filtros ──────────────────────────────────────────────────────────────────

export interface Filtros {
  readonly texto: string;
  /** Por pregunta, los valores elegidos: dentro de una pregunta vale cualquiera. */
  readonly seleccion: Readonly<Record<string, readonly string[]>>;
  /** Contar a cada persona una vez, con su última respuesta. */
  readonly soloUltima: boolean;
}

export const SIN_FILTROS: Filtros = { texto: '', seleccion: {}, soloUltima: true };

/** Si la fila pasa los filtros. `excepto` ignora el de una pregunta (para sus recuentos). */
export function pasa(fila: Fila, filtros: Filtros, excepto?: string): boolean {
  if (filtros.soloUltima && !fila.esLaUltima) return false;
  const palabras = normalizar(filtros.texto).split(' ').filter(Boolean);
  if (palabras.some((p) => !fila.busqueda.includes(p))) return false;
  for (const [id, elegidos] of Object.entries(filtros.seleccion)) {
    if (id === excepto || elegidos.length === 0) continue;
    const suyos = fila.valores[id] ?? [SIN_RESPUESTA];
    if (!suyos.some((v) => elegidos.includes(v))) return false;
  }
  return true;
}

export function filtrar(filas: readonly Fila[], filtros: Filtros): readonly Fila[] {
  return filas.filter((f) => pasa(f, filtros));
}

/** Cuántos filtros de pregunta hay puestos (el buscador aparte). */
export function cuantosFiltros(filtros: Filtros): number {
  return Object.values(filtros.seleccion).filter((v) => v.length > 0).length;
}

/** Pone o quita un valor del filtro de una pregunta. */
export function alternar(filtros: Filtros, id: string, valor: string): Filtros {
  const actuales = filtros.seleccion[id] ?? [];
  const nuevos = actuales.includes(valor)
    ? actuales.filter((v) => v !== valor)
    : [...actuales, valor];
  return { ...filtros, seleccion: { ...filtros.seleccion, [id]: nuevos } };
}

/** Deja el filtro de una pregunta exactamente en estos valores, o lo quita si ya lo estaba. */
export function atajo(filtros: Filtros, id: string, valores: readonly string[]): Filtros {
  const actuales = filtros.seleccion[id] ?? [];
  const igual = actuales.length === valores.length && valores.every((v) => actuales.includes(v));
  return { ...filtros, seleccion: { ...filtros.seleccion, [id]: igual ? [] : [...valores] } };
}

export function atajoPuesto(filtros: Filtros, id: string, valores: readonly string[]): boolean {
  const actuales = filtros.seleccion[id] ?? [];
  return actuales.length === valores.length && valores.every((v) => actuales.includes(v));
}

export interface Faceta {
  readonly valor: string;
  readonly etiqueta: string;
  /** Cuántas quedarían eligiendo esto, con el resto de filtros como están. */
  readonly n: number;
  readonly elegida: boolean;
}

export interface TextosDeFiltro {
  readonly sinRespuesta: string;
  readonly conRespuesta: string;
}

/**
 * Las opciones de cada pregunta con su recuento. El recuento de una pregunta
 * no cuenta su propio filtro (si no, al elegir «Vegano» las demás opciones
 * marcarían 0 y no se podría añadir otra).
 */
export function facetas(
  columna: Columna,
  filas: readonly Fila[],
  filtros: Filtros,
  textos: TextosDeFiltro,
): readonly Faceta[] {
  const elegidos = filtros.seleccion[columna.id] ?? [];
  const base = filas.filter((f) => pasa(f, filtros, columna.id));
  const contar = (valor: string) =>
    base.filter((f) => (f.valores[columna.id] ?? []).includes(valor)).length;

  const opciones: Opcion[] =
    columna.clase === 'texto'
      ? [{ valor: CON_RESPUESTA, etiqueta: textos.conRespuesta }]
      : [...columna.opciones];
  // Valores que ya no son opción (Carmen la quitó después) también se ven.
  if (columna.clase === 'opciones') {
    const conocidos = new Set(opciones.map((o) => o.valor));
    for (const f of base) {
      for (const v of f.valores[columna.id] ?? []) {
        if (v !== SIN_RESPUESTA && !conocidos.has(v)) {
          conocidos.add(v);
          opciones.push({ valor: v, etiqueta: v });
        }
      }
    }
  }
  opciones.push({ valor: SIN_RESPUESTA, etiqueta: textos.sinRespuesta });

  return opciones
    .map((o) => ({ ...o, n: contar(o.valor), elegida: elegidos.includes(o.valor) }))
    .filter((f) => f.n > 0 || f.elegida || f.valor !== SIN_RESPUESTA);
}

// ── Orden y resumen ──────────────────────────────────────────────────────────

export type Orden = 'nombre' | 'recientes' | 'antiguas';

export function ordenar(filas: readonly Fila[], orden: Orden): readonly Fila[] {
  const t = (f: Fila) => f.recibida?.getTime() ?? 0;
  const copia = [...filas];
  switch (orden) {
    case 'nombre':
      return copia.sort(
        (a, b) =>
          (a.nombre === '' ? 1 : 0) - (b.nombre === '' ? 1 : 0) ||
          a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }),
      );
    case 'recientes':
      return copia.sort((a, b) => t(b) - t(a));
    case 'antiguas':
      return copia.sort((a, b) => t(a) - t(b));
  }
}

export type ResumenDeColumna =
  | {
      readonly clase: 'opciones';
      readonly columna: Columna;
      readonly opciones: readonly {
        readonly valor: string;
        readonly etiqueta: string;
        readonly filas: readonly Fila[];
      }[];
      readonly sinContestar: readonly Fila[];
    }
  | {
      readonly clase: 'texto';
      readonly columna: Columna;
      readonly entradas: readonly { readonly fila: Fila; readonly texto: string }[];
      /** Si es de números, cuánto suman. */
      readonly suma: number | null;
    };

/** Por pregunta, quién ha dicho qué (de las filas que se están viendo). */
export function resumir(columnas: readonly Columna[], filas: readonly Fila[]): ResumenDeColumna[] {
  const porNombre = ordenar(filas, 'nombre');
  return columnas
    .filter((c) => c.rol !== 'nombre')
    .map((columna): ResumenDeColumna => {
      if (columna.clase === 'opciones') {
        const conocidos = new Set(columna.opciones.map((o) => o.valor));
        const extra = [
          ...new Set(
            porNombre.flatMap((f) =>
              (f.valores[columna.id] ?? []).filter((v) => v !== SIN_RESPUESTA && !conocidos.has(v)),
            ),
          ),
        ].map((v) => ({ valor: v, etiqueta: v }));
        return {
          clase: 'opciones',
          columna,
          opciones: [...columna.opciones, ...extra].map((o) => ({
            ...o,
            filas: porNombre.filter((f) => (f.valores[columna.id] ?? []).includes(o.valor)),
          })),
          sinContestar: porNombre.filter((f) =>
            (f.valores[columna.id] ?? []).includes(SIN_RESPUESTA),
          ),
        };
      }
      const entradas = porNombre
        .map((fila) => ({ fila, texto: fila.textos[columna.id] ?? '' }))
        .filter((e) => e.texto !== '');
      const suma =
        columna.pregunta.type === 'number'
          ? entradas
              .map((e) => Number(e.texto))
              .filter(Number.isFinite)
              .reduce((s, n) => s + n, 0)
          : null;
      return { clase: 'texto', columna, entradas, suma };
    });
}
