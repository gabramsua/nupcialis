/**
 * Los avisos del panel de Carmen (REQUISITOS de Veta §8).
 *
 * Tres umbrales, en días contados **desde la fecha de la boda** —no desde la de
 * lanzamiento, que es solo una referencia—:
 *
 * - **acuarelas**: faltan pocos días y la boda sigue en borrador sin acuarelas;
 * - **web**: faltan pocos días y la web no está publicada;
 * - **archivar**: ya pasó la boda hace tiempo y sigue publicada.
 *
 * Las fechas viajan como `AAAA-MM-DD` y se comparan como días de calendario. Con
 * instantes, una boda «el 14» saltaría o no según la hora a la que Carmen abra
 * el panel y la zona del navegador.
 */

export type EstadoBoda = 'draft' | 'active' | 'archived';

export interface UmbralesAvisos {
  /** Días antes de la boda para empezar las acuarelas. */
  readonly acuarelasDias: number;
  /** Días antes de la boda para tener la web publicada. */
  readonly webDias: number;
  /** Días después de la boda para archivarla. */
  readonly archivarDias: number;
}

/** V-09: valores de partida, a confirmar con Carmen. */
export const UMBRALES_POR_DEFECTO: UmbralesAvisos = {
  acuarelasDias: 60,
  webDias: 30,
  archivarDias: 30,
};

export const UMBRAL_MAX = 365;

export interface BodaParaAvisos {
  readonly id: string;
  /** `AAAA-MM-DD`. */
  readonly fecha: string;
  readonly status: EstadoBoda;
  /** ¿Tiene ya alguna acuarela subida? */
  readonly tieneAcuarelas: boolean;
  /** Pide confirmación y los novios no la han activado con el QR (§7.2). */
  readonly faltaActivar?: boolean;
}

export type TipoAviso = 'acuarelas' | 'web' | 'activar' | 'archivar';

export interface Aviso {
  readonly bodaId: string;
  readonly tipo: TipoAviso;
  /** Días que faltan (positivo) o que han pasado (negativo) desde la boda. */
  readonly dias: number;
}

const DIA_MS = 24 * 60 * 60 * 1000;

/** `AAAA-MM-DD` → días desde la época, o `null` si no es una fecha válida. */
export function diaDeCalendario(fecha: string): number | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!partes) return null;
  const [anio, mes, dia] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
  const ms = Date.UTC(anio, mes - 1, dia);
  const vuelta = new Date(ms);
  // Date.UTC acepta el 31 de febrero y lo convierte en marzo: eso no es una fecha.
  if (vuelta.getUTCMonth() !== mes - 1 || vuelta.getUTCDate() !== dia) return null;
  return Math.round(ms / DIA_MS);
}

/** Días que faltan para la boda. Negativo si ya pasó; 0 el mismo día. */
export function diasHastaBoda(fechaBoda: string, hoy: string): number | null {
  const boda = diaDeCalendario(fechaBoda);
  const ahora = diaDeCalendario(hoy);
  if (boda === null || ahora === null) return null;
  return boda - ahora;
}

/**
 * El «hoy» de Carmen, en su zona. Es la fecha que hay que pasar a todo lo de
 * aquí: el día cambia a medianoche en Sevilla, no en UTC.
 */
export function hoyEn(zona: string, ahora: Date = new Date()): string {
  // `en-CA` da exactamente AAAA-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

export function avisosDeBoda(
  boda: BodaParaAvisos,
  umbrales: UmbralesAvisos,
  hoy: string,
): readonly Aviso[] {
  const dias = diasHastaBoda(boda.fecha, hoy);
  if (dias === null || boda.status === 'archived') return [];

  const avisos: Aviso[] = [];
  const antes = dias >= 0;

  if (antes && boda.status === 'draft' && !boda.tieneAcuarelas && dias <= umbrales.acuarelasDias) {
    avisos.push({ bodaId: boda.id, tipo: 'acuarelas', dias });
  }
  if (antes && boda.status !== 'active' && dias <= umbrales.webDias) {
    avisos.push({ bodaId: boda.id, tipo: 'web', dias });
  }
  // Sin activar no se puede publicar, así que avisa con el mismo margen que la web.
  if (antes && boda.faltaActivar === true && dias <= umbrales.webDias) {
    avisos.push({ bodaId: boda.id, tipo: 'activar', dias });
  }
  if (!antes && boda.status === 'active' && -dias >= umbrales.archivarDias) {
    avisos.push({ bodaId: boda.id, tipo: 'archivar', dias });
  }

  return avisos;
}

/**
 * Todos los avisos, del más urgente al menos.
 *
 * Primero lo que está antes de la boda, por los días que faltan: lo que se
 * escapa es la boda que llega. Archivar va después, porque esperar no rompe
 * nada; y entre ellas, la que lleva más tiempo pasada.
 */
export function avisosOrdenados(
  bodas: readonly BodaParaAvisos[],
  umbrales: UmbralesAvisos,
  hoy: string,
): readonly Aviso[] {
  return bodas
    .flatMap((boda) => avisosDeBoda(boda, umbrales, hoy))
    .sort((a, b) => {
      const archivarA = a.tipo === 'archivar' ? 1 : 0;
      const archivarB = b.tipo === 'archivar' ? 1 : 0;
      return archivarA - archivarB || a.dias - b.dias || ORDEN_TIPO[a.tipo] - ORDEN_TIPO[b.tipo];
    });
}

const ORDEN_TIPO: Record<TipoAviso, number> = { web: 0, activar: 1, acuarelas: 2, archivar: 3 };

/** El número del badge: bodas con algún aviso, no avisos (una boda puede tener dos). */
export function bodasConAviso(avisos: readonly Aviso[]): number {
  return new Set(avisos.map((a) => a.bodaId)).size;
}

export type FalloUmbral = 'no-es-numero' | 'negativo' | 'demasiado-grande';

/** Un umbral es un número entero de días entre 0 y un año. */
export function validarUmbral(valor: unknown): FalloUmbral | null {
  if (typeof valor !== 'number' || !Number.isInteger(valor)) return 'no-es-numero';
  if (valor < 0) return 'negativo';
  if (valor > UMBRAL_MAX) return 'demasiado-grande';
  return null;
}

/** Lo que venga de Firestore, con los valores por defecto donde falte o sobre. */
export function leerUmbrales(datos: unknown): UmbralesAvisos {
  const d = (datos ?? {}) as Record<string, unknown>;
  const uno = (clave: keyof UmbralesAvisos) =>
    validarUmbral(d[clave]) === null ? (d[clave] as number) : UMBRALES_POR_DEFECTO[clave];
  return {
    acuarelasDias: uno('acuarelasDias'),
    webDias: uno('webDias'),
    archivarDias: uno('archivarDias'),
  };
}
