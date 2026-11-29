/**
 * Quién está usando el panel de Veta (REQUISITOS de Veta §3).
 *
 * Todo sale de los custom claims, que solo pone el Admin SDK
 * (`tools/veta/dar-acceso.mjs`). Desconfiada a propósito: lo que no reconoce es
 * `nadie`. Una cuenta recién creada con correo y contraseña no trae claims, y un
 * claim de pareja de Nupcialis (`role: 'owner'`) aquí no significa nada.
 */

export type RolVeta = 'estudio' | 'superadmin' | 'nadie';

export interface SesionVeta {
  readonly uid: string;
  readonly email: string | null;
  readonly rol: RolVeta;
}

export const SIN_SESION: SesionVeta = { uid: '', email: null, rol: 'nadie' };

export function sesionVetaDesdeClaims(
  uid: string,
  email: string | null,
  claims: Record<string, unknown>,
): SesionVeta {
  if (!uid) return SIN_SESION;
  // El superadmin manda: Gabriel puede tener los dos.
  if (claims['superadmin'] === true) return { uid, email, rol: 'superadmin' };
  if (claims['estudio'] === true) return { uid, email, rol: 'estudio' };
  return { uid, email, rol: 'nadie' };
}

/** ¿Puede entrar en el panel? Hoy, los dos roles pueden con todo. */
export function puedeEntrar(sesion: SesionVeta): boolean {
  return sesion.rol === 'estudio' || sesion.rol === 'superadmin';
}
