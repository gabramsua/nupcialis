/**
 * Qué bodas usan algo reutilizable (una imagen, una fuente) y **en qué estado
 * están** (Gabriel, 2026-11-30): no es lo mismo borrar una fuente que usan
 * siete bodas publicadas que una que usan siete archivadas. Puro.
 */

export type EstadoBoda = 'draft' | 'active' | 'archived';

export interface UsoEnBoda {
  readonly weddingId: string;
  readonly nombres: string;
  /** `AAAA-MM-DD` o `null`. */
  readonly fecha: string | null;
  readonly status: EstadoBoda;
}

/** Del estado que más importa al que menos: lo publicado se ve hoy. */
const ORDEN: readonly EstadoBoda[] = ['active', 'draft', 'archived'];

/** Cuántas hay de cada estado, solo los que tienen alguna y en ese orden. */
export function cuentaPorEstado(
  usos: readonly UsoEnBoda[],
): readonly { readonly status: EstadoBoda; readonly n: number }[] {
  return ORDEN.map((status) => ({
    status,
    n: usos.filter((u) => u.status === status).length,
  })).filter((c) => c.n > 0);
}

/** Las bodas agrupadas por estado, cada grupo por fecha. */
export function agruparUsos(
  usos: readonly UsoEnBoda[],
): readonly { readonly status: EstadoBoda; readonly bodas: readonly UsoEnBoda[] }[] {
  return ORDEN.map((status) => ({
    status,
    bodas: usos
      .filter((u) => u.status === status)
      .sort((a, b) => (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999')),
  })).filter((g) => g.bodas.length > 0);
}

/** ¿Afecta a alguna web que se ve o se va a ver? Si todas están archivadas, no. */
export function afectaAWebsVivas(usos: readonly UsoEnBoda[]): boolean {
  return usos.some((u) => u.status !== 'archived');
}
