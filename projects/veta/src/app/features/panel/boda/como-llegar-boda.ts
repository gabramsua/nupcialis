import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { PanelMapa } from '@nupcialis/features/panel/mapa/mapa-panel';
import { NpEditorRico } from '@nupcialis/features/panel/web/editor-rico';

import {
  MAX_ETIQUETA_AUTOBUS,
  MAX_TEXTO_COMO_LLEGAR,
  PLANTILLAS_COMO_LLEGAR,
  huecosDe,
  type ComoLlegar,
  type Hueco,
  type ModoComoLlegar,
  type PlantillaComoLlegar,
} from '../../../dominio/web-veta';
import { CampoImagen } from '../galeria/campo-imagen';
import { TextoBoda } from './texto-boda';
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
  imports: [
    TranslocoDirective,
    NpAlert,
    NpButton,
    NpInput,
    CampoImagen,
    PanelMapa,
    NpEditorRico,
    TextoBoda,
  ],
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

      <h3>{{ t('comoLlegar.texto') }}</h3>
      @defer (on viewport) {
        <np-editor-rico [valor]="c().texto" [maximo]="maxTexto" (cambia)="texto.set($event)" />
      } @placeholder {
        <p class="vb__ayuda">…</p>
      }
      <div class="vb__acciones">
        <button
          npButton
          size="sm"
          type="button"
          [disabled]="texto() === null || texto() === c().texto"
          [loading]="web.guardando()"
          (click)="guardarTexto()"
        >
          {{ t('comoLlegar.guardarTexto') }}
        </button>
      </div>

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

      <h3>{{ t('comoLlegar.ubicaciones') }}</h3>
      <p class="vb__ayuda">{{ t('comoLlegar.ubicacionesAyuda') }}</p>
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
  protected readonly maxTexto = MAX_TEXTO_COMO_LLEGAR;
  protected readonly maxEtiqueta = MAX_ETIQUETA_AUTOBUS;

  protected readonly c = computed(() => this.web.web().comoLlegar);
  protected readonly huecos = computed(() => huecosDe(this.c().modo, this.c().plantilla));
  protected readonly faltan = computed(() =>
    this.huecos().some((h) => h !== 'fondo' && !this.c().imagenes[h]),
  );
  /** Lo escrito en el editor y aún sin guardar; `null` si no se ha tocado. */
  protected readonly texto = signal<string | null>(null);

  protected cambiar(cambio: Partial<ComoLlegar>): void {
    void this.web.cambiar((w) => ({ ...w, comoLlegar: { ...w.comoLlegar, ...cambio } }));
  }

  protected ponerImagen(hueco: Hueco, id: string | null): void {
    const imagenes = { ...this.c().imagenes };
    if (id) imagenes[hueco] = id;
    else delete imagenes[hueco];
    this.cambiar({ imagenes });
  }

  protected async guardarTexto(): Promise<void> {
    const texto = this.texto();
    if (texto === null) return;
    if (await this.web.cambiar((w) => ({ ...w, comoLlegar: { ...w.comoLlegar, texto } }))) {
      this.texto.set(null);
    }
  }

  protected marcado(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }

  protected valor(e: Event): string {
    return (e.target as HTMLInputElement).value.trim().slice(0, MAX_ETIQUETA_AUTOBUS);
  }
}
