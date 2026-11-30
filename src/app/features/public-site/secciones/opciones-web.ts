import { InjectionToken } from '@angular/core';

/**
 * Cómo se comporta la web pública cuando la usa otro producto.
 *
 * Nupcialis no lo provee y se queda con los valores de siempre. Veta
 * (`projects/veta`) quiere una web de **una sola página**, sin pantallas a las
 * que se salga (el mapa de Leaflet, por ejemplo), y preguntas frecuentes sin
 * grupos: son pocas.
 */
export interface OpcionesWeb {
  /** Sin enlaces a páginas aparte (`/mapa`): todo se ve en la misma. */
  readonly unaPagina: boolean;
  /** Las preguntas frecuentes, agrupadas por su categoría. */
  readonly faqsAgrupadas: boolean;
  /**
   * Cada autobús en una ficha con «Ida»/«Vuelta» y la hora en la misma fila, y
   * la salida y el destino uno a cada lado. Ausente es no: dos bloques, «Ida» y
   * «Vuelta», con sus rutas debajo.
   */
  readonly autobusesEnFila?: boolean;
}

export const OPCIONES_WEB_NUPCIALIS: OpcionesWeb = { unaPagina: false, faqsAgrupadas: true };

export const OPCIONES_WEB = new InjectionToken<OpcionesWeb>('OPCIONES_WEB', {
  providedIn: 'root',
  factory: () => OPCIONES_WEB_NUPCIALIS,
});
