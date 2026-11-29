import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  type OnInit,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpField } from '@nupcialis/design-system/components/field/field';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpModal } from '@nupcialis/design-system/components/modal/modal';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import type { BodaGuardada, TipoLugar } from '../../../core/bodas/bodas-gateway';
import { proponerSlug, validarSlugVeta } from '../../../dominio/bodas';
import { environment } from '../../../../../../../src/environments/environment';
import { BodasStore } from './bodas.store';

/** El valor del select que significa «sin hacienda» o «sin iglesia (civil)». */
const NINGUNO = '';

/**
 * El popup de alta de una boda, con el mínimo del encargo (REQUISITOS de Veta
 * §4.1). El mismo popup edita esos datos después.
 *
 * Dos detalles para que sea rápido:
 *
 * - **El subdominio se propone solo** mientras Carmen escribe los nombres, y
 *   deja de seguirlos en cuanto ella lo toca: lo habrá hablado con los novios.
 * - **Una hacienda o iglesia que no está** se añade ahí mismo, sin salir del
 *   popup ni perder lo escrito (V-03).
 */
@Component({
  selector: 'veta-alta-boda',
  imports: [ReactiveFormsModule, TranslocoDirective, NpButton, NpField, NpInput, NpModal, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.bodas.alta'">
      <np-modal
        [open]="true"
        [heading]="boda() ? t('editar') : t('nueva')"
        (closed)="cerrado.emit()"
      >
        <form id="veta-alta" class="veta-alta" [formGroup]="form" (submit)="guardar($event)">
          <div class="veta-alta__dos">
            <np-field
              [label]="t('novio')"
              [required]="true"
              [error]="falta('novio') ? t('obligatorio') : null"
            >
              <input npInput formControlName="novio" autocomplete="off" />
            </np-field>
            <np-field
              [label]="t('novia')"
              [required]="true"
              [error]="falta('novia') ? t('obligatorio') : null"
            >
              <input npInput formControlName="novia" autocomplete="off" />
            </np-field>
          </div>
          <div class="veta-alta__dos">
            <np-field
              [label]="t('fecha')"
              [required]="true"
              [error]="falta('fecha') ? t('obligatorio') : null"
            >
              <input npInput type="date" formControlName="fecha" />
            </np-field>
            <np-field [label]="t('lanzamiento')" [hint]="t('lanzamientoPista')">
              <input npInput type="date" formControlName="lanzamiento" />
            </np-field>
          </div>

          @for (tipo of tipos; track tipo) {
            <np-field [label]="t(tipo)">
              <select npInput [formControlName]="tipo">
                <option value="">{{ t(tipo === 'iglesia' ? 'sinIglesia' : 'sinHacienda') }}</option>
                @for (
                  lugar of tipo === 'hacienda' ? store.haciendas() : store.iglesias();
                  track lugar.id
                ) {
                  <option [value]="lugar.id">{{ lugar.nombre }}</option>
                }
              </select>
            </np-field>
            @if (anadiendo() === tipo) {
              <div class="veta-alta__nuevo">
                <input
                  npInput
                  [attr.aria-label]="t('nombreNuevo.' + tipo)"
                  [placeholder]="t('nombreNuevo.' + tipo)"
                  [value]="nombreNuevo()"
                  (input)="nombreNuevo.set(valor($event))"
                  (keydown.enter)="$event.preventDefault(); anadirLugar(tipo)"
                />
                <button
                  npButton
                  size="sm"
                  type="button"
                  [disabled]="!nombreNuevo().trim()"
                  (click)="anadirLugar(tipo)"
                >
                  {{ t('anadir') }}
                </button>
                <button
                  npButton
                  size="sm"
                  variant="ghost"
                  type="button"
                  (click)="anadiendo.set(null)"
                >
                  {{ t('cancelar') }}
                </button>
              </div>
            } @else {
              <button
                npButton
                size="sm"
                variant="ghost"
                type="button"
                class="veta-alta__mas"
                (click)="empezarLugar(tipo)"
              >
                <np-icon name="plus" />
                {{ t('anadirLugar.' + tipo) }}
              </button>
            }
          }

          <np-field
            [label]="t('slug')"
            [required]="true"
            [hint]="t('slugPista', { direccion: direccion() })"
            [error]="errorSlug() ? t('slugError.' + errorSlug()) : null"
          >
            <input
              npInput
              formControlName="slug"
              autocomplete="off"
              spellcheck="false"
              (input)="slugTocado.set(true)"
            />
          </np-field>

          <label class="veta-alta__casilla">
            <input type="checkbox" formControlName="infoCompleta" />
            <span>
              {{ t('infoCompleta') }}
              <small>{{ t('infoCompletaPista') }}</small>
            </span>
          </label>
        </form>

        <div np-modal-actions>
          <button npButton variant="ghost" type="button" (click)="cerrado.emit()">
            {{ t('cancelar') }}
          </button>
          <button npButton variant="primary" type="submit" form="veta-alta" [loading]="guardando()">
            <np-icon name="check" />
            {{ boda() ? t('guardar') : t('crear') }}
          </button>
        </div>
      </np-modal>
    </ng-container>
  `,
  styles: `
    .veta-alta {
      display: grid;
      gap: var(--np-space-3);
    }
    .veta-alta__dos {
      display: grid;
      gap: var(--np-space-3);
      /* Sin esto, el campo sin pista se estira hasta la altura del que la tiene. */
      align-items: start;
    }
    @media (min-width: 30rem) {
      .veta-alta__dos {
        grid-template-columns: 1fr 1fr;
      }
    }
    .veta-alta__mas {
      justify-self: start;
      margin-block-start: calc(-1 * var(--np-space-2));
    }
    .veta-alta__nuevo {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
    }
    .veta-alta__nuevo input {
      flex: 1 1 12rem;
    }
    .veta-alta__casilla {
      display: flex;
      gap: var(--np-space-2);
      align-items: flex-start;
    }
    .veta-alta__casilla input {
      inline-size: 1.25rem;
      block-size: 1.25rem;
      margin: 0.15rem 0 0;
    }
    .veta-alta__casilla small {
      display: block;
      color: var(--np-surface-text-muted);
    }
  `,
})
export class AltaBoda implements OnInit {
  protected readonly store = inject(BodasStore);
  private readonly fb = inject(FormBuilder);

  readonly boda = input<BodaGuardada | null>(null);
  readonly cerrado = output<void>();
  readonly guardada = output<string>();

  protected readonly tipos: readonly TipoLugar[] = ['hacienda', 'iglesia'];

  protected readonly form = this.fb.nonNullable.group({
    novio: ['', Validators.required],
    novia: ['', Validators.required],
    fecha: ['', Validators.required],
    lanzamiento: [''],
    hacienda: [NINGUNO],
    iglesia: [NINGUNO],
    slug: [''],
    infoCompleta: [false],
  });

  private readonly valores = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly enviado = signal(false);
  protected readonly guardando = signal(false);
  protected readonly slugTocado = signal(false);
  protected readonly slugOcupado = signal(false);
  protected readonly anadiendo = signal<TipoLugar | null>(null);
  protected readonly nombreNuevo = signal('');

  protected readonly direccion = computed(
    () => `${this.valores().slug || '…'}.${environment.rootDomain}`,
  );

  protected readonly errorSlug = computed(() => {
    const slug = this.valores().slug ?? '';
    if (this.slugOcupado()) return 'ocupado';
    if (!this.enviado() && !this.slugTocado()) return null;
    const resultado = validarSlugVeta(slug);
    return resultado.ok ? null : resultado.motivo;
  });

  constructor() {
    // El subdominio sigue a los nombres hasta que Carmen lo toca.
    this.form.controls.novio.valueChanges.subscribe(() => this.proponer());
    this.form.controls.novia.valueChanges.subscribe(() => this.proponer());
    this.form.controls.slug.valueChanges.subscribe(() => this.slugOcupado.set(false));
  }

  ngOnInit(): void {
    const b = this.boda();
    if (b) {
      this.slugTocado.set(true);
      this.form.setValue({
        novio: b.novio,
        novia: b.novia,
        fecha: b.fecha,
        lanzamiento: b.lanzamiento ?? '',
        hacienda: b.haciendaId ?? NINGUNO,
        iglesia: b.iglesiaId ?? NINGUNO,
        slug: b.slug,
        infoCompleta: b.infoCompleta,
      });
    }
  }

  protected falta(campo: 'novio' | 'novia' | 'fecha'): boolean {
    this.valores();
    return this.enviado() && this.form.controls[campo].invalid;
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected empezarLugar(tipo: TipoLugar): void {
    this.nombreNuevo.set('');
    this.anadiendo.set(tipo);
  }

  protected async anadirLugar(tipo: TipoLugar): Promise<void> {
    const nombre = this.nombreNuevo().trim();
    if (!nombre) return;
    const resultado = await this.store.crearLugar(tipo, nombre);
    if (resultado.ok) {
      this.form.controls[tipo].setValue(resultado.valor);
      this.anadiendo.set(null);
    }
  }

  protected async guardar(evento: Event): Promise<void> {
    evento.preventDefault();
    this.enviado.set(true);
    const v = this.form.getRawValue();
    if (this.form.invalid || !validarSlugVeta(v.slug).ok) return;

    const datos = {
      novio: v.novio.trim(),
      novia: v.novia.trim(),
      fecha: v.fecha,
      lanzamiento: v.lanzamiento || null,
      haciendaId: v.hacienda || null,
      iglesiaId: v.iglesia || null,
      infoCompleta: v.infoCompleta,
      slug: v.slug,
    };

    this.guardando.set(true);
    const existente = this.boda();
    const resultado = existente
      ? await this.store.actualizar(existente.id, datos)
      : await this.store.crear(datos);
    this.guardando.set(false);

    if (resultado.ok) {
      this.guardada.emit(existente?.id ?? (resultado.valor as string));
    } else if (resultado.fallo === 'slug-ocupado') {
      this.slugOcupado.set(true);
    }
  }

  private proponer(): void {
    if (this.slugTocado()) return;
    const { novio, novia } = this.form.getRawValue();
    this.form.controls.slug.setValue(proponerSlug(novio, novia));
  }
}
