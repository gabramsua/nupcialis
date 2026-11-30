import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { lista, srcset, type Imagen } from '../../../dominio/galeria';

/**
 * Una imagen de la galería en pequeño. Mientras el servidor saca las variantes
 * se dice «Procesando», y si no ha podido, se dice también: nunca un hueco gris
 * sin explicación.
 */
@Component({
  selector: 'veta-miniatura',
  imports: [TranslocoDirective, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.galeria'">
      @if (imagen().fallida) {
        <span class="vm__estado vm__estado--mal">
          <np-icon name="warning" />
          {{ t('fallida') }}
        </span>
      } @else if (preparada()) {
        <img
          [src]="imagen().variantes[480]"
          [srcset]="set()"
          sizes="12rem"
          [alt]="imagen().nombre"
          loading="lazy"
        />
      } @else {
        <span class="vm__estado">
          <np-icon name="spinner-gap" class="vm__gira" />
          {{ t('procesando') }}
        </span>
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      inline-size: 100%;
      min-inline-size: 0;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      border-radius: var(--np-radius-md);
      /* Cuadros para que se vea dónde hay transparencia en los PNG. */
      background: repeating-conic-gradient(var(--np-surface-border) 0% 25%, transparent 0% 50%)
        50% / 16px 16px;
    }
    img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: contain;
    }
    .vm__estado {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--np-space-1);
      max-inline-size: calc(100% - 2 * var(--np-space-2));
      text-align: center;
      padding: var(--np-space-1) var(--np-space-2);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .vm__estado--mal {
      color: var(--np-declined-fg);
    }
    .vm__gira {
      animation: girar 1.2s linear infinite;
    }
    @keyframes girar {
      to {
        transform: rotate(360deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .vm__gira {
        animation: none;
      }
    }
  `,
})
export class Miniatura {
  readonly imagen = input.required<Imagen>();
  protected readonly preparada = computed(() => lista(this.imagen()));
  protected readonly set = computed(() => srcset(this.imagen().variantes));
}
