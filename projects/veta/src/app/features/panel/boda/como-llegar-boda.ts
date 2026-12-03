import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { EXTRA_DEL_PIN } from '@nupcialis/features/panel/mapa/extra-del-pin';
import { PanelMapa } from '@nupcialis/features/panel/mapa/mapa-panel';

import {
  MAX_ETIQUETA_AUTOBUS,
  PLANTILLAS_COMO_LLEGAR,
  huecosDe,
  type ComoLlegar,
  type Hueco,
  type ModoComoLlegar,
  type PlantillaComoLlegar,
} from '../../../dominio/web-veta';
import { CampoImagen } from '../galeria/campo-imagen';
import { TextoBoda } from './texto-boda';
import { PinDelCatalogo } from './pin-del-catalogo';
import { WebBodaStore } from './web-boda.store';

/** Dónde va cada imagen en el esquema de cada plantilla (viewBox 0 0 60 45). */
const ESQUEMAS: Record<PlantillaComoLlegar, readonly { x: number; y: number; fondo?: true }[]> = {
  1: [
    { x: 4, y: 4 },
    { x: 32, y: 23 },
  ],
  2: [
    { x: 0, y: 0, fondo: true },
    { x: 4, y: 4 },
    { x: 32, y: 23 },
  ],
  3: [
    { x: 2, y: 4 },
    { x: 18, y: 23 },
    { x: 34, y: 4 },
  ],
  4: [
    { x: 0, y: 0, fondo: true },
    { x: 2, y: 4 },
    { x: 18, y: 23 },
    { x: 34, y: 4 },
  ],
};

/**
 * «Cómo llegar» (REQUISITOS de Veta §5.4): una imagen con los botones a Google
 * Maps, o una de las cuatro composiciones; texto opcional debajo y el autobús
 * al final. Debajo, el mapa de Nupcialis: de sus ubicaciones salen los botones.
 */
@Component({
  selector: 'veta-como-llegar-boda',
  imports: [TranslocoDirective, NpAlert, NpInput, CampoImagen, PanelMapa, TextoBoda],
  providers: [{ provide: EXTRA_DEL_PIN, useValue: PinDelCatalogo }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t; prefix: 'veta.web'" class="vb">
      <h2>{{ t('comoLlegar.titulo') }}</h2>
      @if (web.fallo()) {
        <np-alert status="declined" [heading]="t('falloGuardar')" />
      }
      <fieldset class="vb__modos">
        <legend>{{ t('comoLlegar.como') }}</legend>
        @for (m of modos; track m) {
          <label class="vb__modo">
            <input
              type="radio"
              name="modo-como-llegar"
              [value]="m"
              [checked]="c().modo === m"
              (change)="cambiar({ modo: m })"
            />
            {{ t('comoLlegar.modo.' + m) }}
          </label>
        }
      </fieldset>
      <p class="vb__ayuda">{{ t('comoLlegar.ayuda.' + c().modo) }}</p>

      @if (c().modo === 'plantilla') {
        <fieldset class="vb__modos">
          <legend>{{ t('comoLlegar.plantilla') }}</legend>
          <div class="vb__plantillas">
            @for (p of plantillas; track p) {
              <label class="vb__plantilla">
                <input
                  type="radio"
                  name="plantilla-como-llegar"
                  [value]="p"
                  [checked]="c().plantilla === p"
                  (change)="cambiar({ plantilla: p })"
                />
                <svg class="vb__esquema" viewBox="0 0 60 45" aria-hidden="true">
                  @for (r of esquemas[p]; track $index) {
                    @if (r.fondo) {
                      <rect class="vb__fondo" x="0" y="0" width="60" height="45" rx="2" />
                    } @else {
                      <rect [attr.x]="r.x" [attr.y]="r.y" width="24" height="18" rx="2" />
                    }
                  }
                </svg>
                {{ t('comoLlegar.plantillas.' + p) }}
              </label>
            }
          </div>
        </fieldset>
      }

      <div class="vb__huecos">
        @for (h of huecos(); track h) {
          <veta-campo-imagen
            [etiqueta]="t('comoLlegar.hueco.' + h)"
            [pista]="
              t(
                h === 'fondo'
                  ? 'medidas.fondo'
                  : h === 'unica'
                    ? 'medidas.entera'
                    : 'medidas.composicion'
              )
            "
            [imagenId]="c().imagenes[h] ?? null"
            [weddingId]="web.weddingId()"
            [nombreBoda]="web.nombreBoda()"
            (cambio)="ponerImagen(h, $event)"
          />
        }
      </div>
      @if (faltan()) {
        <p class="vb__ayuda">{{ t('comoLlegar.faltan') }}</p>
      }

      <!-- Con su fuente y su tamaño, como el de la portada. -->
      <veta-texto-boda cual="comoLlegar" />

      <div class="vb__autobus">
        <label>
          <input
            type="checkbox"
            [checked]="c().autobus.mostrar"
            (change)="cambiar({ autobus: { ...c().autobus, mostrar: marcado($event) } })"
          />
          {{ t('comoLlegar.autobus') }}
        </label>
        @if (c().autobus.mostrar) {
          <label>
            {{ t('comoLlegar.etiquetaAutobus') }}
            <input
              npInput
              [value]="c().autobus.etiqueta"
              [attr.maxlength]="maxEtiqueta"
              (change)="cambiar({ autobus: { ...c().autobus, etiqueta: valor($event) } })"
            />
          </label>
        }
      </div>
      <p class="vb__ayuda">{{ t('comoLlegar.autobusAyuda') }}</p>

      <veta-texto-boda cual="iglesia" />
      <veta-texto-boda cual="hacienda" />
    </section>
    <np-panel-mapa />
  `,
  styleUrl: './web-boda.css',
})
export class ComoLlegarBoda {
  protected readonly web = inject(WebBodaStore);
  protected readonly modos: readonly ModoComoLlegar[] = ['imagen', 'plantilla'];
  protected readonly plantillas = PLANTILLAS_COMO_LLEGAR;
  protected readonly esquemas = ESQUEMAS;
  protected readonly maxEtiqueta = MAX_ETIQUETA_AUTOBUS;

  protected readonly c = computed(() => this.web.web().comoLlegar);
  protected readonly huecos = computed(() => huecosDe(this.c().modo, this.c().plantilla));
  protected readonly faltan = computed(() =>
    this.huecos().some((h) => h !== 'fondo' && !this.c().imagenes[h]),
  );

  protected cambiar(cambio: Partial<ComoLlegar>): void {
    void this.web.cambiar((w) => ({ ...w, comoLlegar: { ...w.comoLlegar, ...cambio } }));
  }

  protected ponerImagen(hueco: Hueco, id: string | null): void {
    const imagenes = { ...this.c().imagenes };
    if (id) imagenes[hueco] = id;
    else delete imagenes[hueco];
    this.cambiar({ imagenes });
  }

  protected marcado(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }

  protected valor(e: Event): string {
    return (e.target as HTMLInputElement).value.trim().slice(0, MAX_ETIQUETA_AUTOBUS);
  }
}
