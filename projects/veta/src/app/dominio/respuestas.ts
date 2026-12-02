/**
 * Lo que hay dentro de un sobre y cómo se enseña a los novios (REQUISITOS de
 * Veta §7). Puro: sin WebCrypto, sin Angular.
 *
 * El sobre lleva las respuestas **ya validadas y limpias** en el navegador del
 * invitado: el servidor no puede validarlas porque no puede leerlas. Por eso al
 * abrirlo se vuelve a mirar todo como si viniera de fuera, que es lo que es.
 */

import type { Pregunta, Respuestas } from '@nupcialis/core/rsvp/rsvp-gateway';
import type { Celda, Hoja } from '@nupcialis/features/panel/invitados/exportacion';

export const VERSION_CONTENIDO = 1;

export interface ContenidoSobre {
  readonly v: typeof VERSION_CONTENIDO;
  /** Hora del navegador del invitado. La que manda es `creadoEn`, del servidor. */
  readonly enviadoEn: string;
  readonly respuestas: Respuestas;
}

export function contenidoNuevo(respuestas: Respuestas, ahora: Date): ContenidoSobre {
  return { v: VERSION_CONTENIDO, enviadoEn: ahora.toISOString(), respuestas };
}

/** `null` si lo que había dentro no es un contenido que conozcamos. */
export function leerContenido(valor: unknown): ContenidoSobre | null {
  if (valor === null || typeof valor !== 'object') return null;
  const c = valor as Record<string, unknown>;
  const r = c['respuestas'];
  if (c['v'] !== VERSION_CONTENIDO || r === null || typeof r !== 'object' || Array.isArray(r)) {
    return null;
  }
  return {
    v: VERSION_CONTENIDO,
    enviadoEn: typeof c['enviadoEn'] === 'string' ? c['enviadoEn'] : '',
    respuestas: r as Respuestas,
  };
}

/** Una respuesta abierta, con la fecha en que la recibió el servidor. */
export interface RespuestaAbierta {
  readonly id: string;
  readonly recibida: Date | null;
  readonly respuestas: Respuestas;
}

export interface Textos {
  readonly si: string;
  readonly no: string;
  readonly recibida: string;
}

/** El valor tal y como lo leería una persona: etiquetas, no códigos. */
export function valorLegible(pregunta: Pregunta, valor: unknown, textos: Textos): Celda {
  if (valor === undefined || valor === null || valor === '') return null;
  const etiqueta = (v: unknown) =>
    pregunta.options.find((o) => o.value === String(v))?.label ?? String(v);

  switch (pregunta.type) {
    case 'boolean':
      return valor === true || valor === 'true' ? textos.si : textos.no;
    case 'select':
    case 'radio':
      return etiqueta(valor);
    case 'checkbox':
      return Array.isArray(valor) && valor.length > 0 ? valor.map(etiqueta).join(', ') : null;
    case 'number': {
      const n = typeof valor === 'number' ? valor : Number(valor);
      return Number.isFinite(n) ? n : null;
    }
    default:
      return typeof valor === 'string' ? valor : String(valor);
  }
}

/** Las preguntas en su orden. Las que nadie ha contestado no ocupan columna. */
function columnasDe(
  preguntas: readonly Pregunta[],
  abiertas: readonly RespuestaAbierta[],
): readonly Pregunta[] {
  const contestadas = new Set(abiertas.flatMap((a) => Object.keys(a.respuestas)));
  return [...preguntas].filter((p) => contestadas.has(p.id)).sort((a, b) => a.order - b.order);
}

/** La hoja del Excel: una fila por respuesta, de la más antigua a la última. */
export function hojaDeRespuestas(
  preguntas: readonly Pregunta[],
  abiertas: readonly RespuestaAbierta[],
  textos: Textos,
  nombre: string,
): Hoja {
  const columnas = columnasDe(preguntas, abiertas);
  return {
    nombre,
    columnas: [
      { titulo: textos.recibida, ancho: 18 },
      ...columnas.map((p) => ({ titulo: p.label, ancho: p.type === 'textarea' ? 50 : 24 })),
    ],
    filas: abiertas.map((a) => [
      a.recibida ? fechaHora(a.recibida) : null,
      ...columnas.map((p) => valorLegible(p, a.respuestas[p.id], textos)),
    ]),
  };
}

/** `17:05 18/04/2026`, en la hora de Madrid: es la de la boda. */
export function fechaHora(fecha: Date): string {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('es-ES', {
      timeZone: 'Europe/Madrid',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(fecha)
      .map((p) => [p.type, p.value]),
  );
  return `${partes['hour']}:${partes['minute']} ${partes['day']}/${partes['month']}/${partes['year']}`;
}

/** El resumen de una pregunta: cuántos eligieron cada cosa, o cuánto suman. */
export type Resumen =
  | {
      readonly tipo: 'opciones';
      readonly pregunta: Pregunta;
      readonly cuentas: readonly { readonly etiqueta: string; readonly n: number }[];
    }
  | {
      readonly tipo: 'suma';
      readonly pregunta: Pregunta;
      readonly total: number;
      readonly n: number;
    }
  | { readonly tipo: 'textos'; readonly pregunta: Pregunta; readonly valores: readonly string[] };

export function resumenes(
  preguntas: readonly Pregunta[],
  abiertas: readonly RespuestaAbierta[],
  textos: Textos,
): readonly Resumen[] {
  return columnasDe(preguntas, abiertas).map((pregunta) => {
    const valores = abiertas
      .map((a) => a.respuestas[pregunta.id])
      .filter((v) => v !== undefined && v !== null && v !== '');

    switch (pregunta.type) {
      case 'boolean':
        return {
          tipo: 'opciones',
          pregunta,
          cuentas: [textos.si, textos.no].map((etiqueta) => ({
            etiqueta,
            n: valores.filter((v) => valorLegible(pregunta, v, textos) === etiqueta).length,
          })),
        };
      case 'select':
      case 'radio':
      case 'checkbox':
        return {
          tipo: 'opciones',
          pregunta,
          cuentas: pregunta.options.map((o) => ({
            etiqueta: o.label,
            n: valores.filter((v) =>
              (Array.isArray(v) ? v.map(String) : [String(v)]).includes(o.value),
            ).length,
          })),
        };
      case 'number': {
        const numeros = valores.map(Number).filter(Number.isFinite);
        return {
          tipo: 'suma',
          pregunta,
          total: numeros.reduce((s, n) => s + n, 0),
          n: numeros.length,
        };
      }
      default:
        return { tipo: 'textos', pregunta, valores: valores.map(String) };
    }
  });
}
