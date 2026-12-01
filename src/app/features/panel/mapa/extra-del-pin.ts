import { InjectionToken, type Type } from '@angular/core';

import type { TipoUbicacion } from '../../public-site/mapa/ubicaciones';
import type { PuntoElegido } from './selector-de-pin';

/** Lo que hay en el formulario de una ubicación mientras se edita. */
export interface PinEnEdicion {
  readonly tipo: TipoUbicacion;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly direccion: string;
}

/**
 * Un componente que otra app pinta en el popup de una ubicación, **debajo del
 * mapa del pin** (Veta: «Guardar esta ubicación para las próximas bodas»).
 * Recibe `pin` (`PinEnEdicion`) y `colocar` (para poner un pin en el
 * formulario, como si se hubiera elegido en el mapa). Nupcialis no lo provee.
 */
export const EXTRA_DEL_PIN = new InjectionToken<Type<unknown>>('EXTRA_DEL_PIN');

export type ColocarPin = (punto: PuntoElegido) => void;
