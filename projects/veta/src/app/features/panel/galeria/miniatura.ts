import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { GaleriaStore } from '../../../core/galeria/galeria.store';
import { atascada, lista, srcset, type Imagen } from '../../../dominio/galeria';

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
      @if (reintentando()) {
        <span class="vm__estado">
          <np-icon name="spinner-gap" class="vm__gira" />
          {{ t('reintentando') }}
        </span>
      } @else if (atascada()) {
        <!--
          Falló, o lleva más de dos minutos sin terminar: se dice y se ofrece
          volver a intentarlo, nunca «Preparando…» para siempre.
        -->
        <span class="vm__estado vm__estado--mal">
          <np-icon name="warning" />
          {{ imagen().fallida ? t('fallida') : t('tarda') }}
          <button type="button" class="vm__reintentar" (click)="reintentar($event)">
            {{ t('reintentar') }}
          </button>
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
    .vm__reintentar {
      min-block-size: 2rem;
      padding-inline: var(--np-space-2);
      border: 1px solid currentColor;
      border-radius: var(--np-radius-md);
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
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
      .vm__reintentar {
        min-block-size: 2rem;
        padding-inline: var(--np-space-2);
        border: 1px solid currentColor;
        border-radius: var(--np-radius-md);
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }
      .vm__gira {
        animation: none;
      }
    }
  `,
})
export class Miniatura {
  private readonly store = inject(GaleriaStore);

  readonly imagen = input.required<Imagen>();
  protected readonly atascada = computed(() => atascada(this.imagen(), this.store.ahora()));
  protected readonly reintentando = computed(() => this.store.reintentando().has(this.imagen().id));

  protected reintentar(evento: Event): void {
    // Dentro del selector, la miniatura va en un botón: que no la elija.
    evento.stopPropagation();
    void this.store.reprocesar(this.imagen().id);
  }
  protected readonly preparada = computed(() => lista(this.imagen()));
  protected readonly set = computed(() => srcset(this.imagen().variantes));
}
