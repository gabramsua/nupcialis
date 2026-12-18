import { ChangeDetectionStrategy, Component, inject, type Type } from '@angular/core';

import type { OpcionesWeb } from '@nupcialis/features/public-site/secciones/opciones-web';
import type { Sustitutos } from '@nupcialis/features/public-site/secciones/sustitutos';

import { ComoLlegarVeta } from './como-llegar-veta';
import { ConfirmarEnLinea } from './confirmar-en-linea';
import { DatosWeb } from './datos-web';
import { PortadaEsperando, PortadaInvitacion } from '../portada/portada-invitacion';
import { PortadaTextoVeta } from './portada-texto-veta';
import { ProgramaVeta } from './programa-veta';

/**
 * Mientras llega `public/veta`: nada. Así no asoma la cronología de Nupcialis
 * medio segundo para cambiarse luego por la imagen.
 */
@Component({
  selector: 'veta-esperando',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class Esperando {}

/**
 * Qué pinta Veta en lugar de las secciones de Nupcialis, boda a boda. `null`
 * es «lo de Nupcialis»: un programa en modo timeline, o un «Cómo llegar» que
 * Carmen aún no ha terminado, se ven como en Nupcialis.
 */
export function sustitutosVeta(): Sustitutos {
  const datos = inject(DatosWeb);
  return (tipo): Type<unknown> | null => {
    // El formulario no depende de `public/veta`: sale ya, en la página.
    if (tipo === 'rsvp') return ConfirmarEnLinea;
    // La portada entera: la de invitación si Carmen la eligió. Mientras no se
    // sabe, su hueco vacío: que no asome la de la plantilla para cambiarse luego.
    if (tipo === 'portadaEntera') {
      if (!datos.cargado()) return PortadaEsperando;
      return datos.invitacion() ? PortadaInvitacion : null;
    }
    if (!datos.cargado()) return tipo === 'portada' ? null : Esperando;
    if (tipo === 'portada') return datos.textos().portada ? PortadaTextoVeta : null;
    if (tipo === 'cronologia') {
      const modo = datos.programa()?.modo;
      return modo === 'imagen' || modo === 'pendiente' ? ProgramaVeta : null;
    }
    return datos.comoLlegar() ? ComoLlegarVeta : null;
  };
}

/**
 * La web de Veta es **una sola página** (nada se abre en otra pantalla) y sus
 * preguntas frecuentes van sin grupos: son pocas. Los autobuses, cada uno en
 * su ficha con el sentido y la hora en la misma fila.
 */
export const OPCIONES_WEB_VETA: OpcionesWeb = {
  unaPagina: true,
  faqsAgrupadas: false,
  autobusesEnFila: true,
};
