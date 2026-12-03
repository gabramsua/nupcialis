import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpModal } from '@nupcialis/design-system/components/modal/modal';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { GaleriaStore } from '../../../core/galeria/galeria.store';
import {
  SIN_FILTRO_GALERIA,
  acuarelasDeLosLugares,
  bodasDeCarpetas,
  buscarEnGaleria,
  filtroGaleriaPuesto,
  lugaresConImagenes,
  type FiltroGaleria,
} from '../../../dominio/busqueda-galeria';
import { lista } from '../../../dominio/galeria';
import { BodasStore } from '../bodas/bodas.store';
import { BuscadorGaleria } from './buscador-galeria';
import { Miniatura } from './miniatura';
import { Subidas } from './subidas';

/**
 * Un hueco para una imagen de la boda: la portada, el programa, cada hueco de
 * «Cómo llegar» (REQUISITOS de Veta §5.5).
 *
 * Se elige de la galería, o se sube en el momento; lo que se sube desde una
 * boda va a la carpeta de esa boda, para encontrarlo después. Solo se pueden
 * elegir imágenes ya procesadas: lo que se elige es lo que se publica.
 */
@Component({
  selector: 'veta-campo-imagen',
  imports: [
    TranslocoDirective,
    NpButton,
    NpModal,
    NpIcon,
    Miniatura,
    Subidas,
    BuscadorGaleria,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.galeria'">
      <div class="vc">
        <span class="vc__etiqueta">{{ etiqueta() }}</span>
        @if (actual(); as img) {
          <veta-miniatura [imagen]="img" />
          <span class="vc__nombre">{{ img.nombre }}</span>
        } @else {
          <button type="button" class="vc__vacio" (click)="abrir()">
            <np-icon name="images" />
            {{ imagenId() ? t('noEsta') : t('sinImagen') }}
          </button>
        }
        <div class="vc__acciones">
          <button npButton size="sm" type="button" (click)="abrir()">
            {{ actual() ? t('cambiar') : t('elegir') }}
          </button>
          @if (imagenId() && !obligatoria()) {
            <button npButton size="sm" variant="ghost" type="button" (click)="cambio.emit(null)">
              {{ t('quitar') }}
            </button>
          }
        </div>
      </div>

      @if (abierto()) {
        <np-modal
          [open]="true"
          [heading]="t('elegirTitulo', { que: etiqueta() })"
          (closed)="abierto.set(false)"
        >
          <veta-buscador-galeria
            [(filtro)]="filtro"
            [haciendas]="haciendas()"
            [iglesias]="iglesias()"
          />
          @if (!buscando() && atajos().length > 0) {
            <!-- V-20: la acuarela guardada de la iglesia y la hacienda de esta boda, de un toque. -->
            <div class="vc__atajos">
              @for (a of atajos(); track a.lugarId) {
                <button
                  type="button"
                  [disabled]="!preparada(a.imagenId)"
                  (click)="elegir(a.imagenId)"
                >
                  <np-icon [name]="a.icono" />
                  {{ t('buscar.usarAcuarela', { lugar: a.nombre }) }}
                </button>
              }
            </div>
          }
          <veta-subidas />
          @if (buscando()) {
            @for (a of acuarelas(); track a.lugar.id) {
              @if (a.imagen; as img) {
                <section class="vc__grupo">
                  <h3>{{ t('buscar.acuarelaDe', { lugar: a.lugar.nombre }) }}</h3>
                  <ul class="vc__rejilla">
                    <li>
                      <ng-container *ngTemplateOutlet="opcion; context: { $implicit: img }" />
                    </li>
                  </ul>
                </section>
              }
            }
            @for (g of encontradas(); track g.carpeta.id) {
              <section class="vc__grupo">
                <h3>
                  {{ g.carpeta.nombre || t('sinCarpeta') }}
                  @if (g.boda; as b) {
                    <small>
                      {{ [b.haciendaNombre, b.iglesiaNombre].filter(conTexto).join(' · ') }}
                    </small>
                  }
                </h3>
                <ul class="vc__rejilla">
                  @for (img of g.imagenes; track img.id) {
                    <li>
                      <ng-container *ngTemplateOutlet="opcion; context: { $implicit: img }" />
                    </li>
                  }
                </ul>
              </section>
            } @empty {
              <p class="vc__nada">{{ t('buscar.nada') }}</p>
            }
          } @else {
            <div class="vc__carpetas" role="tablist">
              @for (c of carpetas(); track c.id) {
                <button
                  type="button"
                  role="tab"
                  [attr.aria-selected]="carpeta() === c.id"
                  (click)="elegida.set(c.id)"
                >
                  {{ c.nombre }}
                </button>
              }
            </div>
            <ul class="vc__rejilla">
              @for (img of enCarpeta(); track img.id) {
                <li><ng-container *ngTemplateOutlet="opcion; context: { $implicit: img }" /></li>
              } @empty {
                <li class="vc__nada">{{ t('carpetaVacia') }}</li>
              }
            </ul>
          }
          <ng-template #opcion let-img>
            <button
              type="button"
              class="vc__opcion"
              [disabled]="!preparada(img.id)"
              [attr.aria-pressed]="img.id === imagenId()"
              (click)="elegir(img.id)"
            >
              <veta-miniatura [imagen]="img" />
              <span>{{ img.nombre }}</span>
            </button>
          </ng-template>
          <div np-modal-actions>
            <input
              #fichero
              type="file"
              accept="image/png,image/jpeg"
              hidden
              (change)="subir($event)"
            />
            <button npButton variant="ghost" type="button" (click)="fichero.click()">
              <np-icon name="upload-simple" />
              {{ t('subirAqui') }}
            </button>
          </div>
        </np-modal>
      }
    </ng-container>
  `,
  styles: `
    .vc {
      display: grid;
      grid-template-columns: 9rem 1fr;
      grid-template-areas: 'et et' 'img nombre' 'img acciones';
      align-items: center;
      column-gap: var(--np-space-3);
      row-gap: var(--np-space-1);
    }
    .vc__etiqueta {
      grid-area: et;
      font-weight: var(--np-weight-medium);
    }
    /* Solo la del hueco: las del selector van en su propia rejilla. */
    .vc > veta-miniatura,
    .vc__vacio {
      grid-area: img;
    }
    .vc__nombre {
      grid-area: nombre;
      align-self: end;
      overflow: hidden;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .vc__acciones {
      grid-area: acciones;
      align-self: start;
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
    }
    .vc__vacio {
      display: grid;
      place-items: center;
      gap: var(--np-space-1);
      aspect-ratio: 4 / 3;
      border: 2px dashed var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: transparent;
      color: var(--np-surface-text-muted);
      font: inherit;
      font-size: var(--np-text-sm);
      cursor: pointer;
    }
    veta-buscador-galeria {
      display: block;
      margin-block-end: var(--np-space-3);
    }
    .vc__atajos {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
      margin-block-end: var(--np-space-3);
    }
    .vc__atajos button {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-2);
      min-block-size: var(--np-tap-target);
      padding-inline: var(--np-space-3);
      border: 1px dashed var(--np-surface-text-muted);
      border-radius: var(--np-radius-full);
      background: var(--np-surface-surface-alt);
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .vc__grupo h3 {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--np-space-2);
      margin: var(--np-space-4) 0 0;
      font-size: var(--np-text-base);
    }
    .vc__grupo h3 small {
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
      font-weight: var(--np-weight-normal);
    }
    .vc__carpetas {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
      margin-block-end: var(--np-space-3);
    }
    .vc__carpetas button {
      min-block-size: var(--np-tap-target);
      padding-inline: var(--np-space-3);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-full);
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .vc__carpetas button[aria-selected='true'] {
      border-color: var(--np-surface-text);
      font-weight: var(--np-weight-medium);
    }
    .vc__rejilla {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
      gap: var(--np-space-3);
      margin: var(--np-space-3) 0 0;
      padding: 0;
      list-style: none;
    }
    .vc__opcion {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--np-space-1);
      inline-size: 100%;
      padding: var(--np-space-1);
      border: 2px solid transparent;
      border-radius: var(--np-radius-md);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--np-text-sm);
      text-align: start;
      cursor: pointer;
    }
    .vc__opcion[aria-pressed='true'] {
      border-color: var(--np-surface-text);
    }
    .vc__opcion:disabled {
      cursor: default;
      opacity: 0.7;
    }
    .vc__opcion veta-miniatura {
      inline-size: 100%;
    }
    .vc__opcion span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .vc__nada {
      grid-column: 1 / -1;
      color: var(--np-surface-text-muted);
    }
  `,
})
export class CampoImagen {
  private readonly store = inject(GaleriaStore);
  private readonly bodas = inject(BodasStore, { optional: true });

  readonly etiqueta = input.required<string>();
  readonly imagenId = input<string | null>(null);
  /** Para la carpeta de la boda: se crea la primera vez que se sube desde aquí. */
  readonly weddingId = input.required<string>();
  readonly nombreBoda = input.required<string>();
  /** Sin «Quitar»: hay huecos que, una vez puestos, solo se cambian. */
  readonly obligatoria = input(false);

  readonly cambio = output<string | null>();

  protected readonly filtro = signal<FiltroGaleria>(SIN_FILTRO_GALERIA);
  protected readonly buscando = computed(() => filtroGaleriaPuesto(this.filtro()));
  private readonly bodasPorCarpeta = computed(() => bodasDeCarpetas(this.bodas?.bodas() ?? []));
  private readonly catalogo = computed(() => this.bodas?.lugares() ?? []);
  protected readonly acuarelas = computed(() =>
    acuarelasDeLosLugares(this.filtro(), this.catalogo(), this.store.imagenes()),
  );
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

  /**
   * «Usar la acuarela de San Andrés»: la acuarela guardada de la iglesia y de
   * la hacienda de esta boda (V-20, opción C), si la tienen y sigue en la galería.
   */
  protected readonly atajos = computed(() => {
    const boda = this.bodasPorCarpeta().get(this.carpetaBoda());
    if (!boda) return [];
    return [boda.iglesiaId, boda.haciendaId].flatMap((id) => {
      const lugar = this.catalogo().find((l) => l.id === id);
      const imagen = lugar?.imagenId ? this.store.imagen(lugar.imagenId) : undefined;
      if (!lugar || !imagen) return [];
      return [
        {
          lugarId: lugar.id,
          imagenId: imagen.id,
          nombre: lugar.nombre,
          icono: lugar.tipo === 'iglesia' ? ('church' as const) : ('tent' as const),
        },
      ];
    });
  });

  protected readonly abierto = signal(false);
  protected readonly elegida = signal<string | null>(null);

  protected readonly actual = computed(() => this.store.imagen(this.imagenId()));
  private readonly carpetaBoda = computed(() => `boda-${this.weddingId()}`);

  /** La de la boda primero; después las demás, como en la galería. */
  protected readonly carpetas = computed(() => {
    const todas = this.store.carpetas();
    const boda = todas.find((c) => c.id === this.carpetaBoda());
    return boda ? [boda, ...todas.filter((c) => c !== boda)] : todas;
  });

  protected readonly carpeta = computed(() => {
    const e = this.elegida();
    const ids = this.carpetas().map((c) => c.id);
    if (e && ids.includes(e)) return e;
    const deLaActual = this.actual()?.carpetaId;
    return deLaActual && ids.includes(deLaActual) ? deLaActual : (ids[0] ?? null);
  });

  protected readonly enCarpeta = computed(() => {
    const c = this.carpeta();
    return c ? this.store.enCarpeta(c) : [];
  });

  protected conTexto(v: string | null): boolean {
    return !!v;
  }

  protected abrir(): void {
    this.elegida.set(null);
    this.filtro.set(SIN_FILTRO_GALERIA);
    this.abierto.set(true);
  }

  protected preparada(id: string): boolean {
    const img = this.store.imagen(id);
    return img !== null && lista(img);
  }

  protected elegir(id: string): void {
    if (!this.preparada(id)) return;
    this.cambio.emit(id);
    this.abierto.set(false);
  }

  protected async subir(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const ficheros = input.files ? [...input.files] : [];
    input.value = '';
    if (ficheros.length === 0) return;
    const carpeta = await this.store.carpetaDeBoda(this.weddingId(), this.nombreBoda());
    if (!carpeta) return;
    this.elegida.set(carpeta);
    this.filtro.set(SIN_FILTRO_GALERIA);
    // No se elige sola: hay que esperar a que el servidor la procese, y se ve
    // en la rejilla cómo pasa de «Procesando» a lista.
    await this.store.subir(ficheros, carpeta);
  }
}
