import { Injectable, computed, signal } from '@angular/core';

import type { ResultadoTenant } from '@nupcialis/core/tenant/tenant-loader';

import { crearLectorWebVeta } from '../../../core/firebase/web-veta-publica.firestore';
import type { FuentePublica } from '../../../dominio/fuentes';
import type { TextosPublicos } from '../../../dominio/textos-boda';
import type {
  ComoLlegarPublico,
  FondoPublico,
  InvitacionPublica,
  ProgramaPublico,
} from '../../../dominio/web-veta';
import { DatosWeb } from './datos-web';

/**
 * `weddings/{id}/public/veta`: el programa en imagen y «Cómo llegar» de la
 * boda, ya proyectados por `functions-veta` (con `srcset` y el texto saneado).
 *
 * Una lectura por visita, en paralelo con la portada. Si falla, la web pinta lo
 * de Nupcialis (cronología y mapa): mejor eso que un hueco.
 */
@Injectable()
export class DatosWebVeta extends DatosWeb {
  private readonly leer = crearLectorWebVeta();

  readonly cargado = signal(false);
  readonly tenant = signal<ResultadoTenant | null>(null);
  readonly invitacion = signal<InvitacionPublica | null>(null);
  readonly fondo = signal<FondoPublico | null>(null);
  readonly programa = signal<ProgramaPublico | null>(null);
  readonly comoLlegar = signal<ComoLlegarPublico | null>(null);
  readonly fuentes = signal<{ titulos: FuentePublica | null; texto: FuentePublica | null }>({
    titulos: null,
    texto: null,
  });
  readonly textos = signal<TextosPublicos>({
    portada: null,
    comoLlegar: null,
    hacienda: null,
    iglesia: null,
  });
  readonly ubicaciones = computed(() => {
    const t = this.tenant();
    return t?.tipo === 'ok' ? t.sitio.ubicaciones : [];
  });
  readonly seccionBuses = computed(() => {
    const t = this.tenant();
    if (t?.tipo !== 'ok') return null;
    return t.sitio.secciones.find((s) => s.type === 'buses' && s.enabled)?.id ?? null;
  });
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
      this.invitacion.set(datos.invitacion);
      this.fondo.set(datos.fondo);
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
