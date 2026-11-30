import { Injectable, computed, inject, signal } from '@angular/core';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { BodaStore } from '@nupcialis/features/panel/boda.store';

import { PUERTA_AJUSTES } from '../../../core/ajustes/ajustes-gateway';
import { PUERTA_WEB_BODA } from '../../../core/bodas/web-boda-gateway';
import { GaleriaStore } from '../../../core/galeria/galeria.store';
import { varianteParaAncho } from '../../../dominio/galeria';
import { webVetaVacia, type WebVeta } from '../../../dominio/web-veta';

/**
 * La portada, el programa y «Cómo llegar» de la boda abierta.
 *
 * Cada cambio se guarda en el momento (elegir una imagen, cambiar de modo),
 * menos el texto, que tiene su botón: guardar a cada tecla un editor rico es
 * escribir en Firestore cien veces por frase.
 */
@Injectable()
export class WebBodaStore {
  private readonly puerta = inject(PUERTA_WEB_BODA);
  private readonly ajustes = inject(PUERTA_AJUSTES);
  private readonly galeria = inject(GaleriaStore);
  private readonly bodaActiva = inject(BODA_ACTIVA);
  private readonly boda = inject(BodaStore);

  readonly web = signal<WebVeta>(webVetaVacia());
  readonly cargada = signal(false);
  readonly guardando = signal(false);
  readonly fallo = signal(false);

  readonly weddingId = computed(() => this.bodaActiva() ?? '');
  readonly nombreBoda = computed(() => {
    const p = this.boda.boda()?.pareja;
    return p ? [p.partnerA, p.partnerB].filter(Boolean).join(' & ') : '';
  });

  constructor() {
    void this.cargar();
  }

  async cargar(): Promise<void> {
    const id = this.weddingId();
    if (!id) return;
    const [web, autobus] = await Promise.all([this.puerta.leer(id), this.ajustes.leerAutobus()]);
    if (web) {
      // Una boda que nunca ha guardado «Cómo llegar» empieza con la casilla
      // del autobús como se dejó en la anterior (§5.4).
      const nueva =
        web.comoLlegar.texto === '' && Object.keys(web.comoLlegar.imagenes).length === 0;
      this.web.set(
        nueva
          ? {
              ...web,
              comoLlegar: {
                ...web.comoLlegar,
                autobus: { ...web.comoLlegar.autobus, mostrar: autobus },
              },
            }
          : web,
      );
    }
    this.cargada.set(true);
  }

  async cambiar(cambio: (w: WebVeta) => WebVeta): Promise<boolean> {
    const id = this.weddingId();
    if (!id) return false;
    const anterior = this.web();
    const nueva = cambio(anterior);
    this.web.set(nueva);
    this.guardando.set(true);
    const portada = this.galeria.imagen(nueva.portadaId);
    const ok = await this.puerta.guardar(id, nueva, {
      url: portada ? varianteParaAncho(portada.variantes, 1600) : null,
    });
    this.guardando.set(false);
    this.fallo.set(!ok);
    if (!ok) {
      this.web.set(anterior);
    } else if (nueva.comoLlegar.autobus.mostrar !== anterior.comoLlegar.autobus.mostrar) {
      void this.ajustes.guardarAutobus(nueva.comoLlegar.autobus.mostrar);
    }
    // La vista previa de «La Web» lee la portada de la boda de Nupcialis. Sin
    // «cargando»: vaciaría el detalle y la página volvería arriba.
    if (ok && nueva.portadaId !== anterior.portadaId) void this.boda.recargar();
    return ok;
  }
}
