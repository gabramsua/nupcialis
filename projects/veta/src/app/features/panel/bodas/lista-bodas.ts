import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpStatusChip } from '@nupcialis/design-system/components/status-chip/status-chip';
import type { NpStatus } from '@nupcialis/design-system/tokens/semantic.generated';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import type { EstadoBoda } from '../../../dominio/avisos';
import type { BodaDelListado } from '../../../dominio/bodas';
import { webDeLaBoda } from '../../../dominio/enlaces';
import { faltaActivar } from '../../../dominio/publicacion';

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
 * Las bodas de un trozo del listado (el listado entero o un grupo), como
 * acordeones a todo el ancho: cerrados al principio, y se pueden abrir varios a
 * la vez. Cerrado se ve lo que se busca de un vistazo —nombres, fecha y
 * estado—; abierto, lugares, dirección y acciones. Es `<details>` nativo: se
 * abre con teclado y lo anuncia el lector de pantalla sin código propio.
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
          <li>
            <details class="veta-bodas__tarjeta">
              <summary>
                <np-icon class="veta-bodas__flecha" name="caret-down" />
                <span class="veta-bodas__nombres">
                  {{ t('pareja', { novio: boda.novio, novia: boda.novia }) }}
                </span>
                <span class="veta-bodas__fechaBoda">
                  <np-icon name="calendar" />
                  {{ fecha(boda.fecha) }}
                </span>
                <span class="veta-bodas__chips">
                  <np-status-chip
                    [status]="chip(boda.status)"
                    [label]="t('estado.' + boda.status)"
                  />
                  <np-status-chip
                    [status]="boda.infoCompleta ? 'confirmed' : 'attention'"
                    [label]="boda.infoCompleta ? t('infoCompleta') : t('faltaInfo')"
                  />
                  @if (sinActivar(boda)) {
                    <np-status-chip status="attention" [label]="t('sinActivar')" />
                  }
                </span>
              </summary>

              <div class="veta-bodas__cuerpo">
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
                  <a npButton size="sm" variant="primary" [routerLink]="['/webs/bodas', boda.id]">
                    <np-icon name="arrow-right" />
                    {{ t('abrir') }}
                  </a>
                  <!--
                    Para revisar cómo se ve: la web de verdad si está publicada
                    (en otra pestaña), y si no, la vista previa de la boda, también en otra pestaña
                    (Gabriel, 2026-12-03).
                  -->
                  @if (boda.status === 'active') {
                    <a
                      npButton
                      size="sm"
                      variant="secondary"
                      [href]="web(boda.slug)"
                      target="_blank"
                      rel="noopener"
                    >
                      <np-icon name="arrow-square-out" />
                      {{ t('verWeb') }}
                    </a>
                  } @else {
                    <a
                      npButton
                      size="sm"
                      variant="secondary"
                      [routerLink]="['/webs/bodas', boda.id]"
                      [queryParams]="{ previa: 1 }"
                      target="_blank"
                      rel="noopener"
                    >
                      <np-icon name="eye" />
                      {{ t('vistaPrevia') }}
                    </a>
                  }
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
                  <button
                    npButton
                    size="sm"
                    variant="ghost"
                    type="button"
                    (click)="borrar.emit(boda)"
                  >
                    <np-icon name="trash" />
                    {{ t('borrar') }}
                  </button>
                </span>
              </div>
            </details>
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
    .veta-bodas__tarjeta {
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
    }
    summary {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2) var(--np-space-4);
      min-block-size: 3.25rem;
      padding: var(--np-space-3) var(--np-space-4);
      cursor: pointer;
      list-style: none;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    .veta-bodas__flecha {
      transition: transform 0.15s;
    }
    details[open] .veta-bodas__flecha {
      transform: rotate(180deg);
    }
    .veta-bodas__nombres {
      font-weight: var(--np-weight-semibold);
      font-size: var(--np-text-lg);
    }
    .veta-bodas__fechaBoda,
    .veta-bodas__lugares span {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
    }
    .veta-bodas__chips {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
      margin-inline-start: auto;
    }
    .veta-bodas__cuerpo {
      display: grid;
      gap: var(--np-space-2);
      padding: 0 var(--np-space-4) var(--np-space-3);
      border-block-start: 1px solid var(--np-surface-border);
      padding-block-start: var(--np-space-3);
    }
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

  private readonly ubicacion = inject(DOCUMENT).location;

  protected web(slug: string): string {
    return webDeLaBoda(this.ubicacion.protocol, this.ubicacion.host, slug);
  }

  protected fecha(iso: string): string {
    return fechaLarga(iso);
  }

  protected sinActivar(boda: BodaDelListado): boolean {
    return faltaActivar({
      status: boda.status,
      confirmacionVisible: boda.confirmacionVisible ?? false,
      respuestasActivadas: boda.respuestasActivadas ?? false,
    });
  }

  protected chip(estado: EstadoBoda): NpStatus {
    return ESTADO_CHIP[estado];
  }
}
