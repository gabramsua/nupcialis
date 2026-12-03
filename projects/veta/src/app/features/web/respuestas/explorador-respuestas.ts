import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';
import type { NpIconName } from '@nupcialis/design-system/icons/icon-name.generated';
import { NpModal } from '@nupcialis/design-system/components/modal/modal';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { descargarXlsx } from '@nupcialis/features/panel/invitados/exportar-xlsx';

import {
  CON_RESPUESTA,
  NO,
  SI,
  SIN_FILTROS,
  SIN_RESPUESTA,
  construirTabla,
  filtrar,
  normalizar,
  ordenar,
  resumir,
  type Columna,
  type Fila,
  type Filtros,
  type Orden,
  type Rol,
} from '../../../dominio/explorador';
import {
  fechaHora,
  hojaDeRespuestas,
  type RespuestaAbierta,
  type Textos,
} from '../../../dominio/respuestas';

const ICONO_DE_ROL: Readonly<Record<Rol, NpIconName>> = {
  nombre: 'user',
  asistencia: 'check-circle',
  menu: 'fork-knife',
  alergias: 'warning',
  autobus: 'bus',
  alojamiento: 'bed',
};

type Tono = 'neutro' | 'si' | 'no' | 'ojo';

interface Cifra {
  /** `personas`, `vienen`, `noVienen`, `autobus`, `alojamiento`, `alergias` o `menu:<opción>`. */
  readonly clave: string;
  readonly texto: string;
  readonly n: number;
  readonly icono: NpIconName;
  readonly tono: Tono;
  /** El filtro que pone. `null`: todas. */
  readonly filtro: { readonly id: string; readonly valores: readonly string[] } | null;
}

/**
 * Lo que ven los novios al abrir su enlace: **quién**, no solo cuántos.
 *
 * Arriba, un botón por grupo —vienen, no vienen, autobús, alojamiento y
 * alergias—, uno cada vez: no hay filtros que combinar (Gabriel,
 * 2026-12-03). Un buscador para encontrar a alguien. Debajo, la lista: tabla
 * con todas las preguntas en el ordenador, tarjetas en el móvil. Tocar un
 * nombre abre todas sus respuestas en un popup. En el resumen, cada número se
 * abre en los nombres que hay detrás.
 */
@Component({
  selector: 'veta-explorador-respuestas',
  imports: [TranslocoDirective, NpIcon, NgTemplateOutlet, NpModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="ex" *transloco="let t; prefix: 'veta.respuestas.ex'">
      <!--
        Botones, uno cada vez: quiénes vienen, quiénes no, quiénes van en
        autobús… Nada de combinar filtros (Gabriel, 2026-12-03): los novios no
        son expertos, y por eso piden a otros que les hagan la web.
      -->
      <div class="ex__cifras" role="group" [attr.aria-label]="t('cifras.aria')">
        @for (c of cifras(); track c.clave) {
          <button
            type="button"
            class="ex__cifra"
            [class]="'ex__cifra--' + c.tono"
            [attr.aria-pressed]="elegida() === c.clave"
            (click)="elegir(c.clave)"
          >
            <span class="ex__cifra-icono">
              <np-icon [name]="c.icono" [weight]="elegida() === c.clave ? 'fill' : 'regular'" />
            </span>
            <strong class="ex__cifra-n">{{ c.n }}</strong>
            <span class="ex__cifra-texto">{{ c.texto }}</span>
          </button>
        }
      </div>

      @if (repetidas() > 0) {
        <div class="ex__aviso" role="status">
          <np-icon name="users" />
          <p>
            {{
              t(filtros().soloUltima ? 'repetidas.contando' : 'repetidas.todas', { n: repetidas() })
            }}
            <button type="button" class="ex__enlace" (click)="alternarRepetidas()">
              {{ t(filtros().soloUltima ? 'repetidas.verTodas' : 'repetidas.soloUltima') }}
            </button>
          </p>
        </div>
      }

      <!-- Para encontrar a alguien por su nombre o por lo que contestó. -->
      <div class="ex__barra">
        <label class="ex__buscar">
          <np-icon name="magnifying-glass" />
          <span class="ex__oculto">{{ t('buscar.etiqueta') }}</span>
          <input
            type="search"
            enterkeyhint="search"
            autocomplete="off"
            [placeholder]="t('buscar.placeholder')"
            [value]="filtros().texto"
            (input)="buscar($any($event.target).value)"
          />
          @if (filtros().texto) {
            <button
              type="button"
              class="ex__limpiar-busqueda"
              [attr.aria-label]="t('buscar.borrar')"
              (click)="buscar('')"
            >
              <np-icon name="x" />
            </button>
          }
        </label>
      </div>

      <div class="ex__cuerpo">
        <div class="ex__resultado">
          <div class="ex__cabecera">
            <p class="ex__cuantos" aria-live="polite">
              @if (visibles().length === total()) {
                {{ t('cuantos.todos', { n: total() }) }}
              } @else {
                {{ t('cuantos.algunos', { n: visibles().length, total: total() }) }}
              }
            </p>
            <div class="ex__vistas" role="tablist" [attr.aria-label]="t('vista.aria')">
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="vista() === 'lista'"
                (click)="vista.set('lista')"
              >
                <np-icon name="list" />
                {{ t('vista.lista') }}
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="vista() === 'resumen'"
                (click)="vista.set('resumen')"
              >
                <np-icon name="chart-bar" />
                {{ t('vista.resumen') }}
              </button>
            </div>
          </div>

          <div class="ex__herramientas">
            @if (vista() === 'lista') {
              <label class="ex__orden">
                <span>{{ t('orden.etiqueta') }}</span>
                <select [value]="orden()" (change)="ordenarPor($any($event.target).value)">
                  <option value="nombre">{{ t('orden.nombre') }}</option>
                  <option value="recientes">{{ t('orden.recientes') }}</option>
                  <option value="antiguas">{{ t('orden.antiguas') }}</option>
                </select>
              </label>
            }
            <div class="ex__exportar">
              <button
                type="button"
                class="ex__boton"
                [disabled]="visibles().length === 0"
                (click)="copiar()"
              >
                <np-icon [name]="copiado() ? 'check' : 'copy'" />
                {{ copiado() ? t('copiar.hecho') : t('copiar.boton', { n: visibles().length }) }}
              </button>
              <button
                type="button"
                class="ex__boton"
                [disabled]="visibles().length === 0"
                (click)="excel()"
              >
                <np-icon name="download-simple" />
                {{ t('excel', { n: visibles().length }) }}
              </button>
            </div>
          </div>
          @if (sinExcel()) {
            <div class="ex__aviso ex__aviso--mal" role="alert">
              <np-icon name="warning" weight="fill" />
              <p>{{ t('sinExcel') }}</p>
            </div>
          }

          @if (visibles().length === 0) {
            <div class="ex__vacio">
              <np-icon name="magnifying-glass" />
              <p>{{ t('vacio') }}</p>
              <button type="button" class="ex__boton" (click)="limpiar()">
                {{ t('verTodos') }}
              </button>
            </div>
          } @else if (vista() === 'resumen') {
            <div class="ex__resumenes">
              @for (r of resumen(); track r.columna.id) {
                <section class="ex__res">
                  <h3>
                    <np-icon [name]="icono(r.columna)" />
                    {{ titulo(r.columna) }}
                  </h3>
                  @if (r.clase === 'opciones') {
                    @for (o of r.opciones; track o.valor) {
                      <details class="ex__res-op" [class.ex__res-op--cero]="o.filas.length === 0">
                        <summary>
                          <span class="ex__res-etiqueta">{{
                            etiquetaValor(r.columna, o.valor, o.etiqueta)
                          }}</span>
                          <span class="ex__res-barra" aria-hidden="true">
                            <span
                              [style.inline-size.%]="(o.filas.length / visibles().length) * 100"
                            ></span>
                          </span>
                          <strong class="ex__res-n">{{ o.filas.length }}</strong>
                          <np-icon class="ex__caret" name="caret-down" />
                        </summary>
                        @if (o.filas.length > 0) {
                          <ul class="ex__nombres">
                            @for (f of o.filas; track f.id) {
                              <li>
                                <button type="button" class="ex__persona" (click)="abierta.set(f)">
                                  {{ f.nombre || t('sinNombre') }}
                                </button>
                              </li>
                            }
                          </ul>
                        }
                      </details>
                    }
                    @if (r.sinContestar.length > 0) {
                      <details class="ex__res-op ex__res-op--sin">
                        <summary>
                          <span class="ex__res-etiqueta">{{ t('sinContestar') }}</span>
                          <span class="ex__res-barra" aria-hidden="true">
                            <span
                              [style.inline-size.%]="
                                (r.sinContestar.length / visibles().length) * 100
                              "
                            ></span>
                          </span>
                          <strong class="ex__res-n">{{ r.sinContestar.length }}</strong>
                          <np-icon class="ex__caret" name="caret-down" />
                        </summary>
                        <ul class="ex__nombres">
                          @for (f of r.sinContestar; track f.id) {
                            <li>{{ f.nombre || t('sinNombre') }}</li>
                          }
                        </ul>
                      </details>
                    }
                  } @else {
                    @if (r.suma !== null) {
                      <p class="ex__suma">{{ t('resumen.suma', { total: r.suma }) }}</p>
                    }
                    @if (r.entradas.length === 0) {
                      <p class="ex__nadie">{{ t('resumen.nadie') }}</p>
                    } @else {
                      <ul class="ex__entradas">
                        @for (e of r.entradas; track e.fila.id) {
                          <li>
                            <strong>{{ e.fila.nombre || t('sinNombre') }}</strong>
                            <span>{{ e.texto }}</span>
                          </li>
                        }
                      </ul>
                    }
                  }
                </section>
              }
            </div>
          } @else if (ancho()) {
            <div class="ex__tabla-marco" tabindex="0" [attr.aria-label]="t('tabla')">
              <table class="ex__tabla">
                <thead>
                  <tr>
                    <th scope="col">{{ t('columnas.nombre') }}</th>
                    @for (c of columnasTabla(); track c.id) {
                      <th scope="col" [title]="c.pregunta.label">{{ titulo(c) }}</th>
                    }
                    <th scope="col">{{ t('columnas.recibida') }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (f of visibles(); track f.id) {
                    <tr [class.ex__fila--no]="f.asiste === false">
                      <th scope="row">
                        <button type="button" class="ex__persona" (click)="abierta.set(f)">
                          {{ f.nombre || t('sinNombre') }}
                        </button>
                        @if (f.repeticiones > 1) {
                          <span class="ex__repetida">{{
                            t('repetida', { n: f.repeticiones })
                          }}</span>
                        }
                      </th>
                      @for (c of columnasTabla(); track c.id) {
                        <td [class]="'ex__celda ex__celda--' + (c.rol ?? c.clase)">
                          @switch (c.rol) {
                            @case ('asistencia') {
                              <ng-container *ngTemplateOutlet="estado; context: { $implicit: f }" />
                            }
                            @default {
                              @if (f.textos[c.id]; as texto) {
                                @if (c.pregunta.type === 'boolean') {
                                  <span class="ex__bool" [class.ex__bool--si]="esSi(f, c)">
                                    <np-icon [name]="esSi(f, c) ? 'check' : 'x'" />
                                    {{ texto }}
                                  </span>
                                } @else if (c.rol === 'alergias') {
                                  <span class="ex__alergia-celda">
                                    <np-icon name="warning" weight="fill" />
                                    {{ texto }}
                                  </span>
                                } @else {
                                  <span class="ex__texto-celda" [title]="texto">{{ texto }}</span>
                                }
                              } @else {
                                <span class="ex__guion" [attr.aria-label]="t('sinContestar')"
                                  >—</span
                                >
                              }
                            }
                          }
                        </td>
                      }
                      <td class="ex__celda ex__celda--fecha">{{ fecha(f.recibida) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <ul class="ex__tarjetas">
              @for (f of visibles(); track f.id) {
                <li class="ex__tarjeta" [class.ex__tarjeta--no]="f.asiste === false">
                  <div class="ex__tarjeta-cabecera">
                    <h3 class="ex__nombre">
                      <button type="button" class="ex__persona" (click)="abierta.set(f)">
                        {{ f.nombre || t('sinNombre') }}
                      </button>
                    </h3>
                    <ng-container *ngTemplateOutlet="estado; context: { $implicit: f }" />
                  </div>
                  @let chips = destacados(f);
                  @if (chips.length > 0) {
                    <ul class="ex__chips">
                      @for (chip of chips; track chip.texto) {
                        <li><np-icon [name]="chip.icono" />{{ chip.texto }}</li>
                      }
                    </ul>
                  }
                  @if (alergiasDe(f); as alergias) {
                    <p class="ex__alergia">
                      <np-icon name="warning" weight="fill" />
                      <span
                        ><strong>{{ t('alergias') }}</strong> {{ alergias }}</span
                      >
                    </p>
                  }
                  <!-- Lo demás que contestó (la canción, el mensaje…), a la vista. -->
                  @let otras = otrasRespuestas(f);
                  @if (otras.length > 0) {
                    <dl class="ex__otras">
                      @for (o of otras; track o.etiqueta) {
                        <div>
                          <dt>{{ o.etiqueta }}</dt>
                          <dd>{{ o.texto }}</dd>
                        </div>
                      }
                    </dl>
                  }
                  <p class="ex__recibida">
                    {{ t('recibidaEl', { fecha: fecha(f.recibida) }) }}
                    @if (f.repeticiones > 1) {
                      <span class="ex__repetida">{{ t('repetida', { n: f.repeticiones }) }}</span>
                    }
                  </p>
                </li>
              }
            </ul>
          }
        </div>
      </div>

      <!-- Todas las respuestas de una persona, de un vistazo. -->
      @if (abierta(); as f) {
        <np-modal [open]="true" [heading]="f.nombre || t('sinNombre')" (closed)="abierta.set(null)">
          <div class="ex__ficha">
            <ng-container *ngTemplateOutlet="estado; context: { $implicit: f }" />
            @if (f.repeticiones > 1) {
              <span class="ex__repetida">{{ t('repetida', { n: f.repeticiones }) }}</span>
            }
          </div>
          <dl class="ex__todas">
            @for (c of columnasTabla(); track c.id) {
              @if (c.rol !== 'asistencia') {
                <div [class.ex__todas-alergia]="c.rol === 'alergias' && f.textos[c.id]">
                  <dt>{{ c.pregunta.label }}</dt>
                  <dd>
                    @if (f.textos[c.id]; as texto) {
                      {{ texto }}
                    } @else {
                      <span class="ex__guion">{{ t('sinContestar') }}</span>
                    }
                  </dd>
                </div>
              }
            }
            <div>
              <dt>{{ t('columnas.recibida') }}</dt>
              <dd>{{ fecha(f.recibida) }}</dd>
            </div>
          </dl>
          <div np-modal-actions>
            <button type="button" class="ex__boton" (click)="abierta.set(null)">
              {{ t('cerrar') }}
            </button>
          </div>
        </np-modal>
      }

      <ng-template #estado let-f>
        @switch (f.asiste) {
          @case (true) {
            <span class="ex__estado ex__estado--si">
              <np-icon name="check-circle" weight="fill" />
              {{ t('estado.si') }}
            </span>
          }
          @case (false) {
            <span class="ex__estado ex__estado--no">
              <np-icon name="x-circle" weight="fill" />
              {{ t('estado.no') }}
            </span>
          }
        }
      </ng-template>
    </section>
  `,
  styleUrl: './explorador-respuestas.scss',
})
export class ExploradorRespuestas {
  private readonly transloco = inject(TranslocoService);
  private readonly documento = inject(DOCUMENT);

  readonly preguntas = input.required<readonly Pregunta[]>();
  readonly abiertas = input.required<readonly RespuestaAbierta[]>();
  readonly slug = input('');

  /** El botón elegido: uno cada vez. */
  protected readonly elegida = signal('personas');
  protected readonly texto = signal('');
  protected readonly soloUltima = signal(true);
  protected readonly orden = signal<Orden>('nombre');
  protected readonly vista = signal<'lista' | 'resumen'>('lista');
  /** La persona cuyas respuestas se ven en el popup. */
  protected readonly abierta = signal<Fila | null>(null);
  protected readonly copiado = signal(false);
  protected readonly sinExcel = signal(false);
  protected readonly ancho = signal(false);

  protected readonly tabla = computed(() =>
    construirTabla(this.preguntas(), this.abiertas(), this.textos()),
  );
  /** Personas: una por nombre si se cuenta solo la última. */
  private readonly personas = computed(() =>
    filtrar(this.tabla().filas, { ...SIN_FILTROS, soloUltima: this.soloUltima() }),
  );
  protected readonly total = computed(() => this.personas().length);

  /** El botón elegido, el buscador y las repetidas, juntos. */
  protected readonly filtros = computed((): Filtros => {
    const cifra = this.cifras().find((c) => c.clave === this.elegida());
    return {
      texto: this.texto(),
      soloUltima: this.soloUltima(),
      seleccion: cifra?.filtro ? { [cifra.filtro.id]: cifra.filtro.valores } : {},
    };
  });
  protected readonly visibles = computed(() =>
    ordenar(filtrar(this.tabla().filas, this.filtros()), this.orden()),
  );
  protected readonly repetidas = computed(
    () =>
      new Set(
        this.tabla()
          .filas.filter((f) => f.repeticiones > 1)
          .map((f) => normalizar(f.nombre)),
      ).size,
  );

  protected readonly columnasTabla = computed(() =>
    this.tabla().columnas.filter((c) => c.rol !== 'nombre'),
  );

  protected readonly resumen = computed(() => resumir(this.tabla().columnas, this.visibles()));

  protected readonly cifras = computed((): readonly Cifra[] => {
    const { porRol } = this.tabla();
    const personas = this.personas();
    const contar = (c: Columna, valor: string) =>
      personas.filter((f) => (f.valores[c.id] ?? []).includes(valor)).length;
    const cifra = (
      clave: string,
      icono: NpIconName,
      tono: Tono,
      columna: Columna | undefined,
      valor: string,
      texto = this.t(`cifras.${clave}`),
    ): Cifra[] =>
      columna
        ? [
            {
              clave,
              texto,
              n: contar(columna, valor),
              icono,
              tono,
              filtro: { id: columna.id, valores: [valor] },
            },
          ]
        : [];
    return [
      {
        clave: 'personas',
        texto: this.t('cifras.personas'),
        n: personas.length,
        icono: 'users',
        tono: 'neutro',
        filtro: null,
      },
      ...cifra('vienen', 'check-circle', 'si', porRol.asistencia, SI),
      ...cifra('noVienen', 'x-circle', 'no', porRol.asistencia, NO),
      ...cifra('autobus', 'bus', 'neutro', porRol.autobus, SI),
      ...cifra('alojamiento', 'bed', 'neutro', porRol.alojamiento, SI),
      ...cifra('alergias', 'warning', 'ojo', porRol.alergias, CON_RESPUESTA),
    ];
  });

  constructor() {
    const ventana = this.documento.defaultView;
    const consulta = ventana?.matchMedia?.('(min-width: 60rem)');
    if (consulta) {
      this.ancho.set(consulta.matches);
      const cambio = (e: MediaQueryListEvent) => this.ancho.set(e.matches);
      consulta.addEventListener('change', cambio);
      inject(DestroyRef).onDestroy(() => consulta.removeEventListener('change', cambio));
    }
  }

  // ── Acciones ──────────────────────────────────────────────────────────────

  protected buscar(texto: string): void {
    this.texto.set(texto);
  }

  /** Elige un botón; pulsarlo otra vez vuelve a «todas». */
  protected elegir(clave: string): void {
    this.elegida.set(this.elegida() === clave ? 'personas' : clave);
    this.vista.set('lista');
  }

  protected limpiar(): void {
    this.elegida.set('personas');
    this.texto.set('');
  }

  protected alternarRepetidas(): void {
    this.soloUltima.update((v) => !v);
  }

  protected ordenarPor(valor: string): void {
    if (valor === 'nombre' || valor === 'recientes' || valor === 'antiguas') this.orden.set(valor);
  }

  protected async copiar(): Promise<void> {
    const nombres = this.visibles()
      .map((f) => f.nombre || this.t('sinNombre'))
      .join('\n');
    try {
      await navigator.clipboard.writeText(nombres);
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2500);
    } catch {
      // Sin portapapeles (navegador antiguo o sin permiso): no se marca.
    }
  }

  protected async excel(): Promise<void> {
    const ids = new Set(this.visibles().map((f) => f.id));
    const orden = this.visibles().map((f) => f.id);
    const abiertas = this.abiertas()
      .filter((a) => ids.has(a.id))
      .sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id));
    const hoja = hojaDeRespuestas(this.preguntas(), abiertas, this.textos(), this.t('hoja'));
    this.sinExcel.set(!(await descargarXlsx([hoja], `respuestas-${this.slug() || 'boda'}.xlsx`)));
  }

  // ── Para la plantilla ─────────────────────────────────────────────────────

  protected icono(c: Columna): NpIconName {
    if (c.rol) return ICONO_DE_ROL[c.rol];
    return c.clase === 'opciones' ? 'list-checks' : 'chat-circle-text';
  }

  /** El nombre corto de la columna: «Autobús» en vez de «¿Necesitas autobús?». */
  protected titulo(c: Columna): string {
    return c.rol && c.rol !== 'nombre' ? this.t(`columnas.${c.rol}`) : c.pregunta.label;
  }

  /** «Viene» en vez de «Sí» para la asistencia; «Sin contestar» para el vacío. */
  protected etiquetaValor(c: Columna, valor: string, etiqueta: string): string {
    if (valor === SIN_RESPUESTA)
      return this.t(c.rol === 'alergias' ? 'sinAlergias' : 'sinContestar');
    if (valor === CON_RESPUESTA)
      return this.t(c.rol === 'alergias' ? 'conAlergias' : 'conRespuesta');
    if (c.rol === 'asistencia') return this.t(valor === SI ? 'estado.si' : 'estado.no');
    return etiqueta;
  }

  protected esSi(f: Fila, c: Columna): boolean {
    return (f.valores[c.id] ?? []).includes(SI);
  }

  /** Lo que se ve de un vistazo en la tarjeta: menú, autobús, alojamiento y opciones. */
  protected destacados(f: Fila): readonly { icono: NpIconName; texto: string }[] {
    if (f.asiste === false) return [];
    return this.columnasTabla().flatMap((c) => {
      const texto = f.textos[c.id];
      if (!texto || c.rol === 'asistencia' || c.clase !== 'opciones') return [];
      if (c.pregunta.type === 'boolean') {
        if (!this.esSi(f, c)) return [];
        return [{ icono: this.icono(c), texto: this.titulo(c) }];
      }
      return [{ icono: this.icono(c), texto: c.rol ? texto : `${this.titulo(c)}: ${texto}` }];
    });
  }

  /**
   * Las respuestas de texto que no van ya en la tarjeta (ni el nombre, ni las
   * alergias, ni las de opciones, que salen como etiquetas).
   */
  protected otrasRespuestas(f: Fila): readonly { etiqueta: string; texto: string }[] {
    return this.columnasTabla()
      .filter((c) => c.clase === 'texto' && c.rol !== 'alergias' && f.textos[c.id])
      .map((c) => ({ etiqueta: c.pregunta.label, texto: f.textos[c.id] ?? '' }));
  }

  protected alergiasDe(f: Fila): string {
    const c = this.tabla().porRol.alergias;
    return c ? (f.textos[c.id] ?? '') : '';
  }

  protected fecha(d: Date | null): string {
    return d ? fechaHora(d) : '';
  }

  private t(clave: string, params?: Record<string, unknown>): string {
    return this.transloco.translate(`veta.respuestas.ex.${clave}`, params);
  }

  private textos(): Textos {
    const t = (k: string) => this.transloco.translate(`veta.respuestas.${k}`);
    return { si: t('si'), no: t('no'), recibida: t('recibida') };
  }
}
