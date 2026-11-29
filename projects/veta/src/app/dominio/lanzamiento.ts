/**
 * La fecha de lanzamiento que se propone al dar de alta una boda.
 *
 * Por defecto, **cuatro meses antes de la boda**. Si eso ya ha pasado, tres;
 * si también, dos; luego uno. Si la boda es dentro de menos de un mes, hoy: la
 * web hay que lanzarla ya. Es solo una propuesta y una referencia para los
 * avisos (§4.1): Carmen la cambia, y publicar sigue siendo manual.
 *
 * Las fechas son días de calendario `AAAA-MM-DD`, como en el resto del panel.
 */

export const MESES_ANTES = [4, 3, 2, 1] as const;

export function lanzamientoPorDefecto(fechaBoda: string, hoy: string): string | null {
  if (!esFecha(fechaBoda) || !esFecha(hoy)) return null;
  for (const meses of MESES_ANTES) {
    const candidata = restarMeses(fechaBoda, meses);
    if (candidata >= hoy) return candidata;
  }
  // Menos de un mes: hoy. Y si la boda ya pasó, nada que proponer.
  return fechaBoda >= hoy ? hoy : null;
}

/**
 * Resta meses de calendario. El 31 de julio menos cuatro meses es el 31 de
 * marzo, pero el 30 de junio menos cuatro es el 28 (o 29) de febrero: el día
 * se ajusta al último del mes si no existe.
 */
export function restarMeses(fecha: string, meses: number): string {
  const [a, m, d] = fecha.split('-').map(Number) as [number, number, number];
  const total = a * 12 + (m - 1) - meses;
  const anio = Math.floor(total / 12);
  const mes = total - anio * 12; // 0..11
  const ultimo = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  const dia = Math.min(d, ultimo);
  return `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function esFecha(valor: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(valor);
}
