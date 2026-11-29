import { InjectionToken } from '@angular/core';

import { leerWebVeta, type WebVeta } from '../../dominio/web-veta';

/**
 * Lo propio de Veta en la web de una boda (`weddings/{id}.veta`): portada,
 * programa y «Cómo llegar» (REQUISITOS de Veta §5.3–5.5).
 */
export interface PortadaParaGuardar {
  /** La variante que pinta la plantilla de Nupcialis (`theme.heroImageUrl`). */
  readonly url: string | null;
}

export interface PuertaWebBoda {
  leer(weddingId: string): Promise<WebVeta | null>;
  /** Guarda todo de una vez, con la lista de imágenes usadas para la galería. */
  guardar(weddingId: string, web: WebVeta, portada: PortadaParaGuardar): Promise<boolean>;
}

export const PUERTA_WEB_BODA = new InjectionToken<PuertaWebBoda>('PUERTA_WEB_BODA');

export class PuertaWebBodaEnMemoria implements PuertaWebBoda {
  readonly guardadas = new Map<string, { web: WebVeta; portada: PortadaParaGuardar }>();

  async leer(weddingId: string) {
    return this.guardadas.get(weddingId)?.web ?? leerWebVeta(undefined);
  }

  async guardar(weddingId: string, web: WebVeta, portada: PortadaParaGuardar) {
    this.guardadas.set(weddingId, { web, portada });
    return true;
  }
}
