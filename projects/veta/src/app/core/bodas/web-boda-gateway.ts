import { InjectionToken } from '@angular/core';

import type { FuentesDeBoda } from '../../dominio/fuentes';
import { textosVacios, type TextosBoda } from '../../dominio/textos-boda';
import { leerWebVeta, type WebVeta } from '../../dominio/web-veta';

/**
 * Lo propio de Veta en la web de una boda (`weddings/{id}.veta`): portada,
 * programa y «Cómo llegar» (REQUISITOS de Veta §5.3–5.5).
 */
export interface PortadaParaGuardar {
  /** La variante que pinta la plantilla de Nupcialis (`theme.heroImageUrl`). */
  readonly url: string | null;
}

/** La paleta del estudio de la que salió la de la boda: la boda guarda su copia (§6.3). */
export interface OrigenPaleta {
  readonly id: string;
  readonly nombre: string;
  readonly colores: readonly string[];
}

export interface DisenoDeBoda {
  readonly paleta: OrigenPaleta | null;
  readonly fuentes: FuentesDeBoda;
}

export interface PuertaWebBoda {
  leerDiseno(weddingId: string): Promise<DisenoDeBoda | null>;
  /** `veta.paleta` (la copia) y `veta.fuentes`, con `veta.fuentesUsadas` para buscarla. */
  guardarDiseno(weddingId: string, diseno: DisenoDeBoda): Promise<boolean>;
  leerTextos(weddingId: string): Promise<TextosBoda | null>;
  /** `veta.textos`, y `veta.fuentesUsadas` con las de los textos y las del diseño. */
  guardarTextos(weddingId: string, textos: TextosBoda): Promise<boolean>;
  leer(weddingId: string): Promise<WebVeta | null>;
  /** Guarda todo de una vez, con la lista de imágenes usadas para la galería. */
  guardar(weddingId: string, web: WebVeta, portada: PortadaParaGuardar): Promise<boolean>;
}

export const PUERTA_WEB_BODA = new InjectionToken<PuertaWebBoda>('PUERTA_WEB_BODA');

export class PuertaWebBodaEnMemoria implements PuertaWebBoda {
  readonly guardadas = new Map<string, { web: WebVeta; portada: PortadaParaGuardar }>();
  readonly disenos = new Map<string, DisenoDeBoda>();
  readonly textos = new Map<string, TextosBoda>();

  async leerTextos(weddingId: string) {
    return this.textos.get(weddingId) ?? textosVacios();
  }

  async guardarTextos(weddingId: string, textos: TextosBoda) {
    this.textos.set(weddingId, textos);
    return true;
  }

  async leerDiseno(weddingId: string) {
    return this.disenos.get(weddingId) ?? { paleta: null, fuentes: { titulos: null, texto: null } };
  }

  async guardarDiseno(weddingId: string, diseno: DisenoDeBoda) {
    this.disenos.set(weddingId, diseno);
    return true;
  }

  async leer(weddingId: string) {
    return this.guardadas.get(weddingId)?.web ?? leerWebVeta(undefined);
  }

  async guardar(weddingId: string, web: WebVeta, portada: PortadaParaGuardar) {
    this.guardadas.set(weddingId, { web, portada });
    return true;
  }
}
