import { InjectionToken } from '@angular/core';

import { UMBRALES_POR_DEFECTO, type UmbralesAvisos } from '../../dominio/avisos';

/** Los ajustes del estudio (`ajustes/avisos`). Hoy, solo los umbrales de los avisos. */
export interface PuertaAjustes {
  leerUmbrales(): Promise<UmbralesAvisos>;
  guardarUmbrales(umbrales: UmbralesAvisos): Promise<boolean>;
}

export const PUERTA_AJUSTES = new InjectionToken<PuertaAjustes>('PUERTA_AJUSTES');

export function crearPuertaAjustesEnMemoria(): PuertaAjustes {
  let umbrales = UMBRALES_POR_DEFECTO;
  return {
    async leerUmbrales() {
      return umbrales;
    },
    async guardarUmbrales(nuevos) {
      umbrales = nuevos;
      return true;
    },
  };
}
