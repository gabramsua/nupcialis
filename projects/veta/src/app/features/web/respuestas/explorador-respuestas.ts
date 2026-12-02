import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';
import type { NpIconName } from '@nupcialis/design-system/icons/icon-name.generated';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { descargarXlsx } from '@nupcialis/features/panel/invitados/exportar-xlsx';

import {
  CON_RESPUESTA,
  NO,
  SI,
  SIN_FILTROS,
  SIN_RESPUESTA,
  alternar,
  atajo,
  atajoPuesto,
  construirTabla,
  cuantosFiltros,
  facetas,
  filtrar,
  normalizar,
  ordenar,
  resumir,
  type Columna,
  type Faceta,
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
  readonly clave: 'personas' | 'vienen' | 'noVienen' | 'autobus' | 'alojamiento' | 'alergias';
  readonly n: number;
  readonly icono: NpIconName;
  readonly tono: Tono;
  /** El filtro que pone al pulsarla. `null`: quita todos. */
  readonly filtro: { readonly id: string; readonly valores: readonly string[] } | null;
}

/**
 * Lo que ven los novios al abrir su enlace: **quién**, no solo cuántos.
 *
 * Arriba, las cifras que importan (vienen, no vienen, autobús, alergias) y
 * cada una es un atajo que filtra la lista. Debajo, un buscador que mira todas
 * las respuestas, filtros por cualquier pregunta con lo que quedaría al
 * elegir cada opción, y la lista de personas. En el resumen, cada número se
 * abre en los nombres que hay detrás.
 *
 * En el móvil los filtros se abren en una hoja a pantalla completa; en el
 * ordenador van a la izquierda, siempre a la vista, y la lista es una tabla
 * con todas las preguntas.
 */
@Component({
  selector: 'veta-explorador-respuestas',
  imports: [TranslocoDirective, NpIcon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'hoja.set(false)' },
  template: `
    <section class="ex" *transloco="let t; prefix: 'veta.respuestas.ex'">
      <!-- Las cifras: cada una filtra la lista. -->
      <div class="ex__cifras" role="group" [attr.aria-label]="t('cifras.aria')">
        @for (c of cifras(); track c.clave) {
          <button
            type="button"
            class="ex__cifra"
            [class]="'ex__cifra--' + c.tono"
            [attr.aria-pressed]="cifraPuesta(c)"
            (click)="pulsarCifra(c)"
          >
            <span class="ex__cifra-icono">
              <np-icon [name]="c.icono" [weight]="cifraPuesta(c) ? 'fill' : 'regular'" />
            </span>
            <strong class="ex__cifra-n">{{ c.n }}</strong>
            <span class="ex__cifra-texto">{{ t('cifras.' + c.clave, { n: c.n }) }}</span>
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

      <!-- Buscador y botón de filtros (este, solo en el móvil). -->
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
        @if (!ancho()) {
          <button type="button" class="ex__boton ex__boton--filtros" (click)="hoja.set(true)">
            <np-icon name="sliders-horizontal" />
            {{ t('filtros.abrir') }}
            @if (nFiltros() > 0) {
              <span class="ex__insignia">{{ nFiltros() }}</span>
            }
          </button>
        }
      </div>

      <!-- Los filtros puestos, para quitarlos de uno en uno. -->
      @if (puestos().length > 0) {
        <ul class="ex__puestos" [attr.aria-label]="t('filtros.puestos')">
          @for (p of puestos(); track p.id + p.valor) {
            <li>
              <button
                type="button"
                class="ex__puesto"
                [attr.aria-label]="t('filtros.quitarUno', { filtro: p.texto })"
                (click)="quitar(p.id, p.valor)"
              >
                {{ p.texto }}
                <np-icon name="x" />
              </button>
            </li>
          }
          <li>
            <button type="button" class="ex__enlace" (click)="limpiar()">
              {{ t('filtros.quitarTodos') }}
            </button>
          </li>
        </ul>
      }

      <div class="ex__cuerpo">
        <!-- Filtros: columna en el ordenador, hoja en el móvil. -->
        @if (ancho() || hoja()) {
          <aside
            class="ex__filtros"
            [class.ex__filtros--hoja]="!ancho()"
            [attr.role]="ancho() ? null : 'dialog'"
            [attr.aria-modal]="ancho() ? null : 'true'"
            [attr.aria-label]="t('filtros.titulo')"
          >
            <header class="ex__filtros-cabecera">
              <h2>{{ t('filtros.titulo') }}</h2>
              @if (nFiltros() > 0) {
                <button type="button" class="ex__enlace" (click)="limpiar()">
                  {{ t('filtros.quitarTodos') }}
                </button>
              }
              @if (!ancho()) {
                <button
                  type="button"
                  class="ex__cerrar"
                  [attr.aria-label]="t('filtros.cerrar')"
                  (click)="hoja.set(false)"
                >
                  <np-icon name="x" />
                </button>
              }
            </header>
            <div class="ex__grupos">
              @for (g of grupos(); track g.columna.id) {
                <fieldset class="ex__grupo">
                  <legend>
                    <np-icon [name]="icono(g.columna)" />
                    {{ titulo(g.columna) }}
                  </legend>
                  @for (f of g.facetas; track f.valor) {
                    <label class="ex__opcion" [class.ex__opcion--cero]="f.n === 0 && !f.elegida">
                      <input
                        type="checkbox"
                        [checked]="f.elegida"
                        (change)="alternarValor(g.columna.id, f.valor)"
                      />
                      <span class="ex__opcion-texto">{{ etiqueta(g.columna, f) }}</span>
                      <span class="ex__n">{{ f.n }}</span>
                    </label>
                  }
                </fieldset>
              }
            </div>
            @if (!ancho()) {
              <footer class="ex__filtros-pie">
                <button type="button" class="ex__boton ex__boton--lleno" (click)="hoja.set(false)">
                  {{ t('filtros.ver', { n: visibles().length }) }}
                </button>
              </footer>
            }
          </aside>
        }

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
                {{ t('filtros.quitarTodos') }}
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
                              <li>{{ f.nombre || t('sinNombre') }}</li>
                            }
                          </ul>
                          <button
                            type="button"
                            class="ex__enlace"
                            (click)="verEnLista(r.columna.id, o.valor)"
                          >
                            {{ t('resumen.verEnLista') }}
                          </button>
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
                        {{ f.nombre || t('sinNombre') }}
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
                    <h3 class="ex__nombre">{{ f.nombre || t('sinNombre') }}</h3>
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
                  <details class="ex__mas">
                    <summary>
                      {{ t('verTodo') }}
                      <np-icon class="ex__caret" name="caret-down" />
                    </summary>
                    <dl>
                      @for (c of columnasTabla(); track c.id) {
                        @if (f.textos[c.id]; as texto) {
                          <div>
                            <dt>{{ c.pregunta.label }}</dt>
                            <dd>{{ texto }}</dd>
                          </div>
                        }
                      }
                      <div>
                        <dt>{{ t('columnas.recibida') }}</dt>
                        <dd>{{ fecha(f.recibida) }}</dd>
                      </div>
                    </dl>
                    @if (f.repeticiones > 1) {
                      <p class="ex__repetida">{{ t('repetida', { n: f.repeticiones }) }}</p>
                    }
                  </details>
                </li>
              }
            </ul>
          }
        </div>
      </div>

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

  protected readonly filtros = signal<Filtros>(SIN_FILTROS);
  protected readonly orden = signal<Orden>('nombre');
  protected readonly vista = signal<'lista' | 'resumen'>('lista');
  protected readonly hoja = signal(false);
  protected readonly copiado = signal(false);
  protected readonly sinExcel = signal(false);
  protected readonly ancho = signal(false);

  protected readonly tabla = computed(() =>
    construirTabla(this.preguntas(), this.abiertas(), this.textos()),
  );
  /** Personas: una por nombre si se cuenta solo la última. */
  private readonly personas = computed(() =>
    filtrar(this.tabla().filas, { ...SIN_FILTROS, soloUltima: this.filtros().soloUltima }),
  );
  protected readonly total = computed(() => this.personas().length);
  protected readonly visibles = computed(() =>
    ordenar(filtrar(this.tabla().filas, this.filtros()), this.orden()),
  );
  protected readonly nFiltros = computed(() => cuantosFiltros(this.filtros()));
  protected readonly repetidas = computed(
    () =>
      new Set(
        this.tabla()
          .filas.filter((f) => f.repeticiones > 1)
          .map((f) => normalizar(f.nombre)),
      ).size,
  );

  /** Las columnas que se filtran: todas menos el nombre, que va por el buscador. */
  protected readonly grupos = computed(() => {
    const textos = this.textosDeFiltro();
    return this.tabla()
      .columnas.filter((c) => c.rol !== 'nombre')
      .map((columna) => ({
        columna,
        facetas: facetas(columna, this.tabla().filas, this.filtros(), textos),
      }));
  });

  protected readonly columnasTabla = computed(() =>
    this.tabla().columnas.filter((c) => c.rol !== 'nombre'),
  );

  protected readonly resumen = computed(() => resumir(this.tabla().columnas, this.visibles()));

  protected readonly cifras = computed((): readonly Cifra[] => {
    const { porRol } = this.tabla();
    const personas = this.personas();
    const lista: Cifra[] = [
      { clave: 'personas', n: personas.length, icono: 'users', tono: 'neutro', filtro: null },
    ];
    const contar = (c: Columna, valor: string) =>
      personas.filter((f) => (f.valores[c.id] ?? []).includes(valor)).length;
    if (porRol.asistencia) {
      const id = porRol.asistencia.id;
      lista.push(
        {
          clave: 'vienen',
          n: contar(porRol.asistencia, SI),
          icono: 'check-circle',
          tono: 'si',
          filtro: { id, valores: [SI] },
        },
        {
          clave: 'noVienen',
          n: contar(porRol.asistencia, NO),
          icono: 'x-circle',
          tono: 'no',
          filtro: { id, valores: [NO] },
        },
      );
    }
    if (porRol.autobus) {
      lista.push({
        clave: 'autobus',
        n: contar(porRol.autobus, SI),
        icono: 'bus',
        tono: 'neutro',
        filtro: { id: porRol.autobus.id, valores: [SI] },
      });
    }
    if (porRol.alojamiento) {
      lista.push({
        clave: 'alojamiento',
        n: contar(porRol.alojamiento, SI),
        icono: 'bed',
        tono: 'neutro',
        filtro: { id: porRol.alojamiento.id, valores: [SI] },
      });
    }
    if (porRol.alergias) {
      lista.push({
        clave: 'alergias',
        n: contar(porRol.alergias, CON_RESPUESTA),
        icono: 'warning',
        tono: 'ojo',
        filtro: { id: porRol.alergias.id, valores: [CON_RESPUESTA] },
      });
    }
    return lista;
  });

  /** Los filtros puestos, con su texto: «Menú: Vegano». */
  protected readonly puestos = computed(() => {
    const columnas = this.tabla().columnas;
    return Object.entries(this.filtros().seleccion).flatMap(([id, valores]) => {
      const c = columnas.find((x) => x.id === id);
      if (!c) return [];
      return valores.map((valor) => ({
        id,
        valor,
        texto: `${this.titulo(c)}: ${this.etiquetaValor(c, valor, c.opciones.find((o) => o.valor === valor)?.etiqueta ?? valor)}`,
      }));
    });
  });

  constructor() {
    const ventana = this.documento.defaultView;
    const consulta = ventana?.matchMedia?.('(min-width: 60rem)');
    if (consulta) {
      this.ancho.set(consulta.matches);
      const cambio = (e: MediaQueryListEvent) => {
        this.ancho.set(e.matches);
        if (e.matches) this.hoja.set(false);
      };
      consulta.addEventListener('change', cambio);
      inject(DestroyRef).onDestroy(() => consulta.removeEventListener('change', cambio));
    }
    // Con la hoja de filtros abierta, la página de detrás no se mueve.
    effect(() => {
      this.documento.body.style.overflow = this.hoja() ? 'hidden' : '';
    });
  }

  // ── Acciones ──────────────────────────────────────────────────────────────

  protected buscar(texto: string): void {
    this.filtros.update((f) => ({ ...f, texto }));
  }

  protected alternarValor(id: string, valor: string): void {
    this.filtros.update((f) => alternar(f, id, valor));
  }

  protected quitar(id: string, valor: string): void {
    this.alternarValor(id, valor);
  }

  protected limpiar(): void {
    this.filtros.update((f) => ({ ...SIN_FILTROS, soloUltima: f.soloUltima }));
  }

  protected alternarRepetidas(): void {
    this.filtros.update((f) => ({ ...f, soloUltima: !f.soloUltima }));
  }

  protected ordenarPor(valor: string): void {
    if (valor === 'nombre' || valor === 'recientes' || valor === 'antiguas') this.orden.set(valor);
  }

  protected cifraPuesta(c: Cifra): boolean {
    return c.filtro
      ? atajoPuesto(this.filtros(), c.filtro.id, c.filtro.valores)
      : this.nFiltros() === 0 && this.filtros().texto === '';
  }

  protected pulsarCifra(c: Cifra): void {
    const { filtro } = c;
    if (!filtro) {
      this.limpiar();
    } else {
      this.filtros.update((f) => atajo(f, filtro.id, filtro.valores));
    }
    this.vista.set('lista');
  }

  protected verEnLista(id: string, valor: string): void {
    this.filtros.update((f) => ({ ...f, seleccion: { ...f.seleccion, [id]: [valor] } }));
    this.vista.set('lista');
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

  protected etiqueta(c: Columna, f: Faceta): string {
    return this.etiquetaValor(c, f.valor, f.etiqueta);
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

  private textosDeFiltro() {
    return { sinRespuesta: this.t('sinContestar'), conRespuesta: this.t('conRespuesta') };
  }
}
