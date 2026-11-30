import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { GaleriaStore } from '../../../core/galeria/galeria.store';

/** Las subidas en curso y las que han fallado, con su motivo. */
@Component({
  selector: 'veta-subidas',
  imports: [TranslocoDirective, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul *transloco="let t; prefix: 'veta.galeria'" class="vs" aria-live="polite">
      @for (s of store.subidas(); track s.clave) {
        <li [class.vs--mal]="s.fallo">
          <np-icon [name]="s.fallo ? 'warning' : 'upload-simple'" />
          <span class="vs__nombre">{{ s.nombre }}</span>
          @if (s.fallo) {
            <span>{{ t('fallo.' + s.fallo) }}</span>
            <button type="button" (click)="store.descartarSubida(s.clave)">
              <np-icon name="x" [label]="t('descartar')" />
            </button>
          } @else if (s.progreso >= 1) {
            <!-- Subida entera; falta que Storage la dé por buena. -->
            <span class="vs__terminando">{{ t('terminando') }}</span>
          } @else {
            <progress max="1" [value]="s.progreso">{{ s.progreso * 100 }}%</progress>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    .vs {
      display: grid;
      gap: var(--np-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .vs:empty {
      display: none;
    }
    li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2);
      font-size: var(--np-text-sm);
    }
    .vs--mal {
      color: var(--np-declined-fg);
    }
    .vs__nombre {
      min-inline-size: 0;
      overflow: hidden;
      font-weight: var(--np-weight-medium);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .vs__terminando {
      color: var(--np-surface-text-muted);
    }
    progress {
      flex: 1;
      min-inline-size: 6rem;
    }
    button {
      display: grid;
      place-items: center;
      min-inline-size: var(--np-tap-target);
      min-block-size: var(--np-tap-target);
      border: 0;
      background: transparent;
      color: inherit;
      cursor: pointer;
    }
  `,
})
export class Subidas {
  protected readonly store = inject(GaleriaStore);
}
