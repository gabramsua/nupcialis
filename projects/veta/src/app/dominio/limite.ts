/**
 * Un límite sencillo de peticiones por ventana de tiempo, para las funciones
 * públicas de Veta (enviar una respuesta, activar, leer las respuestas).
 *
 * No evita duplicados ni respuestas de broma —eso se decidió no evitarlo—,
 * solo que un script inunde una boda con miles de sobres. Puro, para probarlo
 * sin Firestore; la función guarda la ventana en un documento por IP.
 */

export interface Ventana {
  /** Milisegundos de época en que empezó la ventana. */
  readonly inicio: number;
  readonly cuenta: number;
}

export interface Limite {
  readonly maximo: number;
  readonly duracionMs: number;
}

export interface Decision {
  readonly permitido: boolean;
  /** Lo que hay que guardar si se permite. */
  readonly siguiente: Ventana;
  /** Cuánto falta para poder volver a intentarlo, si no se permite. */
  readonly esperaMs: number;
}

export function decidir(ventana: Ventana | null, ahora: number, limite: Limite): Decision {
  const caducada =
    !ventana || ahora - ventana.inicio >= limite.duracionMs || ahora < ventana.inicio;
  const actual: Ventana = caducada ? { inicio: ahora, cuenta: 0 } : ventana;

  if (actual.cuenta >= limite.maximo) {
    return {
      permitido: false,
      siguiente: actual,
      esperaMs: actual.inicio + limite.duracionMs - ahora,
    };
  }
  return {
    permitido: true,
    siguiente: { inicio: actual.inicio, cuenta: actual.cuenta + 1 },
    esperaMs: 0,
  };
}

/** Lo que venga de Firestore, o `null` si no tiene la forma. */
export function leerVentana(datos: unknown): Ventana | null {
  if (typeof datos !== 'object' || datos === null) return null;
  const d = datos as Record<string, unknown>;
  const inicio = d['inicio'];
  const cuenta = d['cuenta'];
  if (typeof inicio !== 'number' || typeof cuenta !== 'number') return null;
  return { inicio, cuenta };
}

/** Los límites de cada función. Generosos: una familia entera desde el mismo wifi. */
export const LIMITES = {
  enviar: { maximo: 30, duracionMs: 60 * 60 * 1000 },
  leer: { maximo: 60, duracionMs: 60 * 60 * 1000 },
  activar: { maximo: 10, duracionMs: 60 * 60 * 1000 },
} as const satisfies Record<string, Limite>;
