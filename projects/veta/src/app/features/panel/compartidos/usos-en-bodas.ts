import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import type { NpIconName } from '@nupcialis/design-system/icons/icon-name.generated';

import {
  afectaAWebsVivas,
  agruparUsos,
  cuentaPorEstado,
  type EstadoBoda,
  type UsoEnBoda,
} from '../../../dominio/usos';
import { fechaLarga } from '../bodas/lista-bodas';

/** Icono de cada estado: el color nunca va solo (CLAUDE.md, sistema visual). */
const ICONO: Record<EstadoBoda, NpIconName> = {
  active: 'eye',
  draft: 'pencil-simple',
  archived: 'archive',
};

/**
 * Antes de borrar algo reutilizable (una imagen, una fuente): **cuántas** bodas
 * lo usan y **en qué estado** están, con sus nombres y fechas. Siete bodas
 * archivadas no son lo mismo que siete publicadas, y el aviso lo dice en la
 * primera línea.
 *
 * `usos` es `null` mientras se mira.
 */
@Component({
  selector: 'veta-usos-en-bodas',
  imports: [TranslocoDirective, NpAlert, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.usos'">
      @if (usos(); as lista) {
        @if (lista.length === 0) {
          <p>{{ t('ninguna') }}</p>
        } @else {
          <np-alert
            [status]="vivas() ? 'attention' : 'info'"
            [heading]="t(lista.length === 1 ? 'una' : 'varias', { n: lista.length })"
          >
            <p class="vu__resumen">
              @for (c of cuentas(); track c.status; let ultimo = $last) {
                <span class="vu__estado">
                  <np-icon [name]="icono[c.status]" />
                  {{ t((c.n === 1 ? 'cuentaUna.' : 'cuenta.') + c.status, { n: c.n }) }}</span
                >{{ ultimo ? '' : ' · ' }}
              }
            </p>
            <p>{{ vivas() ? t('afecta') : t('soloArchivadas') }}</p>
          </np-alert>
          @for (g of grupos(); track g.status) {
            <h3 class="vu__grupo">
              <np-icon [name]="icono[g.status]" />
              {{ t('grupo.' + g.status) }}
            </h3>
            <ul class="vu__bodas">
              @for (u of g.bodas; track u.weddingId) {
                <li>
                  {{ u.nombres }}
                  @if (u.fecha) {
                    <small>{{ fecha(u.fecha) }}</small>
                  }
                </li>
              }
            </ul>
          }
        }
      } @else {
        <p>{{ t('mirando') }}</p>
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--np-space-2);
    }
    p {
      margin: 0;
    }
    .vu__resumen {
      font-weight: var(--np-weight-medium);
    }
    .vu__estado,
    .vu__grupo {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
    }
    .vu__grupo {
      margin: var(--np-space-2) 0 0;
      font-size: var(--np-text-sm);
    }
    .vu__bodas {
      display: grid;
      gap: var(--np-space-1);
      margin: 0;
      padding-inline-start: var(--np-space-5);
    }
    .vu__bodas small {
      margin-inline-start: var(--np-space-2);
      color: var(--np-surface-text-muted);
    }
  `,
})
export class UsosEnBodas {
  readonly usos = input<readonly UsoEnBoda[] | null>(null);

  protected readonly icono = ICONO;
  protected readonly cuentas = computed(() => cuentaPorEstado(this.usos() ?? []));
  protected readonly grupos = computed(() => agruparUsos(this.usos() ?? []));
  protected readonly vivas = computed(() => afectaAWebsVivas(this.usos() ?? []));

  protected fecha(iso: string): string {
    return fechaLarga(iso);
  }
}
