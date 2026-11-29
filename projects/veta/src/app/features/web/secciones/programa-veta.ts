import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { DatosWebVeta } from './datos-web-veta';

/** El programa como imagen (REQUISITOS de Veta §5.3): la acuarela de Carmen, a lo ancho. */
@Component({
  selector: 'veta-programa',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (imagen(); as img) {
      <img
        *transloco="let t; prefix: 'veta.publico'"
        [src]="img.src"
        [srcset]="img.srcset"
        sizes="(min-width: 52rem) 48rem, 100vw"
        [attr.width]="img.ancho"
        [attr.height]="img.alto"
        [alt]="t('programa')"
        loading="lazy"
        decoding="async"
      />
    }
  `,
  styles: `
    :host {
      display: block;
    }
    img {
      display: block;
      inline-size: 100%;
      max-inline-size: 48rem;
      block-size: auto;
      margin-inline: auto;
    }
  `,
})
export class ProgramaVeta {
  private readonly datos = inject(DatosWebVeta);
  protected readonly imagen = computed(() => {
    const p = this.datos.programa();
    return p?.modo === 'imagen' ? p.imagen : null;
  });
}
