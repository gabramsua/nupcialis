/**
 * Cuándo se puede publicar una boda y qué se puede hacer con su estado
 * (REQUISITOS de Veta §4.3 y §7.2).
 *
 * La regla que importa, decidida por Gabriel: **si la web pide confirmación,
 * no se publica hasta que los novios la activen con el QR**. Una web publicada
 * con un formulario que no admite respuestas sería peor que no publicarla. Si
 * Carmen oculta la sección de confirmación, se publica sin más (V-14).
 */

import type { EstadoBoda } from './avisos';

export type AccionEstado = 'publicar' | 'borrador' | 'archivar' | 'reactivar';

export interface EstadoParaPublicar {
  readonly status: EstadoBoda;
  /** La sección de confirmación está encendida y el módulo también. */
  readonly confirmacionVisible: boolean;
  /** Los novios han escaneado el QR y existen las claves de la boda. */
  readonly respuestasActivadas: boolean;
}

/** Lo que se ofrece desde cada estado, en el orden en que se pinta. */
export function accionesDeEstado(status: EstadoBoda): readonly AccionEstado[] {
  switch (status) {
    case 'draft':
      return ['publicar'];
    case 'active':
      return ['borrador', 'archivar'];
    case 'archived':
      return ['reactivar'];
  }
}

export function estadoTrasAccion(accion: AccionEstado): EstadoBoda {
  switch (accion) {
    case 'publicar':
    case 'reactivar':
      return 'active';
    case 'borrador':
      return 'draft';
    case 'archivar':
      return 'archived';
  }
}

export type MotivoBloqueo = 'confirmaciones-sin-activar';

/**
 * Por qué no se puede hacer una acción, o `null` si se puede. Publicar y
 * reactivar dejan la web a la vista, así que las dos miran lo mismo.
 */
export function bloqueoDe(accion: AccionEstado, boda: EstadoParaPublicar): MotivoBloqueo | null {
  const publica = accion === 'publicar' || accion === 'reactivar';
  if (publica && boda.confirmacionVisible && !boda.respuestasActivadas) {
    return 'confirmaciones-sin-activar';
  }
  return null;
}

/** Para el chip del listado y el aviso: hace falta el QR antes de publicar. */
export function faltaActivar(boda: EstadoParaPublicar): boolean {
  return boda.status === 'draft' && boda.confirmacionVisible && !boda.respuestasActivadas;
}

/**
 * ¿Pide confirmación la web? Sección `rsvp` encendida **y** módulo `rsvp`
 * encendido: una sección cuyo módulo está apagado no se publica.
 */
export function confirmacionVisible(
  secciones: readonly { readonly type: string; readonly enabled: boolean }[],
  modulos: Readonly<Record<string, { readonly enabled: boolean } | undefined>>,
): boolean {
  return modulos['rsvp']?.enabled === true && secciones.some((s) => s.type === 'rsvp' && s.enabled);
}
