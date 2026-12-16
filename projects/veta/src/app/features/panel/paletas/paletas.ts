import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpEmptyState } from '@nupcialis/design-system/components/empty-state/empty-state';
import { NpField } from '@nupcialis/design-system/components/field/field';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpStatusChip } from '@nupcialis/design-system/components/status-chip/status-chip';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import {
  leerColores,
  repartirPapeles,
  textoLegible,
  validarPaleta,
  type PaletaDelEstudio,
} from '../../../dominio/paletas';
import { PaletasStore, type OrdenPaletas } from './paletas.store';

/**
 * Las paletas de Carmen (REQUISITOS de Veta §6.3).
 *
 * **Tiene que ser extraordinariamente sencilla.** Por eso:
 *
 * - Un solo formulario arriba, para crear y para editar: nombre y los colores
 *   **pegados de una vez**, como salen de su herramienta de diseño.
 * - Las muestras se ven **mientras escribe**, y lo que no es un color se señala
 *   por su nombre, sin perder el resto.
 * - El aviso de contraste avisa y no bloquea: el color es su oficio.
 * - Borrar pide un segundo toque en el mismo sitio, sin ventana encima.
 */
@Component({
  selector: 'veta-paletas',
  imports: [
    TranslocoDirective,
    NpAlert,
    NpButton,
    NpEmptyState,
    NpField,
    NpInput,
    NpStatusChip,
    NpIcon,
  ],
  providers: [PaletasStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.paletas'">
      <h1>{{ t('titulo') }}</h1>
      <p class="veta-paletas__intro">{{ t('intro') }}</p>

      <form class="veta-paletas__form" (submit)="$event.preventDefault(); guardar()">
        <np-field [label]="t('nombre')" [required]="true">
          <input
            npInput
            [value]="nombre()"
            (input)="nombre.set(valor($event))"
            [placeholder]="t('nombreEjemplo')"
            autocomplete="off"
          />
        </np-field>
        <np-field
          [label]="t('colores')"
          [required]="true"
          [hint]="t('coloresPista', { min: 3, max: 6 })"
          [error]="errorColores()"
        >
          <textarea
            npInput
            rows="2"
            [value]="texto()"
            (input)="texto.set(valor($event))"
            placeholder="#A3B18A #588157 #3A5A40 #DAD7CD"
            spellcheck="false"
          ></textarea>
        </np-field>

        @if (lectura().colores.length > 0) {
          <div class="veta-paletas__muestras" [attr.aria-label]="t('vistaPrevia')">
            @for (color of lectura().colores; track color; let i = $index) {
              <span class="veta-paletas__muestra" [style.background]="color">
                <span>{{ i === 0 ? t('principal') : '' }}</span>
                <code>{{ color }}</code>
              </span>
            }
          </div>
          @if (sinContraste()) {
            <np-alert status="attention" [heading]="t('contrasteTitulo')">
              <p>{{ t('contrasteTexto') }}</p>
            </np-alert>
          }
        }

        <div class="veta-paletas__acciones">
          <button npButton variant="primary" type="submit" [disabled]="!lista()">
            <np-icon [name]="editando() ? 'check' : 'plus'" />
            {{ editando() ? t('guardarCambios') : t('anadir') }}
          </button>
          @if (editando()) {
            <button npButton variant="ghost" type="button" (click)="limpiar()">
              {{ t('cancelar') }}
            </button>
          }
        </div>
        @if (porQueNo(); as motivo) {
          <p class="veta-paletas__falta">{{ t('falta.' + motivo, { min: 3, max: 6 }) }}</p>
        }
        @if (aviso(); as a) {
          @if (a.tipo === 'ok') {
            <np-alert status="confirmed" [heading]="t('guardada', { nombre: a.nombre })" />
          } @else {
            <np-alert status="declined" [heading]="t('noGuardada')">
              <p>{{ t('fallo.' + a.fallo) }}</p>
            </np-alert>
          }
        }
      </form>

      @if (store.estado() === 'error') {
        <np-alert status="declined" [heading]="t('noCargan')">
          <p>{{ t('fallo.error') }}</p>
        </np-alert>
      }

      <div class="veta-paletas__orden" role="group" [attr.aria-label]="t('ordenar')">
        @for (orden of ordenes; track orden) {
          <button
            npButton
            size="sm"
            type="button"
            [variant]="store.orden() === orden ? 'primary' : 'ghost'"
            [attr.aria-pressed]="store.orden() === orden"
            (click)="store.orden.set(orden)"
          >
            {{ t('orden.' + orden) }}
          </button>
        }
      </div>

      @if (store.paletas().length === 0 && store.estado() === 'lista') {
        <np-empty-state icon="palette" [title]="t('vacia')" [description]="t('vaciaTexto')" />
      }

      <ul class="veta-paletas__lista">
        @for (
          paleta of store.paletas();
          track paleta.id;
          let primera = $first;
          let ultima = $last
        ) {
          <li
            class="veta-paletas__fila"
            [class.veta-paletas__fila--editando]="editando() === paleta.id"
          >
            <div class="veta-paletas__tira" aria-hidden="true">
              @for (color of paleta.colores; track color) {
                <span [style.background]="color" [title]="color"></span>
              }
            </div>
            <span class="veta-paletas__nombre">{{ paleta.nombre }}</span>
            @if (!legible(paleta)) {
              <np-status-chip status="attention" [label]="t('pocoContraste')" />
            }
            <span class="veta-paletas__botones">
              @if (store.orden() === 'manual') {
                <button
                  npButton
                  size="sm"
                  variant="ghost"
                  type="button"
                  [disabled]="primera"
                  [attr.aria-label]="t('subir', { nombre: paleta.nombre })"
                  (click)="store.mover(paleta.id, -1)"
                >
                  <np-icon name="caret-up" />
                </button>
                <button
                  npButton
                  size="sm"
                  variant="ghost"
                  type="button"
                  [disabled]="ultima"
                  [attr.aria-label]="t('bajar', { nombre: paleta.nombre })"
                  (click)="store.mover(paleta.id, 1)"
                >
                  <np-icon name="caret-down" />
                </button>
              }
              <button npButton size="sm" variant="ghost" type="button" (click)="editar(paleta)">
                <np-icon name="pencil-simple" />
                {{ t('editar') }}
              </button>
              @if (porBorrar() === paleta.id) {
                <button
                  npButton
                  size="sm"
                  variant="danger"
                  type="button"
                  (click)="borrar(paleta.id)"
                >
                  <np-icon name="trash" />
                  {{ t('confirmarBorrar') }}
                </button>
              } @else {
                <button
                  npButton
                  size="sm"
                  variant="ghost"
                  type="button"
                  (click)="porBorrar.set(paleta.id)"
                >
                  <np-icon name="trash" />
                  {{ t('borrar') }}
                </button>
              }
            </span>
          </li>
        }
      </ul>
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--np-space-4);
    }
    h1 {
      margin: 0;
      font-size: var(--np-text-xl);
    }
    .veta-paletas__intro {
      margin: 0;
      color: var(--np-surface-text-muted);
    }
    .veta-paletas__form {
      display: grid;
      gap: var(--np-space-3);
      padding: var(--np-space-4);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
    }
    .veta-paletas__muestras {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
    }
    .veta-paletas__muestra {
      display: grid;
      align-content: space-between;
      inline-size: 5.5rem;
      block-size: 4.5rem;
      padding: var(--np-space-1);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      font-size: var(--np-text-xs);
    }
    .veta-paletas__muestra > * {
      justify-self: start;
      padding-inline: var(--np-space-1);
      border-radius: var(--np-radius-sm);
      background: var(--np-surface-surface);
    }
    .veta-paletas__muestra > span:empty {
      visibility: hidden;
    }
    .veta-paletas__acciones,
    .veta-paletas__orden,
    .veta-paletas__botones {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
    }
    .veta-paletas__lista {
      display: grid;
      gap: var(--np-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .veta-paletas__fila {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-3);
      padding: var(--np-space-3);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
    }
    .veta-paletas__fila--editando {
      box-shadow: inset 4px 0 0 var(--np-cat-rosa);
    }
    .veta-paletas__tira {
      display: flex;
      border-radius: var(--np-radius-sm);
      overflow: hidden;
    }
    .veta-paletas__tira span {
      inline-size: 2rem;
      block-size: 2rem;
    }
    .veta-paletas__nombre {
      font-weight: var(--np-weight-medium);
    }
    .veta-paletas__botones {
      margin-inline-start: auto;
    }
    .veta-paletas__falta {
      margin: 0;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
  `,
})
export class PantallaPaletas {
  protected readonly store = inject(PaletasStore);
  private readonly i18n = inject(TranslocoService);
  protected readonly ordenes: readonly OrdenPaletas[] = ['tonalidad', 'manual'];

  protected readonly nombre = signal('');
  protected readonly texto = signal('');
  protected readonly editando = signal<string | null>(null);
  protected readonly porBorrar = signal<string | null>(null);

  protected readonly lectura = computed(() => leerColores(this.texto()));
  private readonly fallos = computed(() => validarPaleta(this.nombre(), this.lectura()));
  protected readonly lista = computed(() => this.fallos().length === 0);

  /**
   * Por qué el botón está apagado, en cuanto ha empezado a escribir. Antes el
   * botón se apagaba sin decir nada con dos colores o con siete, o sin nombre.
   * Lo de los colores que no se leen ya lo dice el campo.
   */
  protected readonly porQueNo = computed(() => {
    if (this.nombre().trim() === '' && this.texto().trim() === '') return null;
    return this.fallos().find((f) => f !== 'colores-invalidos') ?? null;
  });

  /** Lo que ha pasado al guardar: antes un fallo no se decía, y parecía que no hacía nada. */
  protected readonly aviso = signal<
    | { readonly tipo: 'ok'; readonly nombre: string }
    | { readonly tipo: 'fallo'; readonly fallo: 'sin-permiso' | 'red' | 'error' }
    | null
  >(null);

  /** Solo se dice lo de los colores cuando ya ha escrito alguno: no se riñe al entrar. */
  protected readonly errorColores = computed(() => {
    if (this.texto().trim() === '') return null;
    const { invalidos } = this.lectura();
    if (invalidos.length > 0)
      return this.i18n.translate('veta.paletas.noSonColores', { lista: invalidos.join(', ') });
    return null;
  });

  protected readonly sinContraste = computed(() => {
    const papeles = repartirPapeles(this.lectura().colores);
    return papeles !== null && !textoLegible(papeles);
  });

  constructor() {
    void this.store.cargar();
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected legible(paleta: PaletaDelEstudio): boolean {
    const papeles = repartirPapeles(paleta.colores);
    return papeles === null || textoLegible(papeles);
  }

  protected editar(paleta: PaletaDelEstudio): void {
    this.aviso.set(null);
    this.editando.set(paleta.id);
    this.nombre.set(paleta.nombre);
    this.texto.set(paleta.colores.join(' '));
    this.porBorrar.set(null);
  }

  protected limpiar(): void {
    this.editando.set(null);
    this.nombre.set('');
    this.texto.set('');
  }

  protected async guardar(): Promise<void> {
    if (!this.lista()) return;
    const id = this.editando();
    const actual = id ? this.store.paletas().find((p) => p.id === id) : undefined;
    const nombre = this.nombre().trim();
    this.aviso.set(null);
    const resultado = await this.store.guardar({
      ...(id ? { id } : {}),
      nombre,
      colores: this.lectura().colores,
      ...(actual ? { orden: actual.orden } : {}),
    });
    if (resultado.ok) {
      this.limpiar();
      this.aviso.set({ tipo: 'ok', nombre });
    } else {
      this.aviso.set({ tipo: 'fallo', fallo: resultado.fallo });
    }
  }

  protected async borrar(id: string): Promise<void> {
    const resultado = await this.store.borrar(id);
    this.aviso.set(resultado.ok ? null : { tipo: 'fallo', fallo: resultado.fallo });
    this.porBorrar.set(null);
    if (this.editando() === id) this.limpiar();
  }
}
