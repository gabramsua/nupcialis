/**
 * Con qué nace una boda de Veta (REQUISITOS de Veta §4.1 y §5).
 *
 * Lo mismo que siembra el alta de Nupcialis, recortado al plan de Veta: los
 * paneles que se reutilizan cuentan con encontrar módulos, secciones,
 * preguntas y FAQ, y una boda vacía los dejaría en blanco.
 *
 * Las semillas de fábrica salen del dominio de las funciones de Nupcialis
 * (`@funciones/dominio/...`), que es puro: así una mejora de las preguntas de
 * fábrica llega a las dos apps. Las plantillas propias de Carmen (V4.2, V4.3)
 * sustituirán a estas cuando existan.
 */

import { MODULOS, type ConfigModulo, type Modulo } from '@funciones/dominio/planes';
import {
  FAQS_FABRICA,
  PREGUNTAS_RSVP_FABRICA,
  type Faq,
  type PreguntaFormulario,
} from '@funciones/dominio/semillas';
import {
  SECCIONES_INICIALES,
  type Seccion,
  type TipoSeccion,
} from '@nupcialis/features/public-site/secciones/secciones';

/** Los módulos del plan de Veta. El resto existe apagado y oculto. */
export const MODULOS_VETA: readonly Modulo[] = [
  'publicSite',
  'rsvp',
  'map',
  'timeline',
  'faqs',
  'gifts',
  'buses',
];

export function modulosVeta(): Record<Modulo, ConfigModulo> {
  const salida = {} as Record<Modulo, ConfigModulo>;
  for (const modulo of MODULOS) {
    const activo = MODULOS_VETA.includes(modulo);
    salida[modulo] = { enabled: activo, visibility: activo ? 'visible' : 'hidden' };
  }
  return salida;
}

/**
 * Las secciones de la web, en el orden del encargo (§5.1). Los títulos son
 * datos editables, no textos de la interfaz: Carmen los cambia en «La Web».
 */
const SECCIONES_VETA: readonly (readonly [TipoSeccion, string])[] = [
  ['portada', ''],
  ['cronologia', 'Programa'],
  ['mapa', 'Cómo llegar'],
  ['buses', 'Autobuses'],
  ['rsvp', 'Confirmación'],
  ['preguntas', 'Preguntas frecuentes'],
  ['regalos', 'Regalos'],
];

export function seccionesVeta(): Seccion[] {
  return SECCIONES_VETA.map(([tipo, titulo], orden) => {
    const base = SECCIONES_INICIALES.find((s) => s.type === tipo);
    if (!base) throw new Error(`Nupcialis ya no tiene la sección ${tipo}`);
    return {
      ...base,
      enabled: true,
      order: orden,
      fields: titulo ? { ...base.fields, titulo } : { ...base.fields },
    };
  });
}

/**
 * El formulario es abierto: sin lista de invitados no sabemos quién contesta,
 * así que la primera pregunta es el nombre. Es de sistema: sin ella las
 * respuestas no sirven a los novios.
 */
export const PREGUNTA_NOMBRE: PreguntaFormulario = {
  key: 'nombre',
  label: 'Nombre y apellidos',
  // Sin «si venís varios…»: cada uno contesta el suyo (Gabriel, 2026-11-30).
  helpText: '',
  type: 'text',
  options: [],
  required: true,
  target: 'guest',
  mapsTo: null,
  visibleIf: null,
  order: 1,
  enabled: true,
  isSystem: true,
};

export function preguntasVeta(): PreguntaFormulario[] {
  return [PREGUNTA_NOMBRE, ...PREGUNTAS_RSVP_FABRICA.map((p, i) => ({ ...p, order: i + 2 }))];
}

export function faqsVeta(): Faq[] {
  // Sin categoría: en Veta son pocas y no se agrupan.
  return FAQS_FABRICA.map((f) => ({ ...f, category: '' }));
}

/**
 * La ceremonia (la iglesia) y la celebración (la hacienda) como fichas del mapa,
 * con el id fijo que usa Nupcialis para que «Cómo llegar» las encuentre. Sin
 * iglesia es civil y no hay ficha de ceremonia aparte.
 */
export interface UbicacionInicial {
  readonly id: 'ceremonia' | 'banquete';
  readonly type: 'ceremonia' | 'banquete';
  readonly name: string;
  readonly order: number;
}

export function ubicacionesVeta(
  iglesia: string | null,
  hacienda: string | null,
): UbicacionInicial[] {
  const sitios: UbicacionInicial[] = [];
  if (iglesia) sitios.push({ id: 'ceremonia', type: 'ceremonia', name: iglesia, order: 1 });
  if (hacienda) sitios.push({ id: 'banquete', type: 'banquete', name: hacienda, order: 2 });
  return sitios;
}
