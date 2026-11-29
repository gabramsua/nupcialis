import { InjectionToken } from '@angular/core';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';

import type { Envoltorio, LlavesDeBoda, Sobre } from '../../dominio/cifrado';

/**
 * Puerto de lo que hacen en la web los invitados y los novios con las
 * confirmaciones (REQUISITOS de Veta §7). Lo implementan las invocables de
 * `functions-veta/src/confirmaciones.ts`.
 *
 * Aquí no viaja nunca nada legible: los invitados mandan sobres cerrados con
 * la clave pública de la boda, y los novios reciben los sobres y la clave
 * privada envuelta, que solo abre el secreto de su enlace (que no sale del
 * navegador).
 */

/**
 * - `no-vale`: el servidor no lo admite y no dice por qué (código usado o
 *   caducado, enlace viejo, boda sin publicar…). Es a propósito.
 * - `demasiadas`: el límite por IP.
 * - `lleno`: la boda ya tiene todas las respuestas que admite.
 * - `sin-verificar`: App Check no ha dado el visto bueno al navegador.
 */
export type FalloPublico = 'no-vale' | 'demasiadas' | 'lleno' | 'sin-verificar' | 'red' | 'error';

export type Resultado<T> =
  { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly fallo: FalloPublico };

export interface FormularioAbierto {
  /** `false` si los novios aún no han activado las respuestas. */
  readonly abierto: boolean;
  readonly clavePublica: JsonWebKey | null;
  readonly preguntas: readonly Pregunta[];
}

export interface SobreGuardado {
  readonly id: string;
  readonly creadoEn: string | null;
  /** `null` si lo guardado no tiene forma de sobre: se cuenta como ilegible. */
  readonly sobre: Sobre | null;
}

export interface RespuestasCifradas {
  readonly clavePublica: JsonWebKey;
  readonly clavePrivadaEnvuelta: Envoltorio;
  readonly activadoEn: string | null;
  /** Todas, también las apagadas: ponen nombre a respuestas antiguas. */
  readonly preguntas: readonly Pregunta[];
  readonly sobres: readonly SobreGuardado[];
}

export interface PuertaConfirmacionPublica {
  formulario(slug: string): Promise<Resultado<FormularioAbierto>>;
  enviar(slug: string, sobre: Sobre): Promise<Resultado<null>>;
  activar(slug: string, codigo: string, llaves: LlavesDeBoda): Promise<Resultado<null>>;
  leer(slug: string, id: string): Promise<Resultado<RespuestasCifradas>>;
  regenerar(
    slug: string,
    id: string,
    nuevo: Pick<LlavesDeBoda, 'clavePrivadaEnvuelta' | 'idHash'>,
  ): Promise<Resultado<null>>;
}

export const PUERTA_CONFIRMACION_PUBLICA = new InjectionToken<PuertaConfirmacionPublica>(
  'PUERTA_CONFIRMACION_PUBLICA',
);
