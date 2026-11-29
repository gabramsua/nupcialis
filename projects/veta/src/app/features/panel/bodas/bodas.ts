import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpEmptyState } from '@nupcialis/design-system/components/empty-state/empty-state';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpModal } from '@nupcialis/design-system/components/modal/modal';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import type { EstadoBoda } from '../../../dominio/avisos';
import { SIN_LUGAR, type AgruparPor, type BodaDelListado } from '../../../dominio/bodas';
import { AltaBoda } from './alta-boda';
import { ListaBodas } from './lista-bodas';
import { BodasStore } from './bodas.store';

/**
 * El listado de bodas de Carmen (REQUISITOS de Veta §4.2).
 *
 * Buscar arriba y siempre a mano; el resto de filtros, en una fila de
 * desplegables que se lee de un vistazo, y las fechas detrás de «Más filtros»
 * porque se usan menos. Agrupar es un desplegable más.
 *
 * Cada boda es una tarjeta, no una fila de tabla: el panel se diseña primero
 * para móvil (Nupcialis §9.1) y una tabla de nueve columnas no cabe en uno.
 */
@Component({
  selector: 'veta-bodas',
  imports: [
    TranslocoDirective,
    NpButton,
    NpEmptyState,
    NpInput,
    NpModal,
    NpIcon,
    AltaBoda,
    ListaBodas,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.bodas'">
      <header class="veta-bodas__cabecera">
        <h1>{{ t('titulo') }}</h1>
        <button npButton variant="primary" type="button" (click)="editando.set('nueva')">
          <np-icon name="plus" />
          {{ t('nueva') }}
        </button>
      </header>

      <section class="veta-bodas__filtros" [attr.aria-label]="t('filtros.titulo')">
        <input
          npInput
          type="search"
          class="veta-bodas__buscar"
          [attr.aria-label]="t('filtros.buscar')"
          [placeholder]="t('filtros.buscar')"
          [value]="store.filtro().texto ?? ''"
          (input)="store.cambiarFiltro({ texto: valor($event) })"
        />
        <div class="veta-bodas__fila">
          <select npInput [attr.aria-label]="t('filtros.estado')" (change)="estado(valor($event))">
            <option value="" [selected]="!store.filtro().status">
              {{ t('filtros.todosEstados') }}
            </option>
            @for (e of estados; track e) {
              <option [value]="e" [selected]="store.filtro().status === e">
                {{ t('estado.' + e) }}
              </option>
            }
          </select>
          <select
            npInput
            [attr.aria-label]="t('filtros.hacienda')"
            (change)="store.cambiarFiltro({ haciendaId: valor($event) || null })"
          >
            <option value="" [selected]="!store.filtro().haciendaId">
              {{ t('filtros.todasHaciendas') }}
            </option>
            @for (l of store.haciendas(); track l.id) {
              <option [value]="l.id" [selected]="store.filtro().haciendaId === l.id">
                {{ l.nombre }}
              </option>
            }
            <option [value]="sinLugar" [selected]="store.filtro().haciendaId === sinLugar">
              {{ t('sinHacienda') }}
            </option>
          </select>
          <select
            npInput
            [attr.aria-label]="t('filtros.iglesia')"
            (change)="store.cambiarFiltro({ iglesiaId: valor($event) || null })"
          >
            <option value="" [selected]="!store.filtro().iglesiaId">
              {{ t('filtros.todasIglesias') }}
            </option>
            @for (l of store.iglesias(); track l.id) {
              <option [value]="l.id" [selected]="store.filtro().iglesiaId === l.id">
                {{ l.nombre }}
              </option>
            }
            <option [value]="sinLugar" [selected]="store.filtro().iglesiaId === sinLugar">
              {{ t('civil') }}
            </option>
          </select>
          <select npInput [attr.aria-label]="t('filtros.info')" (change)="info(valor($event))">
            <option
              value=""
              [selected]="
                store.filtro().infoCompleta === undefined || store.filtro().infoCompleta === null
              "
            >
              {{ t('filtros.infoTodas') }}
            </option>
            <option value="si" [selected]="store.filtro().infoCompleta === true">
              {{ t('infoCompleta') }}
            </option>
            <option value="no" [selected]="store.filtro().infoCompleta === false">
              {{ t('faltaInfo') }}
            </option>
          </select>
          <select npInput [attr.aria-label]="t('agrupar.titulo')" (change)="agrupar(valor($event))">
            <option value="">{{ t('agrupar.no') }}</option>
            @for (a of agrupaciones; track a) {
              <option [value]="a" [selected]="store.agrupar() === a">
                {{ t('agrupar.' + a) }}
              </option>
            }
          </select>
        </div>

        <div class="veta-bodas__fila">
          <button
            npButton
            size="sm"
            variant="ghost"
            type="button"
            [attr.aria-expanded]="masFiltros()"
            (click)="masFiltros.set(!masFiltros())"
          >
            <np-icon name="funnel" />
            {{ t('filtros.mas') }}
          </button>
          @if (store.hayFiltro()) {
            <button
              npButton
              size="sm"
              variant="ghost"
              type="button"
              (click)="store.limpiarFiltro()"
            >
              <np-icon name="x" />
              {{ t('filtros.limpiar') }}
            </button>
          }
          <span class="veta-bodas__cuantas" role="status">
            {{ t('cuantas', { n: store.filtradas().length, total: store.bodas().length }) }}
          </span>
        </div>

        @if (masFiltros()) {
          <div class="veta-bodas__fila">
            @for (rango of rangos; track rango.clave) {
              <label class="veta-bodas__fecha">
                {{ t('filtros.' + rango.clave) }}
                <input
                  npInput
                  type="date"
                  [value]="store.filtro()[rango.clave] ?? ''"
                  (change)="rangoFecha(rango.clave, valor($event))"
                />
              </label>
            }
          </div>
        }
      </section>

      @if (store.estado() === 'lista' && store.bodas().length === 0) {
        <np-empty-state icon="diamond" [title]="t('vacio')" [description]="t('vacioTexto')" />
      } @else if (store.filtradas().length === 0 && store.estado() === 'lista') {
        <np-empty-state icon="magnifying-glass" [title]="t('sinResultados')" />
      }

      @if (store.grupos(); as grupos) {
        @for (grupo of grupos; track grupo.clave) {
          <section class="veta-bodas__grupo">
            <h2>
              {{ nombreGrupo(grupo.clave, grupo.nombre, t) }}
              <small>({{ grupo.bodas.length }})</small>
            </h2>
            <veta-lista-bodas
              [bodas]="grupo.bodas"
              (editar)="editando.set($event)"
              (borrar)="abrirBorrado($event)"
            />
          </section>
        }
      } @else {
        <veta-lista-bodas
          [bodas]="store.filtradas()"
          (editar)="editando.set($event)"
          (borrar)="abrirBorrado($event)"
        />
      }

      @if (editando(); as cual) {
        <veta-alta-boda
          [boda]="cual === 'nueva' ? null : (store.guardada(cual) ?? null)"
          (cerrado)="editando.set(null)"
          (guardada)="editando.set(null)"
        />
      }

      @if (borrando(); as boda) {
        <np-modal [open]="true" [heading]="t('borrado.titulo')" (closed)="borrando.set(null)">
          <p>
            {{
              t('borrado.texto', { pareja: t('pareja', { novio: boda.novio, novia: boda.novia }) })
            }}
          </p>
          <label class="veta-bodas__confirmar">
            {{ t('borrado.escribe', { slug: boda.slug }) }}
            <input
              npInput
              [value]="confirmacion()"
              (input)="confirmacion.set(valor($event))"
              autocomplete="off"
              spellcheck="false"
            />
          </label>
          <div np-modal-actions>
            <button npButton variant="ghost" type="button" (click)="borrando.set(null)">
              {{ t('alta.cancelar') }}
            </button>
            <button
              npButton
              variant="danger"
              type="button"
              [disabled]="confirmacion() !== boda.slug"
              (click)="borrar(boda.id)"
            >
              <np-icon name="trash" />
              {{ t('borrado.confirmar') }}
            </button>
          </div>
        </np-modal>
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--np-space-4);
    }
    .veta-bodas__cabecera {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--np-space-3);
    }
    h1 {
      margin: 0;
      font-size: var(--np-text-xl);
    }
    h2 {
      margin: 0;
      font-size: var(--np-text-lg);
    }
    h2 small {
      color: var(--np-surface-text-muted);
      font-weight: var(--np-weight-regular);
    }
    .veta-bodas__filtros {
      display: grid;
      gap: var(--np-space-2);
    }
    .veta-bodas__fila {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2);
    }
    .veta-bodas__fila select {
      flex: 1 1 10rem;
      inline-size: auto;
    }
    .veta-bodas__cuantas {
      margin-inline-start: auto;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .veta-bodas__fecha {
      display: grid;
      gap: var(--np-space-1);
      font-size: var(--np-text-sm);
      flex: 1 1 10rem;
    }
    .veta-bodas__grupo {
      display: grid;
      gap: var(--np-space-2);
    }
    .veta-bodas__confirmar {
      display: grid;
      gap: var(--np-space-2);
    }
  `,
})
export class PantallaBodas {
  protected readonly store = inject(BodasStore);

  protected readonly estados: readonly EstadoBoda[] = ['draft', 'active', 'archived'];
  protected readonly agrupaciones: readonly AgruparPor[] = ['hacienda', 'iglesia', 'infoCompleta'];
  protected readonly rangos = [
    { clave: 'fechaDesde' },
    { clave: 'fechaHasta' },
    { clave: 'lanzamientoDesde' },
    { clave: 'lanzamientoHasta' },
  ] as const;
  protected readonly sinLugar = SIN_LUGAR;

  protected readonly masFiltros = signal(false);
  protected readonly editando = signal<'nueva' | string | null>(null);
  protected readonly borrando = signal<BodaDelListado | null>(null);
  protected readonly confirmacion = signal('');

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected estado(valor: string): void {
    this.store.cambiarFiltro({ status: (valor || null) as EstadoBoda | null });
  }

  protected info(valor: string): void {
    this.store.cambiarFiltro({ infoCompleta: valor === '' ? null : valor === 'si' });
  }

  protected agrupar(valor: string): void {
    this.store.agrupar.set((valor || null) as AgruparPor | null);
  }

  protected nombreGrupo(clave: string, nombre: string | null, t: (k: string) => string): string {
    if (nombre) return nombre;
    if (clave === 'si') return t('infoCompleta');
    if (clave === 'no') return t('faltaInfo');
    return this.store.agrupar() === 'iglesia' ? t('civil') : t('sinHacienda');
  }

  protected rangoFecha(
    clave: 'fechaDesde' | 'fechaHasta' | 'lanzamientoDesde' | 'lanzamientoHasta',
    valor: string,
  ): void {
    this.store.cambiarFiltro({ [clave]: valor || null });
  }

  protected abrirBorrado(boda: BodaDelListado): void {
    this.confirmacion.set('');
    this.borrando.set(boda);
  }

  protected async borrar(id: string): Promise<void> {
    await this.store.borrar(id);
    this.borrando.set(null);
  }
}
