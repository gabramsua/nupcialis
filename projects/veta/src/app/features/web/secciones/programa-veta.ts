import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { DatosWebVeta } from './datos-web-veta';

/**
 * El programa como imagen (REQUISITOS de Veta §5.3): la acuarela de Carmen, a
 * lo ancho. Si aún no está, un esqueleto (V-17).
 */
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
    } @else if (pendiente()) {
      <!--
        Carmen aún no ha puesto la imagen (V-17): un esqueleto con la forma de
        una acuarela, que se lee como «esto está por llegar» y no como un fallo.
      -->
      <div
        class="esqueleto"
        role="img"
        *transloco="let t; prefix: 'veta.publico'"
        [attr.aria-label]="t('programaPronto')"
      >
        <span></span><span></span><span></span>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .esqueleto {
      display: grid;
      align-content: center;
      gap: 6%;
      inline-size: 100%;
      max-inline-size: 48rem;
      aspect-ratio: 4 / 3;
      margin-inline: auto;
      padding: 10%;
      border-radius: 1rem;
      background: color-mix(in srgb, currentColor 6%, transparent);
    }
    .esqueleto span {
      block-size: 1.2rem;
      border-radius: 999px;
      background: linear-gradient(
        90deg,
        color-mix(in srgb, currentColor 8%, transparent) 25%,
        color-mix(in srgb, currentColor 16%, transparent) 50%,
        color-mix(in srgb, currentColor 8%, transparent) 75%
      );
      background-size: 200% 100%;
      animation: brillo 1.6s ease-in-out infinite;
    }
    .esqueleto span:nth-child(2) {
      inline-size: 80%;
    }
    .esqueleto span:nth-child(3) {
      inline-size: 60%;
    }
    @keyframes brillo {
      from {
        background-position: 100% 0;
      }
      to {
        background-position: -100% 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .esqueleto span {
        animation: none;
      }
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
  protected readonly pendiente = computed(() => this.datos.programa()?.modo === 'pendiente');
  protected readonly imagen = computed(() => {
    const p = this.datos.programa();
    return p?.modo === 'imagen' ? p.imagen : null;
  });
}
