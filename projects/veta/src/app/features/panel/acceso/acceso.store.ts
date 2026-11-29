import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

import { PUERTA_ACCESO } from '../../../core/acceso/acceso-gateway';
import { SIN_SESION, puedeEntrar, type SesionVeta } from '../../../dominio/acceso';

/** La sesión del panel. Se provee en la ruta del panel, como todo lo de Auth. */
@Injectable()
export class AccesoStore {
  private readonly puerta = inject(PUERTA_ACCESO);
  private readonly _sesion = signal<SesionVeta>(SIN_SESION);
  private readonly _resuelta = signal(false);

  readonly sesion = this._sesion.asReadonly();
  readonly resuelta = this._resuelta.asReadonly();
  readonly dentro = computed(() => puedeEntrar(this._sesion()));

  constructor() {
    const dejar = this.puerta.observar((sesion) => {
      this._sesion.set(sesion);
      this._resuelta.set(true);
    });
    inject(DestroyRef).onDestroy(dejar);
  }

  /** Espera a saber si hay sesión: si no, cada recarga echaría a Carmen al acceso. */
  async esperar(): Promise<SesionVeta> {
    if (this._resuelta()) return this._sesion();
    return new Promise((resolver) => {
      const dejar = this.puerta.observar((sesion) => {
        dejar();
        resolver(sesion);
      });
    });
  }

  /**
   * La sesión de ahora mismo, preguntada de nuevo y no la guardada: justo
   * después de entrar, la guardada aún puede ser la de antes.
   */
  actual(): Promise<SesionVeta> {
    return new Promise((resolver) => {
      const dejar = this.puerta.observar((sesion) => {
        queueMicrotask(() => dejar());
        resolver(sesion);
      });
    });
  }

  entrarConEmail(email: string, password: string): Promise<void> {
    return this.puerta.entrarConEmail(email, password);
  }

  entrarConGoogle(): Promise<void> {
    return this.puerta.entrarConGoogle();
  }

  enviarRecuperacion(email: string): Promise<void> {
    return this.puerta.enviarRecuperacion(email);
  }

  salir(): Promise<void> {
    return this.puerta.salir();
  }
}
