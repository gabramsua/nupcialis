import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { enlaceParaLlegar } from '@nupcialis/features/public-site/mapa/ubicaciones';

import { escalaDeTamano, type TamanoTexto } from '../../../dominio/textos-boda';
import { huecosDe, type Hueco } from '../../../dominio/web-veta';
import { DatosWeb } from './datos-web';

/** Los sitios con botón, en este orden: primero se va a la ceremonia. */
const CON_BOTON = ['ceremonia', 'banquete'] as const;

/** El texto de Carmen de cada sitio: la ceremonia es la iglesia; la celebración, la hacienda. */
const TEXTO_DE_SITIO = { ceremonia: 'iglesia', banquete: 'hacienda' } as const;

/** Los de las fichas del mapa de Nupcialis (`ESTILO_DE_TIPO`), sin traerse Leaflet. */
const ICONO = { ceremonia: 'church', banquete: 'fork-knife' } as const;

/**
 * «Cómo llegar» de Veta (REQUISITOS de Veta §5.4).
 *
 * - **Imagen**: la acuarela y debajo un botón a Google Maps por sitio
 *   (ceremonia y celebración, o solo la celebración si es civil).
 * - **Composición 1–4**: las imágenes colocadas con CSS grid. La 3 y la 4 son
 *   una V que en el móvil se convierte en «>». Bajo la primera imagen, el botón
 *   de la ceremonia; bajo la segunda, el de la celebración (V-16).
 *
 * Luego los textos, cada uno con su fuente y su tamaño (ya saneados en
 * servidor; Angular los vuelve a sanear) y, si
 * Carmen lo ha marcado, el autobús, que lleva a la sección de autobuses.
 */
/**
 * Por debajo de esto la V no cabe y se tumba en «>». Un móvil deja la sección
 * en unos 360–400 px; Acuarela, en un ordenador, en unos 500: ahí va la V.
 */
export const ANCHO_PARA_LA_V = 480;

@Component({
  selector: 'veta-como-llegar',
  imports: [TranslocoDirective, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (datos.comoLlegar(); as c) {
      <ng-container *transloco="let t; prefix: 'veta.publico'">
        <div
          class="cl"
          [class]="'cl cl--' + (c.modo === 'imagen' ? 'imagen' : 'p' + c.plantilla)"
          [class.cl--con-fondo]="!!c.imagenes.fondo"
          [class.cl--estrecha]="estrecha()"
        >
          @for (h of huecos(); track h; let i = $index) {
            @if (c.imagenes[h]; as img) {
              @if (h === 'fondo' || h === 'unica') {
                <img
                  [class]="'cl__' + h"
                  [src]="img.src"
                  [srcset]="img.srcset"
                  sizes="(min-width: 52rem) 48rem, 100vw"
                  [attr.width]="img.ancho"
                  [attr.height]="img.alto"
                  [alt]="h === 'fondo' ? '' : t('comoLlegar')"
                  loading="lazy"
                  decoding="async"
                />
              } @else {
                <!--
                  En las composiciones, cada botón debajo de su imagen (V-16):
                  la primera, la ceremonia; la segunda, la celebración. En una
                  boda civil, la primera es la celebración.
                -->
                <figure [class]="'cl__' + h">
                  <img
                    [src]="img.src"
                    [srcset]="img.srcset"
                    sizes="(min-width: 52rem) 24rem, 60vw"
                    [attr.width]="img.ancho"
                    [attr.height]="img.alto"
                    [alt]="t('comoLlegar')"
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              }
            }
          }
        </div>

        <!-- Saneado en servidor; Angular lo vuelve a sanear al pintarlo. -->
        @if (textoGeneral(); as g) {
          <div
            class="np-rico cl__texto"
            [style.font-family]="g.fuente?.pila"
            [style.font-size]="escala(g.tamano)"
            [innerHTML]="g.html"
          ></div>
        }

        <!--
          La ceremonia y la celebración, cada una en su ficha (como en Nupcialis:
          icono, tipo, borde y fondo suaves) con el texto de Carmen en su fuente
          y su tamaño, o el nombre y la dirección del mapa si no hay texto, y su
          «Cómo llegar» debajo.
        -->
        @if (sitios().length > 0) {
          <ul class="cl__sitios" *transloco="let tn">
            @for (s of sitios(); track s.tipo) {
              <li class="cl__sitio">
                <span class="cl__icono"><np-icon [name]="s.icono" weight="fill" /></span>
                <p class="cl__tipo">{{ tn('publico.mapa.tipo.' + s.tipo) }}</p>
                @if (s.texto; as texto) {
                  <div
                    class="np-rico cl__lugar"
                    [style.font-family]="texto.fuente?.pila"
                    [style.font-size]="escala(texto.tamano)"
                    [innerHTML]="texto.html"
                  ></div>
                } @else {
                  <p class="cl__nombre">{{ s.nombre }}</p>
                  @if (s.direccion) {
                    <p class="cl__direccion">{{ s.direccion }}</p>
                  }
                }
                @if (s.enlace) {
                  <a
                    class="cl__boton"
                    [href]="s.enlace"
                    target="_blank"
                    rel="noopener"
                    [attr.aria-label]="t('llegarA.' + s.tipo) + ': ' + s.nombre"
                  >
                    <np-icon name="navigation-arrow" weight="fill" />
                    {{ t('comoLlegar') }}
                  </a>
                }
              </li>
            }
          </ul>
        }

        @if (c.autobus.mostrar && seccionBuses(); as id) {
          <a class="cl__autobus" [href]="'#s-' + id">
            <np-icon name="bus" weight="fill" />
            {{ c.autobus.etiqueta }}
          </a>
        }
      </ng-container>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    img {
      display: block;
      inline-size: 100%;
      block-size: auto;
    }
    .cl {
      position: relative;
      display: grid;
      gap: var(--np-space-2, 0.5rem);
      max-inline-size: 48rem;
      margin-inline: auto;
    }
    /* El fondo, detrás de la composición y entero (Gabriel, 2026-12-03):
       sin recortar, centrado en el recuadro. */
    .cl__fondo {
      position: absolute;
      inset: 0;
      z-index: 0;
      block-size: 100%;
      object-fit: contain;
    }
    .cl--con-fondo {
      padding: 6%;
    }
    /* Por encima del fondo por el orden del documento (el fondo va primero). */
    .cl__a,
    .cl__b,
    .cl__c {
      position: relative;
      margin: 0;
    }
    /* 1 y 2: dos en diagonal, la segunda montada sobre la primera. */
    .cl--p1,
    .cl--p2 {
      grid-template-columns: repeat(5, 1fr);
    }
    .cl--p1 .cl__a,
    .cl--p2 .cl__a {
      grid-column: 1 / 4;
      grid-row: 1;
    }
    .cl--p1 .cl__b,
    .cl--p2 .cl__b {
      grid-column: 3 / 6;
      grid-row: 2;
      margin-block-start: -18%;
    }
    /* 3 y 4: en V (arriba, abajo en medio, arriba). */
    .cl--p3,
    .cl--p4 {
      grid-template-columns: repeat(3, 1fr);
      align-items: start;
    }
    .cl--p3 .cl__a,
    .cl--p4 .cl__a {
      grid-column: 1;
      grid-row: 1;
    }
    .cl--p3 .cl__b,
    .cl--p4 .cl__b {
      grid-column: 2;
      grid-row: 1;
      margin-block-start: 45%;
    }
    .cl--p3 .cl__c,
    .cl--p4 .cl__c {
      grid-column: 3;
      grid-row: 1;
    }
    /* En el móvil la V no cabe: se tumba y queda «>» (izquierda, derecha, izquierda). */
    .cl--estrecha.cl--p3,
    .cl--estrecha.cl--p4 {
      grid-template-columns: repeat(5, 1fr);
    }
    .cl--estrecha.cl--p3 .cl__a,
    .cl--estrecha.cl--p4 .cl__a {
      grid-column: 1 / 4;
      grid-row: 1;
    }
    .cl--estrecha.cl--p3 .cl__b,
    .cl--estrecha.cl--p4 .cl__b {
      grid-column: 3 / 6;
      grid-row: 2;
      margin-block-start: -12%;
    }
    .cl--estrecha.cl--p3 .cl__c,
    .cl--estrecha.cl--p4 .cl__c {
      grid-column: 1 / 4;
      grid-row: 3;
      margin-block-start: -12%;
    }
    .cl__autobus {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      inline-size: max-content;
      min-block-size: 3rem;
      margin: 1.25rem auto 0;
      padding: 0.6rem 1.1rem;
      border: 1px solid currentColor;
      border-radius: 999px;
      color: inherit;
      text-decoration: none;
    }
    /* Las fichas de la ceremonia y la celebración: las del mapa de Nupcialis. */
    .cl__sitios {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
      gap: 1rem;
      margin: 1.5rem 0 0;
      padding: 0;
      list-style: none;
    }
    .cl__sitio {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
      padding: 1.5rem 1.25rem 1.25rem;
      border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
      border-radius: 1.25rem;
      background: color-mix(in srgb, currentColor 5%, transparent);
      text-align: center;
    }
    .cl__sitio p {
      margin: 0;
    }
    .cl__icono {
      display: grid;
      place-items: center;
      inline-size: 3rem;
      block-size: 3rem;
      margin-block-end: 0.35rem;
      border-radius: 50%;
      background: color-mix(in srgb, currentColor 10%, transparent);
      font-size: 1.4rem;
    }
    .cl__tipo {
      font-size: 0.75rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      opacity: 0.7;
    }
    .cl__nombre {
      font-size: 1.2rem;
      font-weight: 700;
      line-height: 1.25;
      text-wrap: balance;
    }
    /* Lo de debajo del tipo, separado por una raya como en Nupcialis. */
    .cl__lugar,
    .cl__direccion {
      inline-size: 100%;
      margin-block: 0.4rem 0.65rem;
      padding-block-start: 0.75rem;
      border-block-start: 1px solid color-mix(in srgb, currentColor 18%, transparent);
      line-height: 1.4;
    }
    .cl__nombre + .cl__direccion {
      margin-block-start: 0.4rem;
    }
    .cl__lugar > :first-child {
      margin-block-start: 0;
    }
    .cl__lugar > :last-child {
      margin-block-end: 0;
    }
    .cl__boton {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      margin-block-start: auto;
      padding: 0.5rem 1.1rem;
      border: 1px solid currentColor;
      border-radius: 999px;
      color: inherit;
      text-decoration: none;
    }
    .cl__texto {
      max-inline-size: 40rem;
      margin: 1.25rem auto 0;
    }
  `,
})
export class ComoLlegarVeta {
  protected readonly datos = inject(DatosWeb);

  /**
   * La V o la «>» según el ancho **de la sección**, no de la pantalla: en la
   * vista previa del panel el marco «Móvil» es estrecho dentro de una pantalla
   * ancha, y una media query enseñaría la V. Se mide con `ResizeObserver` y no
   * con `@container`, que obliga a la sección a tener un ancho propio y en las
   * plantillas que centran el contenido la dejaba a cero.
   */
  protected readonly estrecha = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const medir = () => this.estrecha.set(host.getBoundingClientRect().width < ANCHO_PARA_LA_V);
      const observador = new ResizeObserver(medir);
      observador.observe(host);
      medir();
      destruir.onDestroy(() => observador.disconnect());
    });
  }

  /** El fondo primero, para que quede detrás en el orden del documento. */
  protected readonly huecos = computed<readonly Hueco[]>(() => {
    const c = this.datos.comoLlegar();
    if (!c) return [];
    const huecos = huecosDe(c.modo, c.plantilla);
    return [...huecos].sort((x, y) => Number(y === 'fondo') - Number(x === 'fondo'));
  });

  /** El texto general de «Cómo llegar», encima de las fichas. */
  protected readonly textoGeneral = computed(() => this.datos.textos().comoLlegar);

  /**
   * Las fichas de la ceremonia (la iglesia) y la celebración (la hacienda), en
   * ese orden. Sale ficha si hay texto de Carmen o ubicación en el mapa; el
   * botón, solo con ubicación (sin chincheta no hay adónde llevar).
   */
  protected readonly sitios = computed(() => {
    const ubicaciones = this.datos.ubicaciones();
    const textos = this.datos.textos();
    return CON_BOTON.flatMap((tipo) => {
      const u = ubicaciones.find((x) => x.type === tipo);
      const texto = textos[TEXTO_DE_SITIO[tipo]];
      if (!u && !texto) return [];
      return [
        {
          tipo,
          icono: ICONO[tipo],
          texto,
          nombre: u?.name ?? '',
          direccion: u?.address ?? '',
          enlace: u ? enlaceParaLlegar(u) : null,
        },
      ];
    });
  });

  protected escala(tamano: TamanoTexto): string | null {
    return escalaDeTamano(tamano);
  }

  /** La sección de autobuses, si está a la vista: si no, el enlace no lleva a ningún sitio. */
  protected readonly seccionBuses = computed(() => this.datos.seccionBuses());
}
