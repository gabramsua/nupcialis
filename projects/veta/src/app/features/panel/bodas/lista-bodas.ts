import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpStatusChip } from '@nupcialis/design-system/components/status-chip/status-chip';
import type { NpStatus } from '@nupcialis/design-system/tokens/semantic.generated';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import type { EstadoBoda } from '../../../dominio/avisos';
import type { BodaDelListado } from '../../../dominio/bodas';

const ESTADO_CHIP: Record<EstadoBoda, NpStatus> = {
  draft: 'pending',
  active: 'confirmed',
  archived: 'info',
};

const FECHA_LARGA = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** `AAAA-MM-DD` → «17 de abril de 2027», sin que la zona del navegador mueva el día. */
export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number) as [number, number, number];
  return FECHA_LARGA.format(new Date(Date.UTC(a, m - 1, d)));
}

/**
 * Las tarjetas de un trozo del listado: el listado entero o un grupo.
 *
 * Estado e info completa van con su chip, que lleva color, icono y texto: el
 * color no viaja solo. La hacienda y la iglesia llevan su icono, y «Civil»
 * cuando no hay iglesia.
 */
@Component({
  selector: 'veta-lista-bodas',
  imports: [RouterLink, TranslocoDirective, NpButton, NpStatusChip, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.bodas'">
      <ul class="veta-bodas__lista">
        @for (boda of bodas(); track boda.id) {
          <li class="veta-bodas__tarjeta">
            <a class="veta-bodas__nombres" [routerLink]="['/webs/bodas', boda.id]">
              {{ t('pareja', { novio: boda.novio, novia: boda.novia }) }}
            </a>
            <span class="veta-bodas__fechaBoda">
              <np-icon name="calendar" />
              {{ fecha(boda.fecha) }}
            </span>
            <span class="veta-bodas__chips">
              <np-status-chip [status]="chip(boda.status)" [label]="t('estado.' + boda.status)" />
              <np-status-chip
                [status]="boda.infoCompleta ? 'confirmed' : 'attention'"
                [label]="boda.infoCompleta ? t('infoCompleta') : t('faltaInfo')"
              />
            </span>
            <span class="veta-bodas__lugares">
              <span><np-icon name="tent" /> {{ boda.haciendaNombre ?? t('sinHacienda') }}</span>
              <span><np-icon name="church" /> {{ boda.iglesiaNombre ?? t('civil') }}</span>
            </span>
            <span class="veta-bodas__meta">
              <code>{{ boda.slug }}</code>
              @if (boda.lanzamiento) {
                · {{ t('lanzamiento', { fecha: fecha(boda.lanzamiento) }) }}
              }
            </span>
            <span class="veta-bodas__acciones">
              <button
                npButton
                size="sm"
                variant="ghost"
                type="button"
                (click)="editar.emit(boda.id)"
              >
                <np-icon name="pencil-simple" />
                {{ t('editarDatos') }}
              </button>
              <button npButton size="sm" variant="ghost" type="button" (click)="borrar.emit(boda)">
                <np-icon name="trash" />
                {{ t('borrar') }}
              </button>
            </span>
          </li>
        }
      </ul>
    </ng-container>
  `,
  styles: `
    .veta-bodas__lista {
      display: grid;
      gap: var(--np-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    @media (min-width: 64rem) {
      .veta-bodas__lista {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .veta-bodas__tarjeta {
      display: grid;
      gap: var(--np-space-2);
      padding: var(--np-space-3) var(--np-space-4);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
    }
    .veta-bodas__nombres {
      font-weight: var(--np-weight-semibold);
      color: var(--np-surface-text);
      font-size: var(--np-text-lg);
    }
    .veta-bodas__fechaBoda,
    .veta-bodas__lugares span {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
    }
    .veta-bodas__chips,
    .veta-bodas__lugares,
    .veta-bodas__acciones {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2) var(--np-space-3);
    }
    .veta-bodas__lugares,
    .veta-bodas__meta {
      font-size: var(--np-text-sm);
      color: var(--np-surface-text-muted);
    }
  `,
})
export class ListaBodas {
  readonly bodas = input.required<readonly BodaDelListado[]>();
  readonly editar = output<string>();
  readonly borrar = output<BodaDelListado>();

  protected fecha(iso: string): string {
    return fechaLarga(iso);
  }

  protected chip(estado: EstadoBoda): NpStatus {
    return ESTADO_CHIP[estado];
  }
}
