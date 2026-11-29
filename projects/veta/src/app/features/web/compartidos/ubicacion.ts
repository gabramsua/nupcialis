import { DOCUMENT, InjectionToken, inject } from '@angular/core';

/**
 * Dónde está la página: el subdominio dice qué boda es y el fragmento trae el
 * código o el enlace. Un token para que las pruebas puedan poner otra.
 */
export type Ubicacion = Pick<Location, 'hostname' | 'host' | 'protocol' | 'pathname' | 'hash'>;

export const UBICACION = new InjectionToken<Ubicacion>('UBICACION', {
  providedIn: 'root',
  factory: () => inject(DOCUMENT).location,
});
