import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { fechaLarga } from '@nupcialis/shared/fecha';
import {
  cuentaAtras,
  elNombreQueHaya,
  hayNombres,
  losDosNombres,
  type DatosPortada,
} from '@nupcialis/features/public-site/plantillas/portada';

import { DatosWeb } from '../secciones/datos-web';
import { PortadaTextoVeta } from '../secciones/portada-texto-veta';

/**
 * La portada tipo invitación (Carmen, 2026-12-18): como una invitación de
 * papel, con una mini acuarela, los nombres, la fecha y el texto de la
 * portada. Sustituye entera a la de la plantilla (`portadaEntera`); el resto de
 * la web sigue siendo de la plantilla, y por eso usa sus variables: tinta,
 * acento y fuentes.
 *
 * Cuatro disposiciones cerradas, no piezas sueltas que Carmen coloque a mano
 * (CLAUDE.md: nada de maquetador libre):
 *
 * 1. Acuarela, nombres, fecha, texto.
 * 2. Nombres y fecha, acuarela, texto.
 * 3. La fecha en grande, nombres, acuarela, texto.
 * 4. Como la 1, dentro de una tarjeta con marco.
 */
@Component({
  selector: 'veta-portada-invitacion',
  imports: [TranslocoDirective, PortadaTextoVeta],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (invitacion(); as inv) {
      <main
        *transloco="let t"
        class="vi"
        [class]="'vi vi--' + inv.disposicion + ' vi--' + inv.tamano"
      >
        <div class="vi__hoja">
          @if (inv.disposicion === 3 && fechaCorta(); as corta) {
            <p class="vi__fecha-grande">{{ corta }}</p>
          }
          @if (inv.mini && (inv.disposicion === 1 || inv.disposicion === 4)) {
            <img
              class="vi__mini"
              [src]="inv.mini.src"
              [attr.srcset]="inv.mini.srcset || null"
              sizes="(min-width: 40rem) 20rem, 70vw"
              [attr.width]="inv.mini.ancho"
              [attr.height]="inv.mini.alto"
              alt=""
            />
          }
          @if (hayNombres()) {
            <h1 class="vi__nombres">
              @if (losDos()) {
                {{ t('publico.pareja', datos().nombres) }}
              } @else {
                {{ unNombre() }}
              }
            </h1>
          }
          @if (inv.disposicion !== 3 && fecha(); as escrita) {
            <p class="vi__fecha">{{ escrita }}</p>
          }
          @if (inv.mini && (inv.disposicion === 2 || inv.disposicion === 3)) {
            <img
              class="vi__mini"
              [src]="inv.mini.src"
              [attr.srcset]="inv.mini.srcset || null"
              sizes="(min-width: 40rem) 20rem, 70vw"
              [attr.width]="inv.mini.ancho"
              [attr.height]="inv.mini.alto"
              alt=""
            />
          }
          <veta-portada-texto />
          @if (inv.cuentaAtras && faltan(); as restante) {
            <div class="vi__cuenta">
              <span>
                <b>{{ restante.dias }}</b>
                {{ t('publico.dias') }}
              </span>
              @if (restante.conHora) {
                <span>
                  <b>{{ restante.horas }}</b>
                  {{ t('publico.horas') }}
                </span>
                <span>
                  <b>{{ restante.minutos }}</b>
                  {{ t('publico.minutos') }}
                </span>
              }
            </div>
          }
        </div>
      </main>
    }
  `,
  styles: `
    /*
     * Las variables vienen de la plantilla que la rodea (cada una llama a su
     * fuente de títulos de una manera) o, si Carmen las eligió, de «Diseño».
     */
    .vi {
      --vi-tinta: var(--texto, var(--np-marca-text, #2b2b2b));
      --vi-acento: var(--acento, var(--np-marca-accent, #8a6d5a));
      --vi-titulos: var(--np-fuente-titulos, var(--script, var(--serifa, var(--titulos, cursive))));
      --vi-texto: var(--np-fuente-texto, var(--palo, serif));
      display: grid;
      place-items: center;
      min-block-size: 100dvh;
      padding: var(--np-space-6) var(--np-space-5);
      color: var(--vi-tinta);
      font-family: var(--vi-texto);
      text-align: center;
    }
    .vi__hoja {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--np-space-4);
      inline-size: min(100%, 34rem);
    }
    .vi--4 .vi__hoja {
      padding: var(--np-space-7, 4rem) var(--np-space-5);
      border: 1px solid var(--vi-acento);
      outline: 1px solid var(--vi-acento);
      outline-offset: 0.4rem;
      background: color-mix(in srgb, var(--np-marca-background, #fff) 85%, transparent);
    }
    .vi__mini {
      display: block;
      inline-size: var(--vi-mini);
      max-inline-size: 100%;
      block-size: auto;
    }
    .vi--pequena {
      --vi-mini: min(9rem, 45%);
    }
    .vi--mediana {
      --vi-mini: min(14rem, 65%);
    }
    .vi--grande {
      --vi-mini: min(20rem, 90%);
    }
    .vi__nombres {
      overflow-wrap: break-word;
      margin: 0;
      font-family: var(--vi-titulos);
      font-size: clamp(2.6rem, 1.8rem + 6cqi, 5rem);
      font-weight: 400;
      line-height: 1.1;
      text-wrap: balance;
    }
    .vi__fecha {
      margin: 0;
      font-size: var(--np-text-lg);
      letter-spacing: 0.05em;
    }
    .vi__fecha-grande {
      margin: 0;
      font-family: var(--vi-titulos);
      font-size: clamp(2rem, 1.4rem + 4cqi, 3.5rem);
      letter-spacing: 0.08em;
      line-height: 1;
    }
    .vi__cuenta {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--np-space-5);
      font-size: var(--np-text-xs);
      letter-spacing: 0.15em;
      text-transform: uppercase;
    }
    .vi__cuenta span {
      display: flex;
      flex-direction: column;
      align-items: center;
      opacity: 0.85;
    }
    .vi__cuenta b {
      font-family: var(--vi-titulos);
      font-size: var(--np-text-2xl);
      font-weight: 400;
      letter-spacing: 0;
      text-transform: none;
    }
  `,
})
export class PortadaInvitacion {
  readonly datos = input.required<DatosPortada>();
  private readonly web = inject(DatosWeb);

  protected readonly invitacion = this.web.invitacion;
  protected readonly hayNombres = computed(() => hayNombres(this.datos().nombres));
  protected readonly losDos = computed(() => losDosNombres(this.datos().nombres));
  protected readonly unNombre = computed(() => elNombreQueHaya(this.datos().nombres));
  protected readonly fecha = computed(() =>
    fechaLarga(this.datos().weddingDate, this.datos().locale),
  );
  /** «16 · 02 · 2027». `weddingDate` es medianoche UTC del día: se lee en UTC. */
  protected readonly fechaCorta = computed(() => {
    const d = this.datos().weddingDate;
    if (!d) return null;
    const dos = (n: number) => String(n).padStart(2, '0');
    return `${dos(d.getUTCDate())} · ${dos(d.getUTCMonth() + 1)} · ${d.getUTCFullYear()}`;
  });
  protected readonly faltan = computed(() => cuentaAtras(this.datos(), new Date()));
}

/** Mientras llega `public/veta`: el sitio de la portada, vacío, para que nada salte al llegar. */
@Component({
  selector: 'veta-portada-esperando',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  styles: `
    :host {
      display: block;
      min-block-size: 100dvh;
    }
  `,
})
export class PortadaEsperando {}
