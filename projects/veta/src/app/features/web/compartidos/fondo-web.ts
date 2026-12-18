import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { FondoPublico } from '../../../dominio/web-veta';

/**
 * La imagen detrás de toda la web (Carmen, 2026-12-18), elegida de la galería.
 *
 * Va en una capa propia, detrás de todo (`z-index: -1` dentro de un padre con
 * `isolation: isolate`), y no como `background` del padre: así `cubrir` puede
 * quedarse quieta mientras la página se desplaza también en el iPhone, donde
 * `background-attachment: fixed` no funciona. Es `sticky` y no `fixed` para que
 * en la vista previa del panel, que se desplaza dentro de su marco, también se
 * quede quieta en lugar de estirarse a lo largo de toda la página. Las plantillas dejan ver la
 * imagen porque su fondo pasa a ser transparente (`--np-fondo-lienzo`), lo que
 * pone `variablesDeFondo`.
 *
 * - `cubrir`: la imagen llena la pantalla y no se mueve.
 * - `mosaico`: una textura (papel, acuarela suave) que se repite y se desplaza
 *   con la página.
 */
@Component({
  selector: 'veta-fondo-web',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[class.vf--mosaico]': 'fondo().modo === "mosaico"',
    '[style.background-image]': 'url()',
  },
  template: '',
  styles: `
    :host {
      display: block;
      position: sticky;
      inset-block-start: 0;
      z-index: -1;
      block-size: 100lvh;
      /* No ocupa sitio: la web empieza encima. */
      margin-block-end: -100lvh;
      background-position: center;
      background-size: cover;
      background-repeat: no-repeat;
      pointer-events: none;
    }
    :host(.vf--mosaico) {
      position: absolute;
      inset: 0;
      block-size: auto;
      margin: 0;
      background-position: top center;
      background-size: min(32rem, 100%) auto;
      background-repeat: repeat;
    }
  `,
})
export class FondoWeb {
  readonly fondo = input.required<FondoPublico>();
  /** La URL viene validada (`https://`) de la proyección; aun así, sin comillas ni paréntesis sueltos. */
  protected readonly url = computed(
    () => `url("${this.fondo().imagen.src.replace(/["\\)]/g, encodeURIComponent)}")`,
  );
}

/**
 * Lo que hay que poner en el contenedor de la web cuando lleva fondo: las
 * plantillas, transparentes, y el contenedor como capa propia para que la
 * imagen quede detrás de todo y delante de nada.
 */
export function variablesDeFondo(fondo: FondoPublico | null): Record<string, string> {
  return fondo
    ? { '--np-fondo-lienzo': 'transparent', position: 'relative', isolation: 'isolate' }
    : {};
}
