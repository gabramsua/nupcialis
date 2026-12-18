import { NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  ElementRef,
  type Type,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';
import { PUERTA_REGALOS_ABIERTOS } from '@nupcialis/core/regalos/regalos-abiertos-gateway';
import type { ResultadoTenant } from '@nupcialis/core/tenant/tenant-loader';
import { BODA_DE_MUESTRA } from '@nupcialis/features/dev/muestras';
import { sanearFaqs } from '@nupcialis/features/public-site/faqs/faqs';
import { sanearUbicaciones } from '@nupcialis/features/public-site/mapa/ubicaciones';
import { plantillaDe } from '@nupcialis/features/public-site/plantillas/catalogo';
import { cargarPlantilla } from '@nupcialis/features/public-site/plantillas/cargador';
import { Fuentes } from '@nupcialis/features/public-site/plantillas/fuentes';
import type { DatosPortada } from '@nupcialis/features/public-site/plantillas/portada';
import { OPCIONES_WEB } from '@nupcialis/features/public-site/secciones/opciones-web';
import { SUSTITUTOS_DE_SECCION } from '@nupcialis/features/public-site/secciones/sustitutos';

import {
  PUERTA_CONFIRMACION_PUBLICA,
  type PuertaConfirmacionPublica,
} from '../../core/confirmaciones/confirmacion-publica-gateway';
import { preguntasVeta, seccionesVeta } from '../../dominio/semillas';
import type { TextoPublico, TextosPublicos } from '../../dominio/textos-boda';
import type {
  ComoLlegarPublico,
  Disposicion,
  FondoPublico,
  Hueco,
  ImagenPublica,
  InvitacionPublica,
  TamanoMini,
  PlantillaComoLlegar,
  ProgramaPublico,
} from '../../dominio/web-veta';
import { huecosDe } from '../../dominio/web-veta';
import { exportarAPdf } from '../panel/boda/exportar-pdf';
import { FondoWeb, variablesDeFondo } from '../web/compartidos/fondo-web';
import { DatosWeb } from '../web/secciones/datos-web';
import { DatosWebVeta } from '../web/secciones/datos-web-veta';
import { FuentesWeb } from '../web/secciones/fuentes-web';
import { OPCIONES_WEB_VETA, sustitutosVeta } from '../web/secciones/sustitutos-veta';

/**
 * La web de una boda de Veta con todo relleno, **sin Firebase y solo en
 * desarrollo** (`/dev/web`). Existe para mirar las ocho plantillas con lo
 * propio de Veta (programa en imagen, «Cómo llegar» con sus composiciones,
 * textos con fuente y tamaño, autobuses, formulario dentro de la página,
 * preguntas y regalos) en un móvil y en un ordenador, sin dar de alta bodas.
 *
 * Parámetros: `?plantilla=acuarela&composicion=3&nombres=Juandiego,Marina&marco=390`.
 * - `composicion`: `imagen` o `1`–`4`.
 * - `invitacion`: `1`–`4`, la portada tipo invitación con esa disposición;
 *   `mini`: `pequena`, `mediana` o `grande` (`sinmini` para quitarla).
 * - `fondo`: `cubrir` o `mosaico`, una imagen detrás de la web.
 * - `marco`: pinta la web dentro de un marco de ese ancho, como la vista previa
 *   del panel (que es donde los `vw` de las plantillas mienten).
 *
 * Las imágenes son SVG inventados; las respuestas no se mandan a ningún sitio.
 */
function imagen(color: string, texto: string, ancho = 800, alto = 600): ImagenPublica {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">` +
    `<rect width="100%" height="100%" fill="${color}"/>` +
    `<text x="50%" y="50%" font-size="${alto / 6}" text-anchor="middle" fill="#fff" font-family="sans-serif">${texto}</text></svg>`;
  return {
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    srcset: '',
    ancho,
    alto,
  };
}

const COLORES: Record<Hueco, string> = {
  unica: '#8aa',
  a: '#b98',
  b: '#9b8',
  c: '#89b',
  fondo: '#ddd',
};

function texto(html: string, tamano: TextoPublico['tamano'] = 'normal'): TextoPublico {
  return { html, fuente: null, tamano };
}

const TEXTOS: TextosPublicos = {
  portada: texto('<p>Nos casamos y queremos celebrarlo con vosotros.</p>', 'grande'),
  comoLlegar: texto('<p>Estas son las instrucciones para que lleguéis sanos y salvos.</p>'),
  iglesia: texto('<p><strong>Iglesia de San Andrés</strong><br>Plaza del Divino Salvador, s/n</p>'),
  hacienda: texto(
    '<p><strong>Hacienda Los Olivos</strong><br>Carretera de Utrera, km 12</p>',
    'pequeno',
  ),
};

const PREGUNTAS: Pregunta[] = preguntasVeta().map((p) => ({
  id: p.key,
  type: p.type,
  label: p.label,
  helpText: p.helpText,
  options: p.options,
  required: p.required,
  visibleIf: p.visibleIf,
  order: p.order,
}));

const FORMULARIO: PuertaConfirmacionPublica = {
  formulario: async () => ({
    ok: true,
    valor: { abierto: true, clavePublica: {} as JsonWebKey, preguntas: PREGUNTAS },
  }),
  enviar: async () => ({ ok: false, fallo: 'error' }),
  activar: async () => ({ ok: false, fallo: 'error' }),
  leer: async () => ({ ok: false, fallo: 'error' }),
  regenerar: async () => ({ ok: false, fallo: 'error' }),
};

class DatosDeMuestra extends DatosWeb {
  private readonly consulta = inject(ActivatedRoute).snapshot.queryParamMap;
  readonly cargado = signal(true);
  readonly invitacion = signal<InvitacionPublica | null>(this.leerInvitacion());
  readonly fondo = signal<FondoPublico | null>(this.leerFondo());
  readonly programa = signal<ProgramaPublico>({
    modo: 'imagen',
    imagen: imagen('#c9a', 'Programa', 800, 1100),
  });
  readonly comoLlegar = signal<ComoLlegarPublico>(this.composicion());
  readonly fuentes = signal({ titulos: null, texto: null });
  readonly textos = signal(TEXTOS);
  readonly ubicaciones = signal(
    sanearUbicaciones([
      {
        id: 'ceremonia',
        type: 'ceremonia',
        name: 'Iglesia de San Andrés',
        address: 'Plaza del Divino Salvador',
        coords: { lat: 37.39, lng: -5.99 },
        visibleToGuests: true,
        order: 1,
      },
      {
        id: 'banquete',
        type: 'banquete',
        name: 'Hacienda Los Olivos',
        address: 'Carretera de Utrera, km 12',
        coords: { lat: 37.3, lng: -5.9 },
        visibleToGuests: true,
        order: 2,
      },
    ]),
  );
  readonly seccionBuses = signal<string | null>('buses');

  private leerInvitacion(): InvitacionPublica | null {
    const d = Number(this.consulta.get('invitacion'));
    if (![1, 2, 3, 4].includes(d)) return null;
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400">` +
      `<ellipse cx="160" cy="250" rx="110" ry="140" fill="#8fae7a" opacity=".8"/>` +
      `<ellipse cx="440" cy="250" rx="120" ry="150" fill="#7b9c68" opacity=".8"/>` +
      `<rect x="200" y="230" width="200" height="110" fill="#d9b3a5"/>` +
      `<rect x="190" y="215" width="220" height="20" fill="#a87d6e"/></svg>`;
    return {
      disposicion: d as Disposicion,
      tamano: (this.consulta.get('mini') ?? 'mediana') as TamanoMini,
      cuentaAtras: true,
      mini: this.consulta.has('sinmini')
        ? null
        : {
            src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
            srcset: '',
            ancho: 600,
            alto: 400,
          },
    };
  }

  private leerFondo(): FondoPublico | null {
    const modo = this.consulta.get('fondo');
    if (modo !== 'cubrir' && modo !== 'mosaico') return null;
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">` +
      `<rect width="400" height="400" fill="#f6efe6"/>` +
      `<circle cx="80" cy="90" r="60" fill="#e7cfc4" opacity=".6"/>` +
      `<circle cx="300" cy="280" r="90" fill="#d7e2cc" opacity=".6"/></svg>`;
    return {
      modo,
      imagen: {
        src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
        srcset: '',
        ancho: 400,
        alto: 400,
      },
    };
  }

  private composicion(): ComoLlegarPublico {
    const c = this.consulta.get('composicion') ?? '3';
    const modo = c === 'imagen' ? 'imagen' : 'plantilla';
    const plantilla = (Number(c) || 3) as PlantillaComoLlegar;
    const imagenes: Partial<Record<Hueco, ImagenPublica>> = {};
    for (const h of huecosDe(modo, plantilla)) imagenes[h] = imagen(COLORES[h], h.toUpperCase());
    return {
      modo,
      plantilla,
      imagenes,
      autobus: { mostrar: true, etiqueta: 'Hay autobús' },
    };
  }
}

/** Para `ConfirmarEnLinea`, que pide el tenant a la web de verdad. */
const TENANT_DE_MUESTRA = {
  tipo: 'ok',
  weddingId: 'muestra',
  slug: 'juanymaria',
  sitio: { coupleNames: { partnerA: 'Juan', partnerB: 'María' } },
} as unknown as ResultadoTenant;

@Component({
  selector: 'veta-web-de-muestra',
  imports: [NgComponentOutlet, FondoWeb],
  providers: [
    { provide: DatosWeb, useFactory: () => new DatosDeMuestra() },
    FuentesWeb,
    { provide: SUSTITUTOS_DE_SECCION, useFactory: sustitutosVeta },
    { provide: OPCIONES_WEB, useValue: OPCIONES_WEB_VETA },
    { provide: PUERTA_CONFIRMACION_PUBLICA, useValue: FORMULARIO },
    { provide: DatosWebVeta, useValue: { tenant: signal(TENANT_DE_MUESTRA) } },
    {
      provide: PUERTA_REGALOS_ABIERTOS,
      useValue: {
        listar: async () => ({
          ok: true,
          aportacion: {
            iban: 'ES9121000418450200051332',
            titular: 'Juan y María',
            bizum: '600000000',
            bizumDe: 'Juan',
            segundoBizum: '700000000',
            segundoBizumDe: 'María',
            mensaje: 'Lo más importante es que vengáis.',
          },
          regalos: [],
        }),
      },
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (componente(); as cual) {
      @if (conPdf) {
        <button type="button" class="wm__pdf" (click)="pdf()">PDF</button>
      }
      <div
        #raiz
        class="wm"
        [class.wm--marco]="marco"
        [style.inline-size.px]="marco"
        [style]="estilo()"
      >
        @if (datosVeta.fondo(); as f) {
          <veta-fondo-web [fondo]="f" />
        }
        <ng-container *ngComponentOutlet="cual; inputs: { datos: datos }" />
      </div>
    }
  `,
  styles: `
    .wm__pdf {
      position: fixed;
      inset-block-start: 0.5rem;
      inset-inline-end: 0.5rem;
      z-index: 10;
    }
    .wm--marco {
      margin: 1rem auto;
      outline: 1px solid #999;
      container-type: inline-size;
    }
  `,
})
export class WebDeMuestra {
  private readonly consulta = inject(ActivatedRoute).snapshot.queryParamMap;
  private readonly fuentes = inject(Fuentes);
  protected readonly datosVeta = inject(DatosWeb);
  protected readonly componente = signal<Type<unknown> | null>(null);
  protected readonly marco = Number(this.consulta.get('marco')) || null;
  /** `&pdf`: un botón para probar «Exportar a PDF» de la vista previa. */
  protected readonly conPdf = this.consulta.has('pdf');
  private readonly raiz = viewChild<ElementRef<HTMLElement>>('raiz');

  protected pdf(): void {
    const raiz = this.raiz()?.nativeElement;
    if (raiz) void exportarAPdf(raiz, { titulo: 'Web de Juan y María' });
  }
  private readonly plantilla = plantillaDe(this.consulta.get('plantilla'));

  private portada(): string | null {
    const forma = this.consulta.get('portada');
    if (forma !== 'h' && forma !== 'v') return null;
    const [w, h] = forma === 'h' ? [1500, 1000] : [1000, 1500];
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
      `<rect width="100%" height="100%" fill="#c9a27e"/>` +
      `<rect x="20" y="20" width="${w - 40}" height="${h - 40}" fill="none" stroke="#7a2e1f" stroke-width="40"/>` +
      `<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 5}" fill="#7a8f5c"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  protected readonly datos: DatosPortada = (() => {
    const [a, b] = (this.consulta.get('nombres') ?? 'Juan,María').split(',');
    return {
      ...BODA_DE_MUESTRA,
      nombres: { partnerA: a ?? '', partnerB: b ?? '' },
      secciones: seccionesVeta().map((s) => (s.type === 'buses' ? { ...s, id: 'buses' } : s)),
      faqs: sanearFaqs(BODA_DE_MUESTRA.faqs.map((f) => ({ ...f, enabled: true }))),
      slug: 'juanymaria',
      layout: 'onepage',
      // `?portada=h` o `?portada=v`: una portada apaisada o vertical con marco,
      // para ver que se pinta entera.
      heroImageUrl: this.portada(),
    };
  })();

  protected readonly estilo = computed(() => ({
    ...variablesDeFondo(this.datosVeta.fondo()),
    '--np-marca-background': this.plantilla.colores.fondo,
    '--np-marca-text': this.plantilla.colores.texto,
    '--np-marca-accent': this.plantilla.colores.acento,
    '--np-marca-surface': this.plantilla.colores.superficie,
    '--np-marca-titulos': this.plantilla.tipografia.titulos,
    '--np-marca-fuente': this.plantilla.tipografia.texto,
  }));

  constructor() {
    this.fuentes.cargar(this.plantilla);
    void cargarPlantilla(this.plantilla.id).then((c) => this.componente.set(c));
  }
}
