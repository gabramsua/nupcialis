/**
 * Las cuentas del panel del superadmin: estadísticas de las bodas y las que
 * necesitan que alguien las mire (Gabriel, 2026-12-10). Puro.
 */

import type { BodaGuardada } from '../core/bodas/bodas-gateway';

export type MotivoDeAtencion =
  /** Ya se celebró y sigue publicada o en borrador. */
  | 'celebradaSinArchivar'
  /** Sigue en borrador y la boda está cerca. */
  | 'borradorCerca'
  /** El formulario sale en la web, pero los novios no han activado el QR. */
  | 'sinActivar'
  /** No está marcada «Tenemos toda la información» y la boda está cerca. */
  | 'sinInfo';

export interface BodaConAtencion {
  readonly boda: BodaGuardada;
  readonly motivos: readonly MotivoDeAtencion[];
  /** Días hasta la boda: negativos si ya pasó. */
  readonly dias: number;
}

/** Los umbrales, en días antes de la boda. */
export const UMBRALES = { borrador: 21, sinActivar: 60, sinInfo: 30 } as const;

/** Días enteros de `hoy` a `fecha` (`AAAA-MM-DD`), en calendario, sin horas. */
export function diasHasta(fecha: string, hoy: Date): number {
  const [a, m, d] = fecha.split('-').map(Number);
  if (!a || !m || !d) return Number.NaN;
  const boda = Date.UTC(a, m - 1, d);
  const hoyUtc = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((boda - hoyUtc) / 86_400_000);
}

export function motivosDe(boda: BodaGuardada, hoy: Date): MotivoDeAtencion[] {
  if (boda.status === 'archived') return [];
  const dias = diasHasta(boda.fecha, hoy);
  if (Number.isNaN(dias)) return [];
  if (dias < 0) return ['celebradaSinArchivar'];
  const motivos: MotivoDeAtencion[] = [];
  if (boda.status === 'draft' && dias <= UMBRALES.borrador) motivos.push('borradorCerca');
  if (boda.confirmacionVisible && !boda.respuestasActivadas && dias <= UMBRALES.sinActivar) {
    motivos.push('sinActivar');
  }
  if (!boda.infoCompleta && dias <= UMBRALES.sinInfo) motivos.push('sinInfo');
  return motivos;
}

/** Las que necesitan atención, de la más urgente (la más cercana) a la menos. */
export function necesitanAtencion(bodas: readonly BodaGuardada[], hoy: Date): BodaConAtencion[] {
  return bodas
    .map((boda) => ({ boda, motivos: motivosDe(boda, hoy), dias: diasHasta(boda.fecha, hoy) }))
    .filter((b) => b.motivos.length > 0)
    .sort((a, b) => Math.abs(a.dias) - Math.abs(b.dias));
}

export interface Recuento {
  readonly total: number;
  readonly porEstado: Readonly<Record<'draft' | 'active' | 'archived', number>>;
  /** Bodas en los próximos 30 y 60 días (sin las archivadas). */
  readonly en30: number;
  readonly en60: number;
}

export function recuento(bodas: readonly BodaGuardada[], hoy: Date): Recuento {
  const porEstado = { draft: 0, active: 0, archived: 0 };
  let en30 = 0;
  let en60 = 0;
  for (const b of bodas) {
    porEstado[b.status] += 1;
    if (b.status === 'archived') continue;
    const dias = diasHasta(b.fecha, hoy);
    if (dias >= 0 && dias <= 30) en30 += 1;
    if (dias >= 0 && dias <= 60) en60 += 1;
  }
  return { total: bodas.length, porEstado, en30, en60 };
}

/** Bodas por mes de celebración, de este mes a los `meses` siguientes. */
export function porMes(
  bodas: readonly BodaGuardada[],
  hoy: Date,
  meses = 12,
): { mes: string; n: number }[] {
  const salida = Array.from({ length: meses }, (_, i) => {
    const d = new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth() + i, 1));
    return { mes: d.toISOString().slice(0, 7), n: 0 };
  });
  for (const b of bodas) {
    if (b.status === 'archived') continue;
    const hueco = salida.find((s) => s.mes === b.fecha.slice(0, 7));
    if (hueco) hueco.n += 1;
  }
  return salida;
}

/** `12,4 MB`. */
export function tamano(bytes: number): string {
  const unidades = ['B', 'KB', 'MB', 'GB'];
  let n = bytes;
  let i = 0;
  while (n >= 1024 && i < unidades.length - 1) {
    n /= 1024;
    i += 1;
  }
  return `${n.toLocaleString('es-ES', { maximumFractionDigits: i === 0 ? 0 : 1 })} ${unidades[i]}`;
}
