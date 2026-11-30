import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { DatosWebVeta } from './datos-web-veta';

/**
 * El texto de la portada (REQUISITOS de Veta §5.1), debajo de la cuenta atrás,
 * en la fuente que eligió Carmen. Hereda el color y la alineación de la
 * plantilla: cada una lo coloca a su manera.
 */
@Component({
  selector: 'veta-portada-texto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (datos.textos().portada; as texto) {
      <!-- Saneado en servidor; Angular lo vuelve a sanear al pintarlo. -->
      <div class="np-rico" [style.font-family]="texto.fuente?.pila" [innerHTML]="texto.html"></div>
    }
  `,
  styles: `
    :host {
      display: block;
      max-inline-size: 36rem;
      margin: 1.5rem auto 0;
      font-size: 1.1rem;
      line-height: 1.6;
    }
  `,
})
export class PortadaTextoVeta {
  protected readonly datos = inject(DatosWebVeta);
}
