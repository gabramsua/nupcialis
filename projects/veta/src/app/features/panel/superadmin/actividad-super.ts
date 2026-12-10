import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { descargarXlsx } from '@nupcialis/features/panel/invitados/exportar-xlsx';
import { PLANTILLAS } from '@nupcialis/features/public-site/plantillas/catalogo';

import { PUERTA_SUPERADMIN } from '../../../core/superadmin/superadmin-gateway';
import {
  SIN_FILTRO_DE_ACTIVIDAD,
  agrupar,
  filtrarActividad,
  type EntradaDeActividad,
  type FiltroDeActividad,
  type GrupoDeActividad,
  type TipoOperacion,
} from '../../../dominio/actividad';
import { fechaHora } from '../../../dominio/respuestas';

/** Cuántas entradas se traen: las últimas. Con eso hay meses de trabajo. */
const LIMITE = 1500;

/**
 * El registro de actividad: quién hizo qué, en qué boda y cuándo. Las
 * operaciones seguidas de la misma persona sobre lo mismo van en una línea
 * («editó los textos 12 veces»). Con filtros y Excel de lo filtrado.
 */
@Component({
  selector: 'veta-actividad-super',
  imports: [TranslocoDirective, RouterLink, NpButton, NpInput, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.superadmin.actividad'">
      <div class="su__tarjeta">
        <div class="su__filtros">
          <label class="su__buscar">
            {{ t('filtros.buscar') }}
            <input
              npInput
              type="search"
              [placeholder]="t('filtros.buscarPista')"
              [value]="filtro().texto"
              (input)="cambiar({ texto: valor($event) })"
            />
          </label>
          <label>
            {{ t('filtros.boda') }}
            <select
              npInput
              [value]="filtro().bodaId ?? ''"
              (change)="cambiar({ bodaId: valor($event) || null })"
            >
              <option value="">{{ t('filtros.todas') }}</option>
              @for (b of bodas(); track b.id) {
                <option [value]="b.id">{{ b.nombre || b.id }}</option>
              }
            </select>
          </label>
          <label>
            {{ t('filtros.tipo') }}
            <select npInput [value]="filtro().tipo ?? ''" (change)="cambiarTipo(valor($event))">
              <option value="">{{ t('filtros.todos') }}</option>
              @for (tipo of tipos(); track tipo) {
                <option [value]="tipo">{{ t('tipos.' + tipo) }}</option>
              }
            </select>
          </label>
          <label>
            {{ t('filtros.persona') }}
            <select
              npInput
              [value]="filtro().email ?? ''"
              (change)="cambiar({ email: valor($event) || null })"
            >
              <option value="">{{ t('filtros.todas') }}</option>
              @for (e of personas(); track e) {
                <option [value]="e">{{ e }}</option>
              }
            </select>
          </label>
          <label>
            {{ t('filtros.desde') }}
            <input
              npInput
              type="date"
              [value]="filtro().desde ?? ''"
              (change)="cambiar({ desde: valor($event) || null })"
            />
          </label>
          <label>
            {{ t('filtros.hasta') }}
            <input
              npInput
              type="date"
              [value]="filtro().hasta ?? ''"
              (change)="cambiar({ hasta: valor($event) || null })"
            />
          </label>
        </div>
      </div>

      <div class="su__acciones">
        <p class="su__ayuda" aria-live="polite">
          {{ t('cuantas', { n: filtradas().length, total: entradas().length }) }}
          @if (hayFiltro()) {
            ·
            <button type="button" class="su__limpiar" (click)="filtro.set(sinFiltro)">
              {{ t('filtros.quitar') }}
            </button>
          }
        </p>
        <button
          npButton
          variant="secondary"
          size="sm"
          type="button"
          [disabled]="filtradas().length === 0"
          (click)="excel()"
        >
          <np-icon name="download-simple" />
          {{ t('excel') }}
        </button>
      </div>

      @switch (estado()) {
        @case ('cargando') {
          <p class="su__vacio">{{ t('cargando') }}</p>
        }
        @case ('error') {
          <p class="su__vacio">{{ t('error') }}</p>
        }
        @default {
          @if (grupos().length === 0) {
            <p class="su__vacio">{{ t(entradas().length === 0 ? 'nada' : 'nadaConFiltro') }}</p>
          } @else {
            <div class="su__tarjeta">
              <ul class="su__lista">
                @for (g of grupos(); track g.clave) {
                  <li>
                    <span class="su__hora">{{ hora(g) }}</span>
                    <div>
                      <p class="su__frase">
                        <strong>{{ persona(g.primera.email) }}</strong>
                        {{ frase(g.primera) }}
                        @if (g.veces > 1) {
                          <span class="su__veces">{{ t('veces', { n: g.veces }) }}</span>
                        }
                      </p>
                      <div class="su__etiquetas">
                        @if (g.primera.boda; as b) {
                          <a class="su__etiqueta" [routerLink]="['/webs/bodas', b.id]">
                            <np-icon name="diamond" />
                            {{ b.nombre || b.id }}
                          </a>
                        }
                        @if (g.primera.objeto?.coleccion === 'galeria') {
                          <a class="su__etiqueta" routerLink="/webs/galeria">
                            <np-icon name="images" />
                            {{ t('irGaleria') }}
                          </a>
                        }
                      </div>
                    </div>
                  </li>
                }
              </ul>
            </div>
          }
        }
      }
    </ng-container>
  `,
  styleUrls: ['./comun.scss'],
  styles: `
    .su__veces {
      margin-inline-start: var(--np-space-1);
      padding: 0 var(--np-space-2);
      border-radius: var(--np-radius-full);
      background: var(--np-info-bg);
      color: var(--np-info-fg);
      font-size: var(--np-text-xs);
      white-space: nowrap;
    }
    .su__limpiar {
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-decoration: underline;
      cursor: pointer;
    }
  `,
})
export class ActividadSuper {
  private readonly puerta = inject(PUERTA_SUPERADMIN);
  private readonly transloco = inject(TranslocoService);

  protected readonly estado = signal<'cargando' | 'lista' | 'error'>('cargando');
  protected readonly entradas = signal<readonly EntradaDeActividad[]>([]);
  protected readonly filtro = signal<FiltroDeActividad>(SIN_FILTRO_DE_ACTIVIDAD);
  protected readonly sinFiltro = SIN_FILTRO_DE_ACTIVIDAD;

  protected readonly filtradas = computed(() => filtrarActividad(this.entradas(), this.filtro()));
  protected readonly grupos = computed(() => agrupar(this.filtradas()));
  protected readonly hayFiltro = computed(
    () => JSON.stringify(this.filtro()) !== JSON.stringify(SIN_FILTRO_DE_ACTIVIDAD),
  );

  /** Las bodas que salen en el registro, con su último nombre conocido. */
  protected readonly bodas = computed(() => {
    const vistas = new Map<string, string>();
    for (const e of this.entradas())
      if (e.boda && !vistas.has(e.boda.id)) vistas.set(e.boda.id, e.boda.nombre);
    return [...vistas.entries()]
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });
  protected readonly tipos = computed(() =>
    [...new Set(this.entradas().map((e) => e.tipo))].sort(),
  );
  protected readonly personas = computed(() =>
    [...new Set(this.entradas().map((e) => e.email))].sort(),
  );

  constructor() {
    void this.puerta.actividad(LIMITE).then((r) => {
      if (r.ok) {
        this.entradas.set(r.valor);
        this.estado.set('lista');
      } else {
        this.estado.set('error');
      }
    });
  }

  protected cambiar(cambio: Partial<FiltroDeActividad>): void {
    this.filtro.update((f) => ({ ...f, ...cambio }));
  }

  protected cambiarTipo(valor: string): void {
    this.cambiar({ tipo: (valor || null) as TipoOperacion | null });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }

  /** «carmen» de «carmen@correo.es»: lo que se lee de un vistazo. */
  protected persona(email: string): string {
    return email.split('@')[0] || email || this.t('alguien');
  }

  protected hora(g: GrupoDeActividad): string {
    if (!g.hasta) return '';
    const hasta = fechaHora(g.hasta);
    if (g.veces === 1 || !g.desde) return hasta;
    // «10:02–10:15 03/12/2026»: el mismo día, solo las horas.
    const desde = fechaHora(g.desde);
    return desde.slice(6) === hasta.slice(6)
      ? `${desde.slice(0, 5)}–${hasta}`
      : `${desde} – ${hasta}`;
  }

  /** La operación en palabras: «publicó la web», «añadió una imagen «Portada»»… */
  protected frase(e: EntradaDeActividad): string {
    const d = e.detalle;
    switch (e.tipo) {
      case 'modulo':
      case 'catalogo': {
        const o = e.objeto;
        if (!o) return this.t(`op.${e.tipo}Sin`);
        return this.t('op.objeto', {
          accion: this.t(`acciones.${o.accion}`),
          que: this.t(`colecciones.${o.coleccion}`),
          nombre: o.nombre,
        });
      }
      case 'plantilla':
        return this.t('op.plantilla', {
          antes: plantilla(d['antes']),
          despues: plantilla(d['despues']),
        });
      case 'direccion':
        return this.t('op.direccion', { antes: d['antes'] ?? '', despues: d['despues'] ?? '' });
      case 'infoCompleta':
        return this.t(d['valor'] === 'si' ? 'op.infoCompletaSi' : 'op.infoCompletaNo');
      case 'textos':
        return this.t('op.textos', {
          cuales: (d['cuales'] ?? '')
            .split(',')
            .filter(Boolean)
            .map((c) => this.t(`textos.${c}`))
            .join(', '),
        });
      default:
        return this.t(`op.${e.tipo}`);
    }
  }

  protected async excel(): Promise<void> {
    const filas = this.filtradas().map((e) => [
      e.cuando ? fechaHora(e.cuando) : '',
      e.email,
      this.frase(e),
      e.boda?.nombre ?? '',
    ]);
    await descargarXlsx(
      [
        {
          nombre: this.t('hoja'),
          columnas: [
            { titulo: this.t('columnas.cuando'), ancho: 18 },
            { titulo: this.t('columnas.quien'), ancho: 30 },
            { titulo: this.t('columnas.que'), ancho: 60 },
            { titulo: this.t('columnas.boda'), ancho: 30 },
          ],
          filas,
        },
      ],
      'actividad-veta.xlsx',
    );
  }

  private t(clave: string, params?: Record<string, unknown>): string {
    return this.transloco.translate(`veta.superadmin.actividad.${clave}`, params);
  }
}

/** El nombre de la plantilla («Clásica»), o el id si ya no existe. */
function plantilla(id: string | undefined): string {
  return PLANTILLAS.find((p) => p.id === id)?.nombre ?? id ?? '—';
}
