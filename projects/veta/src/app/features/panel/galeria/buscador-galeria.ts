import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import {
  SIN_FILTRO_GALERIA,
  filtroGaleriaPuesto,
  type FiltroGaleria,
  type LugarConImagenes,
} from '../../../dominio/busqueda-galeria';
import { Autocompletar, type OpcionAutocompletar } from '../compartidos/autocompletar';

/**
 * Buscar en la galería: texto libre, hacienda e iglesia. Los mismos campos
 * que el listado de bodas, para que Carmen no tenga que aprender otros. Solo
 * ofrece los lugares que tienen alguna imagen. La iglesia va primero (Gabriel,
 * 2026-12-02).
 */
@Component({
  selector: 'veta-buscador-galeria',
  imports: [TranslocoDirective, NpInput, NpIcon, Autocompletar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="vb"
      *transloco="let t; prefix: 'veta.galeria.buscar'"
      [attr.aria-label]="t('titulo')"
    >
      <label class="vb__texto">
        <np-icon name="magnifying-glass" />
        <input
          npInput
          type="search"
          [attr.aria-label]="t('texto')"
          [placeholder]="t('texto')"
          [value]="filtro().texto"
          (input)="cambiar({ texto: valor($event) })"
        />
      </label>
      @if (iglesias().length > 0) {
        <veta-autocompletar
          class="vb__lugar"
          [etiqueta]="t('iglesia')"
          [placeholder]="t('todasIglesias')"
          [opciones]="opcionesIglesia()"
          [valor]="filtro().iglesiaId"
          (cambio)="cambiar({ iglesiaId: $event })"
        />
      }
      @if (haciendas().length > 0) {
        <veta-autocompletar
          class="vb__lugar"
          [etiqueta]="t('hacienda')"
          [placeholder]="t('todasHaciendas')"
          [opciones]="opcionesHacienda()"
          [valor]="filtro().haciendaId"
          (cambio)="cambiar({ haciendaId: $event })"
        />
      }
      @if (puesto()) {
        <button type="button" class="vb__quitar" (click)="filtro.set(sinFiltro)">
          <np-icon name="x" />
          {{ t('quitar') }}
        </button>
      }
    </section>
  `,
  styles: `
    .vb {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2);
    }
    .vb__texto {
      position: relative;
      flex: 2 1 16rem;
      display: flex;
      align-items: center;
    }
    .vb__texto np-icon {
      position: absolute;
      inset-inline-start: var(--np-space-3);
      color: var(--np-surface-text-muted);
      pointer-events: none;
    }
    .vb__texto input {
      inline-size: 100%;
      padding-inline-start: calc(var(--np-space-3) * 2 + 1em);
    }
    .vb__lugar {
      flex: 1 1 12rem;
    }
    .vb__quitar {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
      min-block-size: var(--np-tap-target);
      padding-inline: var(--np-space-2);
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-decoration: underline;
      text-underline-offset: 0.2em;
      cursor: pointer;
    }
  `,
})
export class BuscadorGaleria {
  readonly filtro = model<FiltroGaleria>(SIN_FILTRO_GALERIA);
  readonly haciendas = input<readonly LugarConImagenes[]>([]);
  readonly iglesias = input<readonly LugarConImagenes[]>([]);

  protected readonly sinFiltro = SIN_FILTRO_GALERIA;
  protected readonly puesto = computed(() => filtroGaleriaPuesto(this.filtro()));
  protected readonly opcionesHacienda = computed(() => opciones(this.haciendas()));
  protected readonly opcionesIglesia = computed(() => opciones(this.iglesias()));

  protected cambiar(cambio: Partial<FiltroGaleria>): void {
    this.filtro.update((f) => ({ ...f, ...cambio }));
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }
}

function opciones(lugares: readonly LugarConImagenes[]): readonly OpcionAutocompletar[] {
  return lugares.map((l) => ({ id: l.id, nombre: l.nombre }));
}
