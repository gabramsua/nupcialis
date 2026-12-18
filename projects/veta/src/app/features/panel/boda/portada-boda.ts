import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { BodaStore } from '@nupcialis/features/panel/boda.store';

import { CampoImagen } from '../galeria/campo-imagen';
import { TextoBoda } from './texto-boda';
import { huecoDePortada } from '../../../dominio/medidas-imagenes';
import {
  DISPOSICIONES,
  TAMANOS_MINI,
  type Disposicion,
  type FondoVeta,
  type ModoFondo,
  type ModoPortada,
  type PortadaVeta,
} from '../../../dominio/web-veta';
import { WebBodaStore } from './web-boda.store';

/** Una pieza del esquema de cada disposición (viewBox 0 0 40 56). */
interface Pieza {
  readonly cual: 'mini' | 'nombres' | 'fecha' | 'texto';
  readonly y: number;
}

/** Los esquemas de las disposiciones, en el orden en que se ven de arriba abajo. */
const ESQUEMAS: Record<Disposicion, readonly Pieza[]> = {
  1: [
    { cual: 'mini', y: 6 },
    { cual: 'nombres', y: 24 },
    { cual: 'fecha', y: 31 },
    { cual: 'texto', y: 38 },
  ],
  2: [
    { cual: 'nombres', y: 7 },
    { cual: 'fecha', y: 14 },
    { cual: 'mini', y: 20 },
    { cual: 'texto', y: 39 },
  ],
  3: [
    { cual: 'fecha', y: 6 },
    { cual: 'nombres', y: 13 },
    { cual: 'mini', y: 20 },
    { cual: 'texto', y: 39 },
  ],
  4: [
    { cual: 'mini', y: 8 },
    { cual: 'nombres', y: 25 },
    { cual: 'fecha', y: 32 },
    { cual: 'texto', y: 39 },
  ],
};

/**
 * «Portada»: la de la plantilla, con la foto grande, o la de invitación (Carmen,
 * 2026-12-18), con una mini acuarela y los nombres en una de cuatro
 * disposiciones. El texto de la portada sirve para las dos. Y el fondo de toda
 * la web: el color de la paleta o una imagen de la galería.
 *
 * Cada cambio se guarda al momento, como el resto de la pestaña.
 */
@Component({
  selector: 'veta-portada-boda',
  imports: [TranslocoDirective, NpAlert, CampoImagen, TextoBoda],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t; prefix: 'veta.web'" class="vb">
      <h2>{{ t('portada.titulo') }}</h2>
      @if (web.fallo()) {
        <np-alert status="declined" [heading]="t('falloGuardar')" />
      }

      <fieldset class="vb__modos">
        <legend>{{ t('portada.tipo') }}</legend>
        @for (m of modos; track m) {
          <label class="vb__modo">
            <input
              type="radio"
              name="modo-portada"
              [value]="m"
              [checked]="p().modo === m"
              (change)="cambiarPortada({ modo: m })"
            />
            {{ t('portada.modo.' + m) }}
          </label>
        }
      </fieldset>

      @if (p().modo === 'plantilla') {
        <p class="vb__ayuda">
          {{ t('portada.ayuda') }} <br />
          {{ t('portada.galeria') }}
        </p>
        <veta-campo-imagen
          [etiqueta]="t('portada.imagen')"
          [pista]="t('medidas.portada.' + hueco())"
          [imagenId]="web.web().portadaId"
          [weddingId]="web.weddingId()"
          [nombreBoda]="web.nombreBoda()"
          (cambio)="web.cambiar((w) => ({ ...w, portadaId: $event }))"
        />
      } @else {
        <p class="vb__ayuda">{{ t('portada.invitacion.ayuda') }}</p>
        <fieldset class="vb__modos">
          <legend>{{ t('portada.invitacion.disposicion') }}</legend>
          <div class="vb__plantillas">
            @for (d of disposiciones; track d) {
              <label class="vb__plantilla">
                <input
                  type="radio"
                  name="disposicion-portada"
                  [value]="d"
                  [checked]="p().disposicion === d"
                  (change)="cambiarPortada({ disposicion: d })"
                />
                <svg class="vb__esquema vb__esquema--alto" viewBox="0 0 40 56" aria-hidden="true">
                  @if (d === 4) {
                    <rect class="vb__marco" x="3" y="3" width="34" height="50" rx="1" />
                  }
                  @for (pieza of esquemas[d]; track pieza.cual) {
                    @switch (pieza.cual) {
                      @case ('mini') {
                        <ellipse cx="20" [attr.cy]="pieza.y + 7" rx="9" ry="7" />
                      }
                      @case ('nombres') {
                        <rect x="8" [attr.y]="pieza.y" width="24" height="4" rx="2" />
                      }
                      @case ('fecha') {
                        <rect
                          [attr.x]="d === 3 ? 9 : 13"
                          [attr.y]="pieza.y"
                          [attr.width]="d === 3 ? 22 : 14"
                          [attr.height]="d === 3 ? 4 : 2"
                          rx="1"
                        />
                      }
                      @case ('texto') {
                        <rect
                          class="vb__fino"
                          x="10"
                          [attr.y]="pieza.y"
                          width="20"
                          height="2"
                          rx="1"
                        />
                        <rect
                          class="vb__fino"
                          x="12"
                          [attr.y]="pieza.y + 4"
                          width="16"
                          height="2"
                          rx="1"
                        />
                      }
                    }
                  }
                </svg>
                {{ t('portada.invitacion.disposiciones.' + d) }}
              </label>
            }
          </div>
        </fieldset>

        <veta-campo-imagen
          [etiqueta]="t('portada.invitacion.mini')"
          [pista]="t('medidas.mini')"
          [imagenId]="p().miniId"
          [weddingId]="web.weddingId()"
          [nombreBoda]="web.nombreBoda()"
          (cambio)="cambiarPortada({ miniId: $event })"
        />
        @if (p().miniId) {
          <fieldset class="vb__modos">
            <legend>{{ t('portada.invitacion.tamano') }}</legend>
            @for (tm of tamanos; track tm) {
              <label class="vb__modo">
                <input
                  type="radio"
                  name="tamano-mini"
                  [value]="tm"
                  [checked]="p().tamano === tm"
                  (change)="cambiarPortada({ tamano: tm })"
                />
                {{ t('portada.invitacion.tamanos.' + tm) }}
              </label>
            }
          </fieldset>
        }
        <label class="vb__casilla">
          <input
            type="checkbox"
            [checked]="p().cuentaAtras"
            (change)="cambiarPortada({ cuentaAtras: marcada($event) })"
          />
          {{ t('portada.invitacion.cuentaAtras') }}
        </label>
      }

      <veta-texto-boda cual="portada" />
    </section>

    <section *transloco="let t; prefix: 'veta.web'" class="vb">
      <h2>{{ t('fondo.titulo') }}</h2>
      <p class="vb__ayuda">{{ t('fondo.ayuda') }}</p>
      <veta-campo-imagen
        [etiqueta]="t('fondo.imagen')"
        [pista]="t('medidas.fondoWeb')"
        [imagenId]="f().imagenId"
        [weddingId]="web.weddingId()"
        [nombreBoda]="web.nombreBoda()"
        (cambio)="cambiarFondo({ imagenId: $event })"
      />
      @if (f().imagenId) {
        <fieldset class="vb__modos">
          <legend>{{ t('fondo.como') }}</legend>
          @for (m of modosFondo; track m) {
            <label class="vb__modo">
              <input
                type="radio"
                name="modo-fondo"
                [value]="m"
                [checked]="f().modo === m"
                (change)="cambiarFondo({ modo: m })"
              />
              {{ t('fondo.modo.' + m) }}
            </label>
          }
        </fieldset>
        <p class="vb__ayuda">{{ t('fondo.legible') }}</p>
      }
    </section>
  `,
  styleUrl: './web-boda.css',
})
export class PortadaBoda {
  protected readonly web = inject(WebBodaStore);
  private readonly boda = inject(BodaStore);
  /** Cómo pinta la plantilla de esta boda la portada, para decir qué medida necesita. */
  protected readonly hueco = computed(() => huecoDePortada(this.boda.boda()?.templateId));

  protected readonly modos: readonly ModoPortada[] = ['plantilla', 'invitacion'];
  protected readonly disposiciones = DISPOSICIONES;
  protected readonly tamanos = TAMANOS_MINI;
  protected readonly modosFondo: readonly ModoFondo[] = ['cubrir', 'mosaico'];
  protected readonly esquemas = ESQUEMAS;

  protected readonly p = computed(() => this.web.web().portada);
  protected readonly f = computed(() => this.web.web().fondo);

  protected cambiarPortada(cambio: Partial<PortadaVeta>): void {
    void this.web.cambiar((w) => ({ ...w, portada: { ...w.portada, ...cambio } }));
  }

  protected cambiarFondo(cambio: Partial<FondoVeta>): void {
    void this.web.cambiar((w) => ({ ...w, fondo: { ...w.fondo, ...cambio } }));
  }

  protected marcada(evento: Event): boolean {
    return (evento.target as HTMLInputElement).checked;
  }
}
