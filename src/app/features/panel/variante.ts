import { InjectionToken } from '@angular/core';
import type { UrlTree } from '@angular/router';

/**
 * Lo que cambia del panel cuando lo usa otra aplicación del workspace.
 *
 * Nupcialis no provee esto y se queda con `VARIANTE_NUPCIALIS`: los enlaces a
 * `/panel/...` y todos los bloques a la vista, exactamente como siempre.
 *
 * La app de Veta (`projects/veta`) abre los mismos módulos sobre una boda que
 * edita el estudio, sin invitados con acceso ni acompañantes, y con las
 * respuestas cifradas para que solo las lean los novios. Provee su variante en
 * el detalle de la boda (docs/veta/REQUISITOS.md §5).
 */
export type DestinoPanel = 'map' | 'guests' | 'rsvp/respuestas' | 'gifts/recibidos';

export interface VariantePanel {
  /** A dónde lleva un enlace interno del panel. `null` lo esconde. */
  enlace(destino: DestinoPanel): string | UrlTree | null;
  /** «Cómo entran los invitados» en Datos de la boda. */
  readonly accesoInvitados: boolean;
  /** «Acompañantes» en Datos de la boda. */
  readonly acompanantes: boolean;
  /**
   * La fecha límite en el editor del formulario. Ausente es sí; Veta la quita
   * en su plantilla de estudio, que no es de ninguna boda.
   */
  readonly fechaLimite?: boolean;
  /** El bloque «Lugares» de Datos de la boda (solo enlaza al mapa). Ausente es sí. */
  readonly lugares?: boolean;
  /** La lista de regalos del panel de Regalos (la cuenta se queda). Ausente es sí. */
  readonly listaDeRegalos?: boolean;
  /** La categoría (el grupo) de cada pregunta frecuente. Ausente es sí. */
  readonly categoriasFaq?: boolean;
  /**
   * «Mandar vuestra web» de «La web». Ausente: abierto, con el mensaje de la
   * pareja a sus invitados y el enlace del sitio donde se mira el panel. Veta
   * lo pliega, lo manda el estudio a los novios y el enlace es el de la boda.
   */
  readonly compartirWeb?: CompartirWeb;
  /** Dos Bizum en «Regalos», con el nombre de quién es cada uno. Ausente es uno. */
  readonly dosBizum?: boolean;
  /** «Que nuestra web salga en Google» en «La web». Ausente es sí; Veta lo quita. */
  readonly buscadores?: boolean;
  /**
   * Un ojo junto al título de cada sección para no enseñarlo en la web (el
   * texto se queda). Ausente es no; Veta lo pone, porque a veces el título va
   * dibujado en la acuarela.
   */
  readonly ocultarTitulos?: boolean;
}

export interface CompartirWeb {
  readonly plegado: boolean;
  /** Con `{novios}`, `{fecha}` y `{enlace}`, como `MENSAJE_GENERAL`. */
  readonly plantilla: string;
  enlace(slug: string): string;
}

export const VARIANTE_NUPCIALIS: VariantePanel = {
  enlace: (destino) => `/panel/${destino}`,
  accesoInvitados: true,
  acompanantes: true,
};

export const VARIANTE_PANEL = new InjectionToken<VariantePanel>('VARIANTE_PANEL', {
  providedIn: 'root',
  factory: () => VARIANTE_NUPCIALIS,
});
