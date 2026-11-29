import { InjectionToken } from '@angular/core';

/**
 * Puerto del QR de activación, del lado del estudio (REQUISITOS de Veta §7.2).
 * Lo implementa `vetaCrearActivacion` en `functions-veta`.
 */
export type FalloActivacion = 'ya-activada' | 'sin-permiso' | 'red' | 'error';

export type ResultadoActivacion =
  | { readonly ok: true; readonly codigo: string; readonly caducaEn: string }
  | { readonly ok: false; readonly fallo: FalloActivacion };

export interface PuertaActivacion {
  /** Con `reiniciar`, borra las claves y las respuestas de antes (V-12). */
  crear(weddingId: string, reiniciar: boolean): Promise<ResultadoActivacion>;
}

export const PUERTA_ACTIVACION = new InjectionToken<PuertaActivacion>('PUERTA_ACTIVACION');
