import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import type { ResultadoTenant } from '@nupcialis/core/tenant/tenant-loader';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { PUERTA_CONFIRMACION_PUBLICA } from '../../../core/confirmaciones/confirmacion-publica-gateway';
import { ConfirmarVeta } from '../confirmar/confirmar-veta';
import { DatosWebVeta } from './datos-web-veta';

/**
 * La sección de confirmación de Veta: el formulario mismo, en la página, y no
 * un cartel que lleve a otra (la web es una sola página).
 *
 * Se descarga al acercarse a la sección (`@defer on viewport`): el cifrado y la
 * validación no pesan en la portada, que es lo que abre todo el mundo.
 *
 * En la **vista previa del panel** no hay web a la que contestar: sale el
 * formulario con las preguntas del panel, que se rellena pero no se envía. Sin
 * puerta ninguna, una tarjeta que dice dónde irá.
 */
@Component({
  selector: 'veta-confirmar-en-linea',
  imports: [TranslocoDirective, NpIcon, ConfirmarVeta],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (web && puerta) {
      @defer (on viewport) {
        <veta-confirmar [tenant]="web.tenant()" />
      } @placeholder {
        <div class="ce__hueco"></div>
      }
    } @else if (puerta) {
      <!-- La vista previa del panel: el formulario de verdad, sin enviar. -->
      @defer (on viewport) {
        <veta-confirmar [tenant]="tenantDePrevia" [soloVer]="true" />
      } @placeholder {
        <div class="ce__hueco"></div>
      }
    } @else {
      <p class="ce__previa" *transloco="let t; prefix: 'veta.publico'">
        <np-icon name="check-circle" weight="fill" />
        {{ t('formularioAqui') }}
      </p>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .ce__hueco {
      min-block-size: 12rem;
    }
    .ce__previa {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin: 0;
      padding: 1rem;
      border: 1px dashed currentColor;
      border-radius: 1rem;
      opacity: 0.85;
    }
  `,
})
export class ConfirmarEnLinea {
  protected readonly web = inject(DatosWebVeta, { optional: true });
  protected readonly puerta = inject(PUERTA_CONFIRMACION_PUBLICA, { optional: true });
  protected readonly tenantDePrevia = { tipo: 'ok', slug: 'previa' } as unknown as ResultadoTenant;
}
