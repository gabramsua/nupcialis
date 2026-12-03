import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpEmptyState } from '@nupcialis/design-system/components/empty-state/empty-state';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpModal } from '@nupcialis/design-system/components/modal/modal';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { GaleriaStore } from '../../../core/galeria/galeria.store';
import {
  SIN_FILTRO_GALERIA,
  bodasDeCarpetas,
  buscarEnGaleria,
  filtroGaleriaPuesto,
  acuarelasDeLosLugares,
  lugaresConImagenes,
  type FiltroGaleria,
} from '../../../dominio/busqueda-galeria';
import { nombreDeCarpeta, type Imagen, type UsoDeImagen } from '../../../dominio/galeria';
import { fechaLarga } from '../bodas/lista-bodas';
import { BodasStore } from '../bodas/bodas.store';
import { UsosEnBodas } from '../compartidos/usos-en-bodas';
import { BuscadorGaleria } from './buscador-galeria';
import { Miniatura } from './miniatura';
import { Subidas } from './subidas';

/** Las imágenes sin carpeta (la suya se borró, o vienen de antes) van aquí. */
export const SIN_CARPETA = '';

/**
 * La galería de Carmen (REQUISITOS de Veta §6.5).
 *
 * Carpetas **de un solo nivel** («esto no es Drive»): una fila de pestañas, y
 * debajo las imágenes de la elegida. Se sube con el botón o arrastrando los
 * ficheros encima. Cada imagen se renombra, se mueve o se borra en su propia
 * tarjeta; borrar una que usa alguna boda avisa con los datos de cada una.
 */
@Component({
  selector: 'veta-galeria',
  imports: [
    TranslocoDirective,
    NpAlert,
    NpButton,
    NpEmptyState,
    NpInput,
    NpModal,
    NpIcon,
    Miniatura,
    Subidas,
    UsosEnBodas,
    BuscadorGaleria,
    NgTemplateOutlet,
  ],
  providers: [GaleriaStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.galeria'">
      <h1>{{ t('titulo') }}</h1>
      <p class="vg__intro">{{ t('intro') }}</p>

      @if (store.fallo(); as f) {
        <np-alert status="declined" [heading]="t('fallo.' + f)" />
      }

      @if (store.imagenes().length > 0) {
        <veta-buscador-galeria
          [(filtro)]="filtro"
          [haciendas]="haciendas()"
          [iglesias]="iglesias()"
        />
      }

      @if (buscando()) {
        @if (acuarelas().length > 0) {
          <!-- V-20: lo primero, la acuarela de cada sitio elegido. -->
          <section class="vg__lugares">
            @for (a of acuarelas(); track a.lugar.id) {
              <div class="vg__lugar">
                <h2>
                  <np-icon [name]="a.lugar.tipo === 'iglesia' ? 'church' : 'tent'" />
                  {{ t('buscar.acuarelaDe', { lugar: a.lugar.nombre }) }}
                </h2>
                @if (a.imagen; as img) {
                  <ul class="vg__rejilla">
                    <li class="vg__tarjeta">
                      <ng-container *ngTemplateOutlet="tarjeta; context: { $implicit: img }" />
                    </li>
                  </ul>
                } @else {
                  <p class="vg__sin-acuarela">
                    {{ t('buscar.sinAcuarela', { lugar: a.lugar.nombre }) }}
                  </p>
                }
              </div>
            }
          </section>
          @if (totalEncontradas() > 0) {
            <details class="vg__otras" [open]="!algunaAcuarela()">
              <summary>
                {{ t('buscar.otras', { n: totalEncontradas() }) }}
                <np-icon class="vg__caret" name="caret-down" />
              </summary>
              <ng-container *ngTemplateOutlet="resultados" />
            </details>
          }
        } @else {
          <ng-container *ngTemplateOutlet="resultados" />
        }
      } @else {
        <div class="vg__carpetas" role="tablist" [attr.aria-label]="t('carpetas')">
          @for (c of pestanas(); track c.id) {
            <button
              type="button"
              role="tab"
              class="vg__carpeta"
              [attr.aria-selected]="carpeta() === c.id"
              (click)="elegir(c.id)"
            >
              <np-icon name="folder-simple" [weight]="carpeta() === c.id ? 'fill' : 'regular'" />
              {{ c.nombre || t('sinCarpeta') }}
              <small>{{ store.enCarpeta(c.id).length }}</small>
            </button>
          }
          @if (creando()) {
            <form class="vg__nueva" (submit)="$event.preventDefault(); crearCarpeta()">
              <input
                npInput
                [value]="nombreNueva()"
                (input)="nombreNueva.set(valor($event))"
                [placeholder]="t('nombreCarpeta')"
                [attr.aria-label]="t('nombreCarpeta')"
              />
              <button npButton size="sm" type="submit" [disabled]="!nombreValido()">
                {{ t('crear') }}
              </button>
              <button npButton size="sm" variant="ghost" type="button" (click)="creando.set(false)">
                {{ t('cancelar') }}
              </button>
            </form>
          } @else {
            <button npButton size="sm" variant="ghost" type="button" (click)="creando.set(true)">
              <np-icon name="plus" />
              {{ t('nuevaCarpeta') }}
            </button>
          }
        </div>

        @if (carpetaActual(); as c) {
          <div class="vg__barra">
            @if (renombrandoCarpeta()) {
              <form class="vg__nueva" (submit)="$event.preventDefault(); renombrarCarpeta()">
                <input
                  npInput
                  [value]="nombreNueva()"
                  (input)="nombreNueva.set(valor($event))"
                  [attr.aria-label]="t('nombreCarpeta')"
                />
                <button npButton size="sm" type="submit" [disabled]="!nombreValido()">
                  {{ t('guardar') }}
                </button>
                <button
                  npButton
                  size="sm"
                  variant="ghost"
                  type="button"
                  (click)="renombrandoCarpeta.set(false)"
                >
                  {{ t('cancelar') }}
                </button>
              </form>
            } @else {
              <button npButton variant="primary" type="button" (click)="fichero.click()">
                <np-icon name="upload-simple" />
                {{ t('subir') }}
              </button>
              <button
                npButton
                variant="ghost"
                size="sm"
                type="button"
                (click)="empezarRenombrarCarpeta(c.nombre)"
              >
                <np-icon name="pencil-simple" />
                {{ t('renombrarCarpeta') }}
              </button>
              <button
                npButton
                variant="ghost"
                size="sm"
                type="button"
                [disabled]="imagenesActuales().length > 0"
                [attr.title]="imagenesActuales().length > 0 ? t('borrarCarpetaLlena') : null"
                (click)="borrarCarpeta(c.id)"
              >
                <np-icon name="trash" />
                {{ t('borrarCarpeta') }}
              </button>
            }
            <input
              #fichero
              type="file"
              accept="image/png,image/jpeg"
              multiple
              hidden
              (change)="subirDesde($event)"
            />
          </div>
          <p class="vg__pista">{{ t('pista') }}</p>
        }

        <veta-subidas />

        <div
          class="vg__zona"
          [class.vg__zona--encima]="encima()"
          (dragover)="$event.preventDefault(); encima.set(!!carpetaActual())"
          (dragleave)="encima.set(false)"
          (drop)="soltar($event)"
        >
          @if (store.cargada() && pestanas().length === 0) {
            <np-empty-state icon="images" [title]="t('vacia')" [description]="t('vaciaTexto')" />
          } @else if (store.cargada() && imagenesActuales().length === 0) {
            <np-empty-state
              icon="images"
              [title]="t('carpetaVacia')"
              [description]="t('arrastra')"
            />
          }
          <ul class="vg__rejilla">
            @for (img of imagenesActuales(); track img.id) {
              <li class="vg__tarjeta">
                <ng-container *ngTemplateOutlet="tarjeta; context: { $implicit: img }" />
              </li>
            }
          </ul>
        </div>
      }

      <ng-template #resultados>
        <p class="vg__cuantas" aria-live="polite">
          {{
            t(totalEncontradas() === 1 ? 'buscar.resultado.una' : 'buscar.resultado.varias', {
              n: totalEncontradas(),
            })
          }}
          {{
            t(encontradas().length === 1 ? 'buscar.resultado.enUna' : 'buscar.resultado.enVarias', {
              n: encontradas().length,
            })
          }}
        </p>
        @for (g of encontradas(); track g.carpeta.id) {
          <section class="vg__grupo">
            <header class="vg__grupo-cabecera">
              <div>
                <h2>
                  <np-icon name="folder-simple" />
                  {{ g.carpeta.nombre || t('sinCarpeta') }}
                </h2>
                @if (g.boda; as b) {
                  <p class="vg__grupo-datos">
                    @if (b.fecha) {
                      <span><np-icon name="calendar" /> {{ fecha(b.fecha) }}</span>
                    }
                    @if (b.haciendaNombre) {
                      <span><np-icon name="tent" /> {{ b.haciendaNombre }}</span>
                    }
                    @if (b.iglesiaNombre) {
                      <span><np-icon name="church" /> {{ b.iglesiaNombre }}</span>
                    }
                  </p>
                }
              </div>
              <button
                npButton
                size="sm"
                variant="ghost"
                type="button"
                (click)="abrirCarpeta(g.carpeta.id)"
              >
                {{ t('buscar.abrirCarpeta') }}
                <np-icon name="arrow-right" />
              </button>
            </header>
            <ul class="vg__rejilla">
              @for (img of g.imagenes; track img.id) {
                <li class="vg__tarjeta">
                  <ng-container *ngTemplateOutlet="tarjeta; context: { $implicit: img }" />
                </li>
              }
            </ul>
          </section>
        } @empty {
          <np-empty-state
            icon="magnifying-glass"
            [title]="t('buscar.nada')"
            [description]="t('buscar.nadaTexto')"
          />
        }
      </ng-template>

      <ng-template #tarjeta let-img>
        <veta-miniatura [imagen]="img" />
        @if (renombrando() === img.id) {
          <form class="vg__nueva" (submit)="$event.preventDefault(); renombrar(img)">
            <input
              npInput
              [value]="nombreNueva()"
              (input)="nombreNueva.set(valor($event))"
              [attr.aria-label]="t('nombreImagen')"
            />
            <button npButton size="sm" type="submit" [disabled]="nombreNueva().trim() === ''">
              {{ t('guardar') }}
            </button>
          </form>
        } @else {
          <p class="vg__nombre" [title]="img.nombre">{{ img.nombre }}</p>
          @if (img.ancho && img.alto) {
            <p class="vg__datos">{{ img.ancho }} × {{ img.alto }} · {{ megas(img.bytes) }} MB</p>
          }
        }
        @for (l of lugaresDe(img.id); track l.id) {
          <p class="vg__asociada">
            <np-icon [name]="l.tipo === 'iglesia' ? 'church' : 'tent'" />
            {{ t('buscar.asociada', { lugar: l.nombre }) }}
          </p>
        }
        <div class="vg__acciones">
          <button
            type="button"
            (click)="renombrando.set(img.id); nombreNueva.set(img.nombre)"
            [attr.aria-label]="t('renombrar', { nombre: img.nombre })"
          >
            <np-icon name="pencil-simple" />
          </button>
          @if (store.carpetas().length > 1) {
            <label class="vg__mover">
              <np-icon name="folder-simple" />
              <select
                [attr.aria-label]="t('mover', { nombre: img.nombre })"
                (change)="mover(img, valor($event))"
              >
                <option value="" disabled selected>{{ t('moverA') }}</option>
                @for (c of store.carpetas(); track c.id) {
                  @if (c.id !== img.carpetaId) {
                    <option [value]="c.id">{{ c.nombre }}</option>
                  }
                }
              </select>
            </label>
          }
          <button
            type="button"
            (click)="pedirBorrar(img)"
            [attr.aria-label]="t('borrar', { nombre: img.nombre })"
          >
            <np-icon name="trash" />
          </button>
        </div>
      </ng-template>

      @if (borrando(); as img) {
        <np-modal
          [open]="true"
          [heading]="t('borrarTitulo', { nombre: img.nombre })"
          (closed)="borrando.set(null)"
        >
          <veta-usos-en-bodas [usos]="usos()" />
          @if (usos()?.length) {
            <p>{{ t('borrarUsada') }}</p>
          }
          <div np-modal-actions>
            <button npButton variant="ghost" type="button" (click)="borrando.set(null)">
              {{ t('cancelar') }}
            </button>
            <button
              npButton
              variant="danger"
              type="button"
              [disabled]="usos() === null"
              (click)="borrar(img)"
            >
              <np-icon name="trash" />
              {{ t('borrarSi') }}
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
    h1 {
      margin: 0;
    }
    .vg__intro,
    .vg__pista {
      margin: 0;
      color: var(--np-surface-text-muted);
    }
    .vg__pista {
      font-size: var(--np-text-sm);
    }
    .vg__carpetas,
    .vg__barra,
    .vg__nueva {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2);
    }
    .vg__carpeta {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-2);
      min-block-size: var(--np-tap-target);
      padding-inline: var(--np-space-3);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-full);
      background: var(--np-surface-surface);
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .vg__carpeta[aria-selected='true'] {
      border-color: var(--np-surface-text);
      font-weight: var(--np-weight-medium);
    }
    .vg__carpeta small {
      color: var(--np-surface-text-muted);
    }
    .vg__lugares {
      display: grid;
      gap: var(--np-space-4);
    }
    .vg__lugar h2 {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      margin: 0 0 var(--np-space-3);
      font-size: var(--np-text-lg);
    }
    .vg__sin-acuarela {
      margin: 0;
      padding: var(--np-space-3) var(--np-space-4);
      border: 1px dashed var(--np-surface-border);
      border-radius: var(--np-radius-md);
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .vg__otras {
      display: grid;
      gap: var(--np-space-4);
      padding-block-start: var(--np-space-4);
      border-block-start: 1px solid var(--np-surface-border);
    }
    .vg__otras > summary {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-2);
      font-weight: var(--np-weight-medium);
      cursor: pointer;
      list-style: none;
    }
    .vg__otras > summary::-webkit-details-marker {
      display: none;
    }
    .vg__otras[open] .vg__caret {
      transform: rotate(180deg);
    }
    .vg__asociada {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
      margin: 0;
      padding: 0.1rem var(--np-space-2);
      border-radius: var(--np-radius-full);
      background: var(--np-info-bg);
      color: var(--np-info-fg);
      font-size: var(--np-text-xs);
    }
    .vg__cuantas {
      margin: 0;
      font-weight: var(--np-weight-medium);
    }
    .vg__grupo {
      display: grid;
      gap: var(--np-space-3);
      padding-block-start: var(--np-space-4);
      border-block-start: 1px solid var(--np-surface-border);
    }
    .vg__grupo-cabecera {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--np-space-2);
    }
    .vg__grupo-cabecera h2 {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      margin: 0;
      font-size: var(--np-text-lg);
    }
    .vg__grupo-datos {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-1) var(--np-space-3);
      margin: var(--np-space-1) 0 0;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .vg__grupo-datos span {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
    }
    .vg__zona {
      min-block-size: 12rem;
      padding: var(--np-space-2);
      border: 2px dashed transparent;
      border-radius: var(--np-radius-lg);
    }
    .vg__zona--encima {
      border-color: var(--np-surface-text-muted);
      background: var(--np-surface-surface);
    }
    .vg__rejilla {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
      gap: var(--np-space-4);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .vg__tarjeta {
      display: grid;
      gap: var(--np-space-1);
      padding: var(--np-space-2);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-lg);
      background: var(--np-surface-surface);
    }
    .vg__nombre {
      margin: 0;
      overflow: hidden;
      font-weight: var(--np-weight-medium);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .vg__datos {
      margin: 0;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-xs, 0.75rem);
    }
    .vg__acciones {
      display: flex;
      justify-content: flex-end;
      gap: var(--np-space-1);
    }
    .vg__acciones button,
    .vg__mover {
      position: relative;
      display: grid;
      place-items: center;
      inline-size: var(--np-tap-target);
      block-size: var(--np-tap-target);
      border: 0;
      border-radius: var(--np-radius-md);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }
    .vg__acciones button:hover,
    .vg__mover:hover {
      background: var(--np-surface-canvas);
    }
    /* El <select> nativo, invisible encima del icono: en el móvil sale su
       selector de siempre. */
    .vg__mover select {
      position: absolute;
      inset: 0;
      opacity: 0;
      cursor: pointer;
    }
  `,
})
export class PantallaGaleria {
  protected readonly store = inject(GaleriaStore);
  /** Opcional: sin ella (las pruebas) se busca solo por texto. */
  private readonly bodas = inject(BodasStore, { optional: true });

  protected readonly filtro = signal<FiltroGaleria>(SIN_FILTRO_GALERIA);
  protected readonly buscando = computed(() => filtroGaleriaPuesto(this.filtro()));
  private readonly bodasPorCarpeta = computed(() => bodasDeCarpetas(this.bodas?.bodas() ?? []));
  private readonly catalogo = computed(() => this.bodas?.lugares() ?? []);
  protected readonly haciendas = computed(() =>
    lugaresConImagenes(
      this.store.carpetas(),
      this.store.imagenes(),
      this.bodasPorCarpeta(),
      'hacienda',
      this.catalogo(),
    ),
  );
  protected readonly iglesias = computed(() =>
    lugaresConImagenes(
      this.store.carpetas(),
      this.store.imagenes(),
      this.bodasPorCarpeta(),
      'iglesia',
      this.catalogo(),
    ),
  );
  protected readonly acuarelas = computed(() =>
    acuarelasDeLosLugares(this.filtro(), this.catalogo(), this.store.imagenes()),
  );
  protected readonly algunaAcuarela = computed(() => this.acuarelas().some((a) => a.imagen));
  protected readonly encontradas = computed(() =>
    this.buscando()
      ? buscarEnGaleria(
          this.store.carpetas(),
          this.store.imagenes(),
          this.bodasPorCarpeta(),
          this.filtro(),
        )
      : [],
  );
  protected readonly totalEncontradas = computed(() =>
    this.encontradas().reduce((n, g) => n + g.imagenes.length, 0),
  );

  protected readonly elegida = signal<string | null>(null);
  protected readonly creando = signal(false);
  protected readonly renombrandoCarpeta = signal(false);
  protected readonly renombrando = signal<string | null>(null);
  protected readonly nombreNueva = signal('');
  protected readonly encima = signal(false);
  protected readonly borrando = signal<Imagen | null>(null);
  protected readonly usos = signal<readonly UsoDeImagen[] | null>(null);

  /** Las carpetas, y «Sin carpeta» solo si hay alguna imagen huérfana. */
  protected readonly pestanas = computed(() => {
    const ids = new Set(this.store.carpetas().map((c) => c.id));
    const huerfanas = this.store.imagenes().some((i) => !ids.has(i.carpetaId));
    return huerfanas
      ? [...this.store.carpetas(), { id: SIN_CARPETA, nombre: '', orden: Infinity }]
      : this.store.carpetas();
  });

  /** La elegida, o la primera si aún no se ha elegido ninguna. */
  protected readonly carpeta = computed(() => {
    const e = this.elegida();
    const pestanas = this.pestanas();
    return pestanas.some((c) => c.id === e) ? e : (pestanas[0]?.id ?? null);
  });

  protected readonly carpetaActual = computed(
    () => this.store.carpetas().find((c) => c.id === this.carpeta()) ?? null,
  );

  protected readonly imagenesActuales = computed(() => {
    const c = this.carpeta();
    if (c === null) return [];
    if (c === SIN_CARPETA) {
      const ids = new Set(this.store.carpetas().map((x) => x.id));
      return this.store.imagenes().filter((i) => !ids.has(i.carpetaId));
    }
    return this.store.enCarpeta(c);
  });

  protected readonly nombreValido = computed(() => nombreDeCarpeta(this.nombreNueva()) !== null);

  /** Los sitios que tienen esta imagen como su acuarela. */
  protected lugaresDe(imagenId: string) {
    return this.catalogo().filter((l) => l.imagenId === imagenId);
  }

  /** De los resultados a la carpeta, sin filtro: ahí se sube, se mueve y se borra igual. */
  protected abrirCarpeta(id: string): void {
    this.filtro.set(SIN_FILTRO_GALERIA);
    this.elegir(id);
  }

  protected elegir(id: string): void {
    this.elegida.set(id);
    this.renombrandoCarpeta.set(false);
  }

  protected async crearCarpeta(): Promise<void> {
    const nombre = nombreDeCarpeta(this.nombreNueva());
    if (!nombre) return;
    const r = await this.store.puerta.crearCarpeta(nombre);
    if (r.ok) {
      this.elegida.set(r.valor);
      this.creando.set(false);
      this.nombreNueva.set('');
    }
  }

  protected empezarRenombrarCarpeta(nombre: string): void {
    this.nombreNueva.set(nombre);
    this.renombrandoCarpeta.set(true);
  }

  protected async renombrarCarpeta(): Promise<void> {
    const nombre = nombreDeCarpeta(this.nombreNueva());
    const c = this.carpetaActual();
    if (!nombre || !c) return;
    await this.store.puerta.renombrarCarpeta(c.id, nombre);
    this.renombrandoCarpeta.set(false);
  }

  protected async borrarCarpeta(id: string): Promise<void> {
    if (this.imagenesActuales().length > 0) return;
    await this.store.puerta.borrarCarpeta(id);
    this.elegida.set(null);
  }

  protected subirDesde(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const c = this.carpetaActual();
    if (c && input.files) void this.store.subir([...input.files], c.id);
    input.value = '';
  }

  protected soltar(evento: DragEvent): void {
    evento.preventDefault();
    this.encima.set(false);
    const c = this.carpetaActual();
    const ficheros = evento.dataTransfer?.files;
    if (c && ficheros?.length) void this.store.subir([...ficheros], c.id);
  }

  protected async renombrar(img: Imagen): Promise<void> {
    const nombre = this.nombreNueva().trim();
    if (!nombre) return;
    await this.store.puerta.renombrar(img.id, nombre.slice(0, 120));
    this.renombrando.set(null);
  }

  protected async mover(img: Imagen, carpetaId: string): Promise<void> {
    if (carpetaId) await this.store.puerta.mover(img.id, carpetaId);
  }

  protected async pedirBorrar(img: Imagen): Promise<void> {
    this.borrando.set(img);
    this.usos.set(null);
    const r = await this.store.puerta.usos(img.id);
    // Si no se pueden mirar los usos, se trata como «usada por bodas que no
    // sabemos»: no se ofrece borrar a ciegas.
    if (this.borrando()?.id === img.id) this.usos.set(r.ok ? r.valor : null);
  }

  protected async borrar(img: Imagen): Promise<void> {
    await this.store.puerta.borrar(img.id);
    this.borrando.set(null);
  }

  protected fecha(iso: string): string {
    return fechaLarga(iso);
  }

  protected megas(bytes: number): string {
    return (bytes / 1024 / 1024).toLocaleString('es-ES', { maximumFractionDigits: 1 });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }
}
