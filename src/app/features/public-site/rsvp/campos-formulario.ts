import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '../../../design-system/icons/icon';
import type { FalloPregunta, Pregunta, Respuestas } from '../../../core/rsvp/rsvp-gateway';

/**
 * Lo que ha tocado el invitado. Se emite la **intención** y no el valor
 * resultante: con dos casillas marcadas seguidas, calcular la lista aquí con
 * las respuestas de la entrada (que llegan en el siguiente ciclo) perdería la
 * primera. Quien guarda las respuestas lo aplica con `aplicarCambio`.
 */
export type CambioDeRespuesta =
  | {
      readonly questionId: string;
      /** `undefined` borra la respuesta: una opcional en blanco no ocupa sitio. */
      readonly valor: unknown;
    }
  | { readonly questionId: string; readonly alternar: string };

/** Aplica un cambio sobre las respuestas de verdad, las más recientes. */
export function aplicarCambio(
  respuestas: Readonly<Record<string, unknown>>,
  cambio: CambioDeRespuesta,
): Record<string, unknown> {
  if ('alternar' in cambio) {
    const previas = respuestas[cambio.questionId];
    const lista = Array.isArray(previas) ? previas.map(String) : [];
    const siguiente = lista.includes(cambio.alternar)
      ? lista.filter((v) => v !== cambio.alternar)
      : [...lista, cambio.alternar];
    return { ...respuestas, [cambio.questionId]: siguiente.length === 0 ? undefined : siguiente };
  }
  return { ...respuestas, [cambio.questionId]: cambio.valor };
}

/**
 * Las preguntas del formulario de confirmación, pintadas: un bloque por
 * pregunta, el sí y el no como dos botones grandes, y el fallo pegado a su
 * pregunta.
 *
 * Salió de `Confirmar` para que lo usen los dos formularios que hay: el de
 * Nupcialis, con el invitado identificado, y el abierto y cifrado de Veta
 * (`projects/veta`). Solo pinta y avisa de los cambios: qué se enseña
 * (visibilidad condicional), qué falta y qué se envía lo decide quien lo usa.
 */
@Component({
  selector: 'np-campos-formulario',
  imports: [TranslocoDirective, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @for (p of preguntas(); track p.id) {
        <fieldset class="cf__campo" [class.cf__campo--mal]="falloDe(p.id) !== null">
          <legend>
            {{ p.label }}
            @if (p.required) {
              <span class="cf__obligatoria" [attr.aria-label]="t('publico.confirmar.obligatoria')"
                >*</span
              >
            }
          </legend>

          @if (p.helpText) {
            <p class="cf__pista" [id]="'pista-' + p.id">{{ p.helpText }}</p>
          }

          @switch (p.type) {
            @case ('boolean') {
              <div class="cf__sino">
                <button
                  type="button"
                  class="cf__opcion cf__opcion--si"
                  [class.cf__opcion--puesta]="valor(p.id) === true"
                  [attr.aria-pressed]="valor(p.id) === true"
                  (click)="ponerValor(p.id, true)"
                >
                  <np-icon
                    name="check-circle"
                    [weight]="valor(p.id) === true ? 'fill' : 'regular'"
                  />
                  {{ t('publico.confirmar.si') }}
                </button>
                <button
                  type="button"
                  class="cf__opcion cf__opcion--no"
                  [class.cf__opcion--puesta]="valor(p.id) === false"
                  [attr.aria-pressed]="valor(p.id) === false"
                  (click)="ponerValor(p.id, false)"
                >
                  <np-icon name="x-circle" [weight]="valor(p.id) === false ? 'fill' : 'regular'" />
                  {{ t('publico.confirmar.no') }}
                </button>
              </div>
            }

            @case ('select') {
              <select
                [attr.aria-describedby]="p.helpText ? 'pista-' + p.id : null"
                (change)="ponerTexto(p.id, $event)"
              >
                <option value="" [selected]="valor(p.id) === undefined">
                  {{ t('publico.confirmar.elige') }}
                </option>
                @for (o of p.options; track o.value) {
                  <option [value]="o.value" [selected]="valor(p.id) === o.value">
                    {{ o.label }}
                  </option>
                }
              </select>
            }

            @case ('radio') {
              <div class="cf__lista">
                @for (o of p.options; track o.value) {
                  <label class="cf__marca">
                    <input
                      type="radio"
                      [name]="p.id"
                      [value]="o.value"
                      [checked]="valor(p.id) === o.value"
                      (change)="ponerValor(p.id, o.value)"
                    />
                    <span>{{ o.label }}</span>
                  </label>
                }
              </div>
            }

            @case ('checkbox') {
              <div class="cf__lista">
                @for (o of p.options; track o.value) {
                  <label class="cf__marca">
                    <input
                      type="checkbox"
                      [value]="o.value"
                      [checked]="marcada(p.id, o.value)"
                      (change)="alternar(p.id, o.value)"
                    />
                    <span>{{ o.label }}</span>
                  </label>
                }
              </div>
            }

            @case ('textarea') {
              <textarea
                rows="4"
                [value]="comoCadena(p.id)"
                [attr.aria-describedby]="p.helpText ? 'pista-' + p.id : null"
                (input)="ponerTexto(p.id, $event)"
              ></textarea>
            }

            @case ('number') {
              <input
                type="number"
                inputmode="numeric"
                [value]="comoCadena(p.id)"
                (input)="ponerTexto(p.id, $event)"
              />
            }

            @case ('date') {
              <input type="date" [value]="comoCadena(p.id)" (input)="ponerTexto(p.id, $event)" />
            }

            @default {
              <input
                type="text"
                [value]="comoCadena(p.id)"
                [attr.aria-describedby]="p.helpText ? 'pista-' + p.id : null"
                (input)="ponerTexto(p.id, $event)"
              />
            }
          }

          @if (falloDe(p.id); as motivo) {
            <p class="cf__mal" role="alert">
              {{ t('publico.confirmar.fallo.' + motivo) }}
            </p>
          }
        </fieldset>
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--np-space-5);
    }
    /* El sí y el no, dos botones grandes: es la pregunta que contesta todo el
       mundo y la que más se toca con el pulgar. */
    .cf__campo {
      display: flex;
      flex-direction: column;
      gap: var(--np-space-2);
      margin: 0;
      padding: 0;
      border: 0;
    }
    .cf__campo legend {
      padding: 0;
      font-size: var(--np-text-base);
      font-weight: var(--np-weight-medium);
    }
    .cf__obligatoria {
      color: var(--np-declined-fg);
    }
    .cf__pista {
      margin: 0;
      font-size: var(--np-text-sm);
      opacity: 0.75;
    }
    input,
    select,
    textarea {
      inline-size: 100%;
      min-block-size: var(--np-tap-target);
      padding: var(--np-space-2) var(--np-space-3);
      border: 1px solid currentColor;
      border-radius: var(--np-radius-md);
      background: var(--np-marca-surface, var(--np-surface-surface));
      color: inherit;
      font: inherit;
      /* 16 px o más: por debajo, Safari en iOS hace zoom al enfocar. */
      font-size: 1rem;
    }
    textarea {
      min-block-size: 6rem;
      resize: vertical;
    }
    .cf__sino {
      display: flex;
      gap: var(--np-space-3);
    }
    .cf__opcion {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--np-space-2);
      min-block-size: 3.25rem;
      border: 2px solid currentColor;
      border-radius: var(--np-radius-md);
      background: transparent;
      color: inherit;
      font: inherit;
      font-weight: var(--np-weight-medium);
      cursor: pointer;
    }
    .cf__opcion--si.cf__opcion--puesta {
      background: var(--np-confirmed-bg);
      color: var(--np-confirmed-fg);
    }
    .cf__opcion--no.cf__opcion--puesta {
      background: var(--np-declined-bg);
      color: var(--np-declined-fg);
    }
    .cf__lista {
      display: flex;
      flex-direction: column;
      gap: var(--np-space-1);
    }
    .cf__marca {
      display: flex;
      align-items: center;
      gap: var(--np-space-3);
      min-block-size: var(--np-tap-target);
      font-size: var(--np-text-base);
    }
    .cf__marca input {
      flex: none;
      inline-size: 1.25rem;
      min-block-size: 1.25rem;
      block-size: 1.25rem;
    }
    .cf__campo--mal legend {
      color: var(--np-declined-fg);
    }
    .cf__mal {
      margin: 0;
      color: var(--np-declined-fg);
      font-size: var(--np-text-sm);
      font-weight: var(--np-weight-medium);
    }
  `,
})
export class NpCamposFormulario {
  /** Las que se enseñan ahora (ya filtradas por la visibilidad condicional). */
  readonly preguntas = input.required<readonly Pregunta[]>();
  readonly respuestas = input.required<Respuestas>();
  readonly fallos = input<ReadonlyMap<string, FalloPregunta['motivo']>>(new Map());

  readonly poner = output<CambioDeRespuesta>();

  protected falloDe(questionId: string): FalloPregunta['motivo'] | null {
    return this.fallos().get(questionId) ?? null;
  }

  protected valor(questionId: string): unknown {
    return this.respuestas()[questionId];
  }

  protected comoCadena(questionId: string): string {
    const valor = this.valor(questionId);
    return valor === undefined || valor === null ? '' : String(valor);
  }

  protected marcada(questionId: string, opcion: string): boolean {
    const valor = this.valor(questionId);
    return Array.isArray(valor) && valor.includes(opcion);
  }

  protected ponerValor(questionId: string, valor: unknown): void {
    this.poner.emit({ questionId, valor });
  }

  protected ponerTexto(questionId: string, evento: Event): void {
    const destino = evento.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    // Vaciar un campo borra la respuesta en vez de guardar una cadena vacía.
    this.ponerValor(questionId, destino.value === '' ? undefined : destino.value);
  }

  protected alternar(questionId: string, opcion: string): void {
    this.poner.emit({ questionId, alternar: opcion });
  }
}
