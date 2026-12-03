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

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpField } from '@nupcialis/design-system/components/field/field';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpModal } from '@nupcialis/design-system/components/modal/modal';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import type { BodaGuardada, Lugar, TipoLugar } from '../../../core/bodas/bodas-gateway';
import { hoyEn } from '../../../dominio/avisos';
import { proponerSlug, validarSlugVeta } from '../../../dominio/bodas';
import { lanzamientoPorDefecto } from '../../../dominio/lanzamiento';
import { ZONA_DEL_ESTUDIO } from '../avisos/avisos.store';
import { Autocompletar } from '../compartidos/autocompletar';
import { UsosEnBodas } from '../compartidos/usos-en-bodas';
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
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    UsosEnBodas,
    NpButton,
    NpField,
    NpInput,
    NpModal,
    NpIcon,
    NpAlert,
    Autocompletar,
  ],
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
              <input
                npInput
                type="date"
                formControlName="lanzamiento"
                (input)="marcarLanzamientoTocado()"
              />
            </np-field>
          </div>

          @for (tipo of tipos; track tipo) {
            <div class="veta-alta__lugar">
              <label [for]="'veta-alta-' + tipo">{{ t(tipo) }}</label>
              <div class="veta-alta__eleccion">
                <veta-autocompletar
                  [idCampo]="'veta-alta-' + tipo"
                  [opciones]="tipo === 'hacienda' ? store.haciendas() : store.iglesias()"
                  [valor]="valores()[tipo] || null"
                  [placeholder]="t(tipo === 'iglesia' ? 'sinIglesia' : 'sinHacienda')"
                  [permitirCrear]="true"
                  (cambio)="form.controls[tipo].setValue($event ?? '')"
                  (crear)="anadirLugar(tipo, $event)"
                />
                <!-- Borrar del catálogo la elegida, con confirmación y sus usos. -->
                @if (store.lugar(valores()[tipo]); as l) {
                  <button
                    npButton
                    variant="ghost"
                    type="button"
                    [attr.aria-label]="t('borrarLugar.boton', { nombre: l.nombre })"
                    [attr.title]="t('borrarLugar.boton', { nombre: l.nombre })"
                    (click)="borrandoLugar.set(l)"
                  >
                    <np-icon name="trash" />
                  </button>
                }
              </div>
              <small>{{ t('lugarPista.' + tipo) }}</small>
            </div>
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

      <!-- Cambiar la dirección de una boda ya creada: los enlaces viejos dejan de ir. -->
      @if (cambioDeDireccion(); as c) {
        <np-modal
          [open]="true"
          [heading]="t('cambioSlug.titulo')"
          (closed)="cambioDeDireccion.set(null)"
        >
          <p class="veta-alta__direcciones">
            <span
              ><del>{{ c.antes }}</del></span
            >
            <np-icon name="arrow-right" />
            <strong>{{ c.despues }}</strong>
          </p>
          @if (c.enUso) {
            <np-alert status="declined" [heading]="t('cambioSlug.enUso')" />
          }
          <p>{{ t('cambioSlug.intro') }}</p>
          <ul class="veta-alta__riesgos">
            <li>{{ t('cambioSlug.vieja') }}</li>
            <li>{{ t('cambioSlug.impresas') }}</li>
            <li>{{ t('cambioSlug.privado') }}</li>
            <li>{{ t('cambioSlug.qr') }}</li>
          </ul>
          <p>{{ t('cambioSlug.nadaSePierde') }}</p>
          <div np-modal-actions>
            <button npButton variant="ghost" type="button" (click)="cambioDeDireccion.set(null)">
              {{ t('cambioSlug.no') }}
            </button>
            <button
              npButton
              variant="primary"
              type="button"
              [loading]="guardando()"
              (click)="confirmarCambioDeDireccion()"
            >
              {{ t('cambioSlug.si') }}
            </button>
          </div>
        </np-modal>
      }

      @if (borrandoLugar(); as l) {
        <np-modal
          [open]="true"
          [heading]="t('borrarLugar.titulo', { nombre: l.nombre })"
          (closed)="borrandoLugar.set(null)"
        >
          <p>{{ t('borrarLugar.texto') }}</p>
          <veta-usos-en-bodas [usos]="store.usosDeLugar(l.id)" />
          @if (falloBorrar()) {
            <p role="alert">{{ t('borrarLugar.fallo') }}</p>
          }
          <div np-modal-actions>
            <button npButton variant="ghost" type="button" (click)="borrandoLugar.set(null)">
              {{ t('cancelar') }}
            </button>
            <button
              npButton
              variant="danger"
              type="button"
              [loading]="borrandoYa()"
              (click)="borrarLugar(l.id)"
            >
              <np-icon name="trash" />
              {{ t('borrarLugar.si') }}
            </button>
          </div>
        </np-modal>
      }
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
    .veta-alta__lugar {
      display: grid;
      gap: var(--np-space-1);
    }
    .veta-alta__eleccion {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: var(--np-space-1);
      align-items: center;
    }
    .veta-alta__lugar label {
      font-size: var(--np-text-sm);
      font-weight: var(--np-weight-medium);
    }
    .veta-alta__lugar small {
      color: var(--np-surface-text-muted);
    }
    .veta-alta__casilla {
      display: flex;
      gap: var(--np-space-2);
      align-items: flex-start;
    }
    .veta-alta__direcciones {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2);
      font-family: var(--np-font-mono, monospace);
      font-size: var(--np-text-sm);
      overflow-wrap: anywhere;
    }
    .veta-alta__direcciones del {
      color: var(--np-surface-text-muted);
    }
    .veta-alta__riesgos {
      display: grid;
      gap: var(--np-space-2);
      margin: 0;
      padding-inline-start: var(--np-space-5);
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

  /** La iglesia o hacienda que se va a borrar del catálogo, mientras se confirma. */
  protected readonly borrandoLugar = signal<Lugar | null>(null);
  protected readonly borrandoYa = signal(false);
  protected readonly falloBorrar = signal(false);

  protected async borrarLugar(id: string): Promise<void> {
    if (this.borrandoYa()) return;
    this.borrandoYa.set(true);
    this.falloBorrar.set(false);
    try {
      const r = await this.store.borrarLugar(id);
      if (!r.ok) {
        this.falloBorrar.set(true);
        return;
      }
      // Si estaba elegida en este formulario, deja de estarlo.
      for (const tipo of this.tipos) {
        if (this.form.controls[tipo].value === id) this.form.controls[tipo].setValue(NINGUNO);
      }
      this.borrandoLugar.set(null);
    } finally {
      this.borrandoYa.set(false);
    }
  }

  /** Primero la iglesia: es adonde se va primero (Gabriel, 2026-12-01). */
  protected readonly tipos: readonly TipoLugar[] = ['iglesia', 'hacienda'];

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

  protected readonly valores = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly enviado = signal(false);
  protected readonly guardando = signal(false);
  protected readonly slugTocado = signal(false);
  protected readonly slugOcupado = signal(false);
  /** Carmen ha tocado el lanzamiento: deja de seguir a la fecha de la boda. */
  private lanzamientoTocado = false;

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
    // El lanzamiento se propone solo a partir de la fecha de la boda (cuatro
    // meses antes, o lo que quede) mientras Carmen no lo toque.
    this.form.controls.fecha.valueChanges.subscribe((fecha) => {
      if (this.lanzamientoTocado) return;
      this.form.controls.lanzamiento.setValue(
        lanzamientoPorDefecto(fecha, hoyEn(ZONA_DEL_ESTUDIO)) ?? '',
        { emitEvent: false },
      );
    });
  }

  ngOnInit(): void {
    const b = this.boda();
    if (b) {
      this.slugTocado.set(true);
      this.lanzamientoTocado = b.lanzamiento !== null;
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

  /** Una hacienda o iglesia que no estaba: se crea y queda elegida, sin salir del popup. */
  protected async anadirLugar(tipo: TipoLugar, nombre: string): Promise<void> {
    const resultado = await this.store.crearLugar(tipo, nombre);
    if (resultado.ok) this.form.controls[tipo].setValue(resultado.valor);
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

    const existente = this.boda();
    // Una boda ya creada que cambia de dirección: primero se confirma.
    if (existente && datos.slug !== existente.slug && !this.direccionConfirmada) {
      this.cambioDeDireccion.set({
        antes: `${existente.slug}.${environment.rootDomain}`,
        despues: `${datos.slug}.${environment.rootDomain}`,
        enUso: existente.status !== 'draft' || existente.respuestasActivadas,
      });
      return;
    }
    this.direccionConfirmada = false;

    this.guardando.set(true);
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

  /** El cambio de dirección que se está confirmando, si hay uno. */
  protected readonly cambioDeDireccion = signal<{
    antes: string;
    despues: string;
    /** Publicada, archivada o con las confirmaciones activadas: ya hay enlaces repartidos. */
    enUso: boolean;
  } | null>(null);
  private direccionConfirmada = false;

  protected async confirmarCambioDeDireccion(): Promise<void> {
    this.direccionConfirmada = true;
    this.cambioDeDireccion.set(null);
    await this.guardar(new Event('submit'));
  }

  protected marcarLanzamientoTocado(): void {
    this.lanzamientoTocado = true;
  }

  private proponer(): void {
    if (this.slugTocado()) return;
    const { novio, novia } = this.form.getRawValue();
    this.form.controls.slug.setValue(proponerSlug(novio, novia));
  }
}
