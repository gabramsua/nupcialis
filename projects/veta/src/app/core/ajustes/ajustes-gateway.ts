import { InjectionToken } from '@angular/core';

import { UMBRALES_POR_DEFECTO, type UmbralesAvisos } from '../../dominio/avisos';

/**
 * Los ajustes del estudio: los umbrales de los avisos (`ajustes/avisos`) y lo
 * que se recuerda de una boda a la siguiente (`ajustes/recordados`).
 */
export interface PuertaAjustes {
  leerUmbrales(): Promise<UmbralesAvisos>;
  guardarUmbrales(umbrales: UmbralesAvisos): Promise<boolean>;
  /** La casilla del autobús en «Cómo llegar», tal y como se dejó la última vez (§5.4). */
  leerAutobus(): Promise<boolean>;
  guardarAutobus(mostrar: boolean): Promise<boolean>;
}

export const PUERTA_AJUSTES = new InjectionToken<PuertaAjustes>('PUERTA_AJUSTES');

export function crearPuertaAjustesEnMemoria(): PuertaAjustes {
  let umbrales = UMBRALES_POR_DEFECTO;
  let autobus = false;
  return {
    async leerAutobus() {
      return autobus;
    },
    async guardarAutobus(mostrar) {
      autobus = mostrar;
      return true;
    },
    async leerUmbrales() {
      return umbrales;
    },
    async guardarUmbrales(nuevos) {
      umbrales = nuevos;
      return true;
    },
  };
}
