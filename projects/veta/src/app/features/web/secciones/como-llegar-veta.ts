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

/** Qué sitio del mapa es el de cada texto: la iglesia es la ceremonia; la hacienda, la celebración. */
const SITIO_DE_TEXTO: Readonly<Record<string, (typeof CON_BOTON)[number] | undefined>> = {
  iglesia: 'ceremonia',
  hacienda: 'banquete',
};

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
                  @if (botonDeHueco(h); as b) {
                    <figcaption>
                      <a
                        class="cl__boton"
                        [href]="b.enlace"
                        target="_blank"
                        rel="noopener"
                        [attr.aria-label]="t('llegarA.' + b.tipo) + ': ' + b.nombre"
                      >
                        <np-icon name="navigation-arrow" weight="fill" />
                        {{ t('comoLlegar') }}
                      </a>
                    </figcaption>
                  }
                </figure>
              }
            }
          }
        </div>

        @if (c.modo === 'imagen' && botonesSinTexto().length > 0) {
          <div class="cl__botones">
            @for (b of botonesSinTexto(); track b.id) {
              <a
                class="cl__boton"
                [href]="b.enlace"
                target="_blank"
                rel="noopener"
                [attr.aria-label]="t('llegarA.' + b.tipo) + ': ' + b.nombre"
              >
                <np-icon name="navigation-arrow" weight="fill" />
                {{ t('comoLlegar') }}
              </a>
            }
          </div>
        }

        <!-- Saneados en servidor; Angular los vuelve a sanear al pintarlos. -->
        @for (l of textos(); track l.cual) {
          <div
            class="np-rico cl__texto"
            [class.cl__lugar]="l.cual !== 'comoLlegar'"
            [style.font-family]="l.texto.fuente?.pila"
            [style.font-size]="escala(l.texto.tamano)"
            [innerHTML]="l.texto.html"
          ></div>
          <!-- Debajo del texto de la iglesia o de la hacienda, su «Cómo llegar». -->
          @if (botonDeTexto(l.cual); as b) {
            <a
              class="cl__boton cl__boton--texto"
              [href]="b.enlace"
              target="_blank"
              rel="noopener"
              [attr.aria-label]="t('llegarA.' + b.tipo) + ': ' + b.nombre"
            >
              <np-icon name="navigation-arrow" weight="fill" />
              {{ t('comoLlegar') }}
            </a>
          }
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
    /* El fondo, a todo lo que ocupe la composición, detrás. */
    .cl__fondo {
      position: absolute;
      inset: 0;
      z-index: 0;
      block-size: 100%;
      object-fit: cover;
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
    /*
     * Los botones, por encima de todas las imágenes: en las composiciones una
     * imagen se monta sobre la anterior y taparía el botón de esa.
     */
    figure figcaption {
      position: relative;
      z-index: 2;
      display: flex;
      justify-content: center;
      margin-block-start: 0.6rem;
    }
    /* Debajo de una imagen hay menos sitio: algo más pequeño, para que quepa en una o dos líneas. */
    .cl__boton--texto {
      display: flex;
      inline-size: max-content;
      margin: 0.75rem auto 0;
    }
    figure .cl__boton {
      gap: 0.45rem;
      padding: 0.45rem 0.85rem;
      background: var(--np-marca-background, #fff);
      font-size: 0.875rem;
      line-height: 1.3;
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
    .cl__botones {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem;
      margin-block-start: 1rem;
    }
    .cl__boton,
    .cl__autobus {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      min-block-size: 3rem;
      padding: 0.6rem 1.1rem;
      border: 1px solid currentColor;
      /* Redondeado y no píldora: en el móvil el texto va en dos líneas y la píldora sería un óvalo. */
      border-radius: 1.5rem;
      color: inherit;
      text-decoration: none;
    }
    .cl__boton span {
      display: grid;
      text-align: start;
    }
    .cl__boton small {
      opacity: 0.75;
    }
    .cl__texto {
      max-inline-size: 40rem;
      margin: 1.25rem auto 0;
    }
    .cl__autobus {
      display: flex;
      inline-size: max-content;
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

  protected readonly botones = computed(() => {
    const ubicaciones = this.datos.ubicaciones();
    return CON_BOTON.flatMap((tipo) => {
      const u = ubicaciones.find((x) => x.type === tipo);
      return u ? [{ id: u.id, tipo, nombre: u.name, enlace: enlaceParaLlegar(u) }] : [];
    });
  });

  /**
   * El botón que va debajo de cada imagen de una composición, en orden. Si su
   * sitio tiene texto, el botón va debajo del texto y no aquí.
   */
  protected botonDeHueco(h: Hueco) {
    const i = (['a', 'b', 'c'] as const).indexOf(h as 'a' | 'b' | 'c');
    const b = i >= 0 ? (this.botones()[i] ?? null) : null;
    return b && !this.conTexto().has(b.tipo) ? b : null;
  }

  /** Los de debajo de la imagen única: los de los sitios que no tienen texto. */
  protected readonly botonesSinTexto = computed(() =>
    this.botones().filter((b) => !this.conTexto().has(b.tipo)),
  );

  /** El «Cómo llegar» del texto de la iglesia (ceremonia) o de la hacienda (celebración). */
  protected botonDeTexto(cual: string) {
    const tipo = SITIO_DE_TEXTO[cual];
    return tipo ? (this.botones().find((b) => b.tipo === tipo) ?? null) : null;
  }

  /** Los sitios cuyo botón va debajo de su texto. */
  private readonly conTexto = computed(
    () =>
      new Set(
        this.textos()
          .map((l) => SITIO_DE_TEXTO[l.cual])
          .filter((t): t is (typeof CON_BOTON)[number] => !!t),
      ),
  );

  /**
   * El texto de «Cómo llegar» y los de la iglesia y la hacienda (§4.4), en ese
   * orden: primero se va a la ceremonia.
   */
  protected readonly textos = computed(() => {
    const t = this.datos.textos();
    return (['comoLlegar', 'iglesia', 'hacienda'] as const).flatMap((cual) => {
      const texto = t[cual];
      return texto ? [{ cual, texto }] : [];
    });
  });

  protected escala(tamano: TamanoTexto): string | null {
    return escalaDeTamano(tamano);
  }

  /** La sección de autobuses, si está a la vista: si no, el enlace no lleva a ningún sitio. */
  protected readonly seccionBuses = computed(() => this.datos.seccionBuses());
}
