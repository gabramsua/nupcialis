import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '../../../design-system/icons/icon';
import { OPCIONES_WEB } from '../secciones/opciones-web';
import { sanearAutobuses, type RutaAutobus, type SentidoAutobus } from './autobuses';

/**
 * Los autobuses, como los ve el invitado (D-63).
 *
 * Es información, no una reserva: de dónde sale, a qué hora y adónde va. Las
 * de ida y las de vuelta van en dos bloques con su título —quien sale de la
 * boda a las tres de la madrugada busca «vuelta», no una lista mezclada— y la
 * hora va en grande: es lo que de verdad se mira desde el móvil en la puerta.
 *
 * Salida y destino llevan su palabra delante y no solo una flecha: el color
 * y los iconos no informan por sí solos (§9.1).
 */
@Component({
  selector: 'np-autobuses-publicos',
  imports: [TranslocoDirective, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (rutas().length === 0) {
        <p class="bus__nada">{{ t('publico.autobuses.pronto') }}</p>
      } @else if (enFila) {
        <!-- Una ficha por autobús: sentido a la izquierda y hora a la derecha; salida y destino igual. -->
        <ul class="bus bus--fila">
          @for (grupo of grupos(); track grupo.sentido) {
            @for (ruta of grupo.rutas; track ruta.id) {
              <li class="bus__ruta">
                <p class="bus__cabeza">
                  <span class="bus__sentido">
                    <np-icon name="bus" />
                    {{ t('publico.autobuses.' + grupo.sentido) }}
                  </span>
                  <span class="bus__hora">
                    <np-icon name="clock" />
                    @if (ruta.hora) {
                      <strong>{{ t('publico.autobuses.hora', { hora: ruta.hora }) }}</strong>
                    } @else {
                      <span>{{ t('publico.autobuses.sinHora') }}</span>
                    }
                  </span>
                </p>
                @if (ruta.nombre) {
                  <p class="bus__nombre">{{ ruta.nombre }}</p>
                }
                <p class="bus__trayecto bus__trayecto--lados">
                  <span>
                    <small>{{ t('publico.autobuses.sale') }}</small>
                    {{ ruta.salida }}
                  </span>
                  <span>
                    <small>{{ t('publico.autobuses.va') }}</small>
                    {{ ruta.destino }}
                  </span>
                </p>
                @if (ruta.nota) {
                  <p class="bus__nota bus__nota--aparte">{{ ruta.nota }}</p>
                }
              </li>
            }
          }
        </ul>
      } @else {
        @for (grupo of grupos(); track grupo.sentido) {
          <section class="bus__grupo">
            <h3 class="bus__titulo">
              <np-icon name="bus" />
              {{ t('publico.autobuses.' + grupo.sentido) }}
            </h3>
            <ul class="bus">
              @for (ruta of grupo.rutas; track ruta.id) {
                <li class="bus__ruta">
                  <p class="bus__hora">
                    <np-icon name="clock" />
                    @if (ruta.hora) {
                      <strong>{{ t('publico.autobuses.hora', { hora: ruta.hora }) }}</strong>
                    } @else {
                      <span>{{ t('publico.autobuses.sinHora') }}</span>
                    }
                  </p>
                  @if (ruta.nombre) {
                    <p class="bus__nombre">{{ ruta.nombre }}</p>
                  }
                  <p class="bus__trayecto">
                    <span>
                      <small>{{ t('publico.autobuses.sale') }}</small>
                      {{ ruta.salida }}
                    </span>
                    <span>
                      <small>{{ t('publico.autobuses.va') }}</small>
                      {{ ruta.destino }}
                    </span>
                  </p>
                  @if (ruta.nota) {
                    <p class="bus__nota">{{ ruta.nota }}</p>
                  }
                </li>
              }
            </ul>
          </section>
        }
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: block;
    }
    .bus__grupo + .bus__grupo {
      margin-block-start: var(--np-space-4);
    }
    .bus__titulo {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      margin: 0 0 var(--np-space-2);
      font-size: 1rem;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .bus {
      display: flex;
      flex-direction: column;
      gap: var(--np-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .bus__ruta {
      display: flex;
      flex-direction: column;
      gap: var(--np-space-1);
      padding-block-end: var(--np-space-3);
      border-block-end: 1px solid color-mix(in srgb, currentColor 20%, transparent);
    }
    .bus__ruta p {
      margin: 0;
    }
    .bus__hora {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      font-size: 1.25rem;
    }
    .bus__nombre {
      font-weight: var(--np-weight-medium);
    }
    .bus__trayecto {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-1) var(--np-space-4);
    }
    .bus__trayecto span {
      display: flex;
      flex-direction: column;
    }
    .bus__trayecto small {
      font-size: var(--np-text-xs);
      letter-spacing: 0.06em;
      text-transform: uppercase;
      opacity: 0.75;
    }
    .bus__nota {
      font-size: var(--np-text-sm);
      opacity: 0.9;
    }
    /* En fila (Veta): todo alineado en una línea, a la altura del texto, y la
       ficha entera a la izquierda aunque la plantilla centre la sección. */
    .bus--fila {
      text-align: start;
    }
    .bus__cabeza {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-1) var(--np-space-4);
      font-size: 1.125rem;
    }
    .bus__sentido {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-2);
      font-weight: var(--np-weight-semibold);
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    /* El reloj y la hora, a la derecha: alineados con el destino de debajo. */
    .bus__cabeza .bus__hora {
      margin-inline-start: auto;
      font-size: inherit;
    }
    /* Dos columnas: la salida a un lado y el destino al otro, aunque sean largos. */
    .bus__trayecto--lados {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: var(--np-space-4);
    }
    .bus__trayecto--lados span:last-child {
      align-items: flex-end;
      text-align: end;
    }
    .bus__nota--aparte {
      margin-block-start: var(--np-space-2);
    }
  `,
})
export class NpAutobusesPublicos {
  /** La forma de Veta (ver opciones-web.ts). */
  protected readonly enFila = inject(OPCIONES_WEB).autobusesEnFila === true;

  readonly autobuses = input<readonly RutaAutobus[] | null>(null);

  /** Se vuelve a sanear aquí, como las demás listas públicas: lo que llega no se da por bueno. */
  protected readonly rutas = computed(() => sanearAutobuses(this.autobuses() ?? []));

  protected readonly grupos = computed(() =>
    (['ida', 'vuelta'] as const satisfies readonly SentidoAutobus[])
      .map((sentido) => ({
        sentido,
        rutas: this.rutas().filter((ruta) => ruta.sentido === sentido),
      }))
      .filter((grupo) => grupo.rutas.length > 0),
  );
}
