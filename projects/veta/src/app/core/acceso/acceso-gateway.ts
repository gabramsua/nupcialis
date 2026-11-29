import { InjectionToken } from '@angular/core';

import type { ErrorAuth } from '@nupcialis/core/auth/auth-gateway';

import type { SesionVeta } from '../../dominio/acceso';

/** Puerto de acceso al panel. El mismo contrato que el de Nupcialis, con la sesión de Veta. */
export interface PuertaAcceso {
  observar(alCambiar: (sesion: SesionVeta) => void): () => void;
  entrarConEmail(email: string, password: string): Promise<void>;
  entrarConGoogle(): Promise<void>;
  enviarRecuperacion(email: string): Promise<void>;
  salir(): Promise<void>;
}

export const PUERTA_ACCESO = new InjectionToken<PuertaAcceso>('PUERTA_ACCESO');

export type { ErrorAuth };
