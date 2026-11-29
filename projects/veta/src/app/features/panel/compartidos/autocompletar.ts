import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { plegar } from '../../../dominio/bodas';

export interface OpcionAutocompletar {
  readonly id: string;
  readonly nombre: string;
}

let siguienteId = 0;

/**
 * Un campo de texto que sugiere mientras se escribe (haciendas, iglesias).
 *
 * Sigue el patrón *combobox* de ARIA: el texto es el campo, la lista es un
 * `listbox` y la opción marcada se anuncia con `aria-activedescendant`. Con
 * teclado: flechas para moverse, Intro para elegir, Escape para cerrar.
 *
 * Buscar no distingue tildes ni mayúsculas, y encuentra la palabra en
 * cualquier sitio: «rafael» encuentra «Hacienda San Rafael».
 *
 * - `especiales`: opciones fijas al principio («Sin hacienda», «Civil»).
 * - `permitirCrear`: si lo escrito no está, ofrece «Añadir «…»» y emite `crear`.
 *
 * Al salir del campo sin elegir, vuelve a enseñar lo que había elegido: lo
 * escrito a medias no cambia nada.
 */
@Component({
  selector: 'veta-autocompletar',
  imports: [TranslocoDirective, NpInput, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="veta-ac" *transloco="let t; prefix: 'veta.autocompletar'">
      <input
        npInput
        type="text"
        role="combobox"
        autocomplete="off"
        spellcheck="false"
        [id]="idCampo()"
        [attr.aria-label]="etiqueta() || null"
        [attr.aria-expanded]="abierto()"
        [attr.aria-controls]="idLista"
        aria-autocomplete="list"
        [attr.aria-activedescendant]="abierto() && activa() >= 0 ? idLista + '-' + activa() : null"
        [placeholder]="placeholder()"
        [value]="texto()"
        (input)="escribir($event)"
        (focus)="abrir()"
        (click)="abrir()"
        (keydown)="tecla($event)"
        (blur)="cerrarAlSalir()"
      />
      @if (valor() !== null) {
        <button
          type="button"
          class="veta-ac__quitar"
          [attr.aria-label]="t('quitar')"
          (mousedown)="$event.preventDefault()"
          (click)="elegir(null)"
        >
          <np-icon name="x" />
        </button>
      }
      @if (abierto() && filas().length > 0) {
        <ul class="veta-ac__lista" role="listbox" [id]="idLista">
          @for (fila of filas(); track fila.clave; let i = $index) {
            <!--
              Patrón combobox de ARIA: el foco se queda en el campo y las flechas
              e Intro los maneja el campo (aria-activedescendant). Las opciones
              no son enfocables a propósito; el clic es para el ratón.
            -->
            <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
            <li
              role="option"
              [id]="idLista + '-' + i"
              [class.veta-ac__opcion--activa]="i === activa()"
              [class.veta-ac__opcion--crear]="fila.tipo === 'crear'"
              [attr.aria-selected]="fila.tipo === 'opcion' && fila.id === valor()"
              (mousedown)="$event.preventDefault()"
              (click)="usar(fila)"
              (mouseenter)="activa.set(i)"
            >
              @if (fila.tipo === 'crear') {
                <np-icon name="plus" />
                {{ t('anadir', { nombre: fila.nombre }) }}
              } @else {
                {{ fila.nombre }}
              }
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .veta-ac {
      position: relative;
    }
    .veta-ac input {
      padding-inline-end: 2.5rem;
    }
    .veta-ac__quitar {
      position: absolute;
      inset-block: 0;
      inset-inline-end: var(--np-space-1);
      display: grid;
      place-items: center;
      inline-size: 2.25rem;
      border: 0;
      background: none;
      color: var(--np-surface-text-muted);
      cursor: pointer;
    }
    .veta-ac__lista {
      position: absolute;
      z-index: 10;
      inset-inline: 0;
      inset-block-start: calc(100% + 2px);
      max-block-size: 16rem;
      margin: 0;
      padding: var(--np-space-1);
      overflow-y: auto;
      list-style: none;
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
      box-shadow: var(--np-shadow-md, 0 4px 16px rgb(0 0 0 / 0.12));
    }
    .veta-ac__lista li {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      min-block-size: 2.5rem;
      padding-inline: var(--np-space-3);
      border-radius: var(--np-radius-sm);
      cursor: pointer;
    }
    .veta-ac__lista li[aria-selected='true'] {
      font-weight: var(--np-weight-semibold);
    }
    .veta-ac__opcion--activa {
      background: var(--np-surface-alt);
    }
    .veta-ac__opcion--crear {
      color: var(--np-info-fg);
    }
  `,
})
export class Autocompletar {
  readonly opciones = input.required<readonly OpcionAutocompletar[]>();
  readonly especiales = input<readonly OpcionAutocompletar[]>([]);
  readonly valor = input<string | null>(null);
  readonly placeholder = input('');
  readonly etiqueta = input('');
  readonly permitirCrear = input(false);
  /** Para enlazarlo con una etiqueta `for` de fuera. */
  readonly idCampo = input(`veta-ac-${++siguienteId}`);

  readonly cambio = output<string | null>();
  readonly crear = output<string>();

  protected readonly idLista = `veta-ac-lista-${++siguienteId}`;
  protected readonly abierto = signal(false);
  protected readonly activa = signal(-1);
  /** Lo que hay escrito. `null` = enseñar el nombre de lo elegido. */
  private readonly escrito = signal<string | null>(null);

  private readonly todas = computed(() => [...this.especiales(), ...this.opciones()]);

  private readonly elegida = computed(
    () => this.todas().find((o) => o.id === this.valor())?.nombre ?? '',
  );

  protected readonly texto = computed(() => this.escrito() ?? this.elegida());

  protected readonly filas = computed(() => {
    const busqueda = plegar(this.escrito() ?? '');
    const coinciden = this.todas()
      .filter((o) => busqueda === '' || plegar(o.nombre).includes(busqueda))
      .map((o) => ({ tipo: 'opcion' as const, clave: o.id, id: o.id, nombre: o.nombre }));

    const escrito = (this.escrito() ?? '').trim();
    const exacta = this.opciones().some((o) => plegar(o.nombre) === plegar(escrito));
    if (this.permitirCrear() && escrito !== '' && !exacta) {
      return [...coinciden, { tipo: 'crear' as const, clave: '__crear', id: '', nombre: escrito }];
    }
    return coinciden;
  });

  constructor() {
    // Si cambia lo elegido desde fuera (p. ej. tras crear), se deja de editar.
    effect(() => {
      this.valor();
      this.escrito.set(null);
    });
  }

  protected abrir(): void {
    this.abierto.set(true);
  }

  protected escribir(evento: Event): void {
    this.escrito.set((evento.target as HTMLInputElement).value);
    this.abierto.set(true);
    this.activa.set(this.filas().length > 0 ? 0 : -1);
  }

  protected tecla(evento: KeyboardEvent): void {
    const n = this.filas().length;
    switch (evento.key) {
      case 'ArrowDown':
        evento.preventDefault();
        this.abierto.set(true);
        this.activa.set(n === 0 ? -1 : (this.activa() + 1) % n);
        break;
      case 'ArrowUp':
        evento.preventDefault();
        this.abierto.set(true);
        this.activa.set(n === 0 ? -1 : (this.activa() - 1 + n) % n);
        break;
      case 'Enter': {
        const fila = this.filas()[this.activa()];
        if (this.abierto() && fila) {
          evento.preventDefault();
          this.usar(fila);
        }
        break;
      }
      case 'Escape':
        this.abierto.set(false);
        this.escrito.set(null);
        break;
    }
  }

  protected cerrarAlSalir(): void {
    this.abierto.set(false);
    this.escrito.set(null);
    this.activa.set(-1);
  }

  protected usar(fila: { tipo: 'opcion' | 'crear'; id: string; nombre: string }): void {
    if (fila.tipo === 'crear') {
      this.crear.emit(fila.nombre);
      this.abierto.set(false);
      return;
    }
    this.elegir(fila.id);
  }

  protected elegir(id: string | null): void {
    this.escrito.set(null);
    this.abierto.set(false);
    this.activa.set(-1);
    this.cambio.emit(id);
  }
}
