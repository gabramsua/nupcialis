import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { PUERTA_CONFIRMACION_PUBLICA } from '../../../core/confirmaciones/confirmacion-publica-gateway';
import { ConfirmarVeta } from '../../web/confirmar/confirmar-veta';
import { TENANT_DE_LA_PREVIA, formularioDeLaPrevia } from './datos-de-la-previa';

/**
 * «Vista previa del formulario», bajo el editor de preguntas: el formulario que
 * verán los invitados, con las preguntas guardadas. Se rellena y se comprueba
 * (obligatorias, condiciones) pero no se envía: `ConfirmarVeta` con `soloVer`.
 *
 * Plegado, y se monta al abrirlo: así cada vez que se abre lee las preguntas
 * como estén en ese momento.
 */
@Component({
  selector: 'veta-formulario-previa',
  imports: [TranslocoDirective, NpIcon, ConfirmarVeta],
  providers: [{ provide: PUERTA_CONFIRMACION_PUBLICA, useFactory: formularioDeLaPrevia }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <details
      class="vfp"
      *transloco="let t; prefix: 'veta.formularioPrevia'"
      (toggle)="abierto.set($any($event.target).open)"
    >
      <summary>
        <np-icon name="eye" />
        <span>{{ t('titulo') }}</span>
        <np-icon class="vfp__flecha" name="caret-down" />
      </summary>
      <p class="vfp__ayuda">{{ t('ayuda') }}</p>
      @if (abierto()) {
        <div class="vfp__hoja">
          <veta-confirmar [tenant]="tenant" [soloVer]="true" />
        </div>
      }
    </details>
  `,
  styles: `
    .vfp {
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      padding: var(--np-space-2) var(--np-space-4);
      background: var(--np-surface-surface);
    }
    .vfp[open] {
      padding-block-end: var(--np-space-4);
    }
    summary {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      min-block-size: var(--np-tap-target);
      font-weight: var(--np-weight-semibold);
      cursor: pointer;
      list-style: none;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    .vfp__flecha {
      margin-inline-start: auto;
      transition: transform 0.15s;
    }
    .vfp[open] .vfp__flecha {
      transform: rotate(180deg);
    }
    .vfp__ayuda {
      margin: 0 0 var(--np-space-3);
      font-size: var(--np-text-sm);
      color: var(--np-surface-text-muted);
    }
    .vfp__hoja {
      max-inline-size: 36rem;
    }
  `,
})
export class FormularioPrevia {
  protected readonly abierto = signal(false);
  protected readonly tenant = TENANT_DE_LA_PREVIA;
}
