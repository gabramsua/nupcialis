import { Injectable, signal } from '@angular/core';

import type { ResultadoTenant } from '@nupcialis/core/tenant/tenant-loader';

import { crearLectorWebVeta } from '../../../core/firebase/web-veta-publica.firestore';
import type { FuentePublica } from '../../../dominio/fuentes';
import type { TextosPublicos } from '../../../dominio/textos-boda';
import type { ComoLlegarPublico, ProgramaPublico } from '../../../dominio/web-veta';

/**
 * `weddings/{id}/public/veta`: el programa en imagen y «Cómo llegar» de la
 * boda, ya proyectados por `functions-veta` (con `srcset` y el texto saneado).
 *
 * Una lectura por visita, en paralelo con la portada. Si falla, la web pinta lo
 * de Nupcialis (cronología y mapa): mejor eso que un hueco.
 */
@Injectable()
export class DatosWebVeta {
  private readonly leer = crearLectorWebVeta();

  readonly cargado = signal(false);
  readonly tenant = signal<ResultadoTenant | null>(null);
  readonly programa = signal<ProgramaPublico | null>(null);
  readonly comoLlegar = signal<ComoLlegarPublico | null>(null);
  readonly fuentes = signal<{ titulos: FuentePublica | null; texto: FuentePublica | null }>({
    titulos: null,
    texto: null,
  });
  readonly textos = signal<TextosPublicos>({ portada: null, hacienda: null, iglesia: null });
  private pedido = '';

  async cargar(tenant: ResultadoTenant): Promise<void> {
    this.tenant.set(tenant);
    if (tenant.tipo !== 'ok') {
      this.cargado.set(true);
      return;
    }
    if (this.pedido === tenant.weddingId) return;
    this.pedido = tenant.weddingId;
    try {
      const datos = await this.leer(tenant.weddingId);
      this.programa.set(datos.programa);
      this.comoLlegar.set(datos.comoLlegar);
      this.fuentes.set(datos.fuentes);
      this.textos.set(datos.textos);
    } catch {
      // Se queda en lo de Nupcialis.
    }
    this.cargado.set(true);
  }
}
