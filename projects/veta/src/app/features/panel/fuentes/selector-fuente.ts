import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

import type { Fuente } from '../../../dominio/fuentes';
import { MuestrasDeFuente } from './muestras';

let siguiente = 0;

/**
 * Selector de fuente con **cada nombre escrito en su fuente** (§6.4). El
 * `<select>` nativo no lo permite en móvil ni en Safari, así que es un
 * desplegable propio con el patrón de *listbox* de ARIA: flechas, Inicio, Fin,
 * Intro y Escape, y foco que vuelve al botón al cerrar.
 *
 * La primera opción es siempre «la de la plantilla» (`null`).
 */
@Component({
  selector: 'veta-selector-fuente',
  imports: [TranslocoDirective, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(focusout)': 'alSalir($event)' },
  template: `
    <ng-container *transloco="let t; prefix: 'veta.fuentes'">
      <span class="vf__etiqueta" [id]="id + '-etiqueta'">{{ etiqueta() }}</span>
      <button
        #boton
        type="button"
        class="vf__boton"
        aria-haspopup="listbox"
        [attr.aria-expanded]="abierto()"
        [attr.aria-labelledby]="id + '-etiqueta ' + id + '-valor'"
        (click)="alternar()"
        (keydown)="teclaEnBoton($event)"
      >
        <span [id]="id + '-valor'" [style.font-family]="actual()?.pila ?? pilaPlantilla()">
          {{ actual()?.nombre ?? t('dePlantilla', { nombre: nombrePlantilla() }) }}
        </span>
        <np-icon name="caret-down" />
      </button>
      @if (abierto()) {
        <ul
          #lista
          class="vf__lista"
          role="listbox"
          tabindex="-1"
          [attr.aria-labelledby]="id + '-etiqueta'"
          [attr.aria-activedescendant]="id + '-op-' + activa()"
          (keydown)="teclaEnLista($event)"
        >
          @for (op of opciones(); track op.id; let i = $index) {
            <!-- El teclado lo lleva la lista (aria-activedescendant), como en el patrón de ARIA. -->
            <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
            <li
              role="option"
              [id]="id + '-op-' + i"
              [attr.aria-selected]="op.id === valor()"
              [class.vf__activa]="i === activa()"
              [style.font-family]="op.pila"
              (click)="elegir(op.id)"
              (mousemove)="activa.set(i)"
            >
              {{ op.nombre }}
              @if (op.id === null) {
                <small>{{ t('plantilla') }}</small>
              } @else if (op.subida) {
                <small>{{ t('subida') }}</small>
              }
            </li>
          }
        </ul>
      }
    </ng-container>
  `,
  styles: `
    :host {
      position: relative;
      display: grid;
      gap: var(--np-space-1);
    }
    .vf__etiqueta {
      font-weight: var(--np-weight-medium);
    }
    .vf__boton {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--np-space-2);
      min-block-size: var(--np-tap-target);
      padding-inline: var(--np-space-3);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
      color: inherit;
      font-size: var(--np-text-lg);
      cursor: pointer;
    }
    .vf__lista {
      position: absolute;
      inset-block-start: 100%;
      inset-inline: 0;
      z-index: 20;
      max-block-size: 20rem;
      margin: var(--np-space-1) 0 0;
      padding: var(--np-space-1);
      overflow-y: auto;
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
      box-shadow: var(--np-shadow-md, 0 4px 16px rgb(0 0 0 / 12%));
      list-style: none;
    }
    li {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: var(--np-space-2);
      padding: var(--np-space-2) var(--np-space-3);
      border-radius: var(--np-radius-sm, 4px);
      font-size: var(--np-text-lg);
      cursor: pointer;
    }
    li small {
      font-family: var(--np-font-sans, system-ui);
      font-size: var(--np-text-xs, 0.75rem);
      color: var(--np-surface-text-muted);
    }
    li[aria-selected='true'] {
      font-weight: var(--np-weight-semibold);
    }
    .vf__activa {
      background: var(--np-surface-canvas);
    }
  `,
})
export class SelectorFuente {
  private readonly muestras = inject(MuestrasDeFuente);

  readonly etiqueta = input.required<string>();
  readonly fuentes = input.required<readonly Fuente[]>();
  readonly valor = input<string | null>(null);
  /** La de la plantilla, para la opción «la de la plantilla». */
  readonly pilaPlantilla = input.required<string>();
  readonly cambio = output<string | null>();

  protected readonly id = `vf-${siguiente++}`;
  protected readonly abierto = signal(false);
  protected readonly activa = signal(0);
  private readonly boton = viewChild<ElementRef<HTMLButtonElement>>('boton');
  private readonly lista = viewChild<ElementRef<HTMLUListElement>>('lista');

  protected readonly nombrePlantilla = computed(
    () => /^'([^']+)'/.exec(this.pilaPlantilla())?.[1] ?? '',
  );

  protected readonly opciones = computed(() => [
    { id: null, nombre: this.nombrePlantilla(), pila: this.pilaPlantilla(), subida: false },
    ...this.fuentes()
      // Una subida sin ningún fichero convertido no se puede elegir: no se vería.
      .filter((f) => f.origen === 'precargada' || f.ficheros.some((x) => x.url))
      .map((f) => ({
        id: f.id as string | null,
        nombre: f.nombre,
        pila: f.pila,
        subida: f.origen === 'subida',
      })),
  ]);

  protected readonly actual = computed(
    () => this.fuentes().find((f) => f.id === this.valor()) ?? null,
  );

  constructor() {
    // El valor elegido se ve en su fuente desde el principio, sin abrir.
    effect(() => {
      const a = this.actual();
      if (a) this.muestras.cargar(a);
    });
  }

  protected alternar(): void {
    if (this.abierto()) {
      this.cerrar();
      return;
    }
    for (const f of this.fuentes()) this.muestras.cargar(f);
    this.activa.set(
      Math.max(
        0,
        this.opciones().findIndex((o) => o.id === this.valor()),
      ),
    );
    this.abierto.set(true);
    queueMicrotask(() => this.lista()?.nativeElement.focus());
  }

  protected elegir(id: string | null): void {
    this.cambio.emit(id);
    this.cerrar();
  }

  private cerrar(): void {
    this.abierto.set(false);
    queueMicrotask(() => this.boton()?.nativeElement.focus());
  }

  protected teclaEnBoton(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.abierto()) this.alternar();
    }
  }

  protected teclaEnLista(e: KeyboardEvent): void {
    const total = this.opciones().length;
    const mover: Record<string, () => number> = {
      ArrowDown: () => Math.min(total - 1, this.activa() + 1),
      ArrowUp: () => Math.max(0, this.activa() - 1),
      Home: () => 0,
      End: () => total - 1,
    };
    if (mover[e.key]) {
      e.preventDefault();
      this.activa.set(mover[e.key]!());
      this.lista()
        ?.nativeElement.querySelector(`#${this.id}-op-${this.activa()}`)
        ?.scrollIntoView?.({ block: 'nearest' });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.elegir(this.opciones()[this.activa()]!.id);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault();
      this.cerrar();
    }
  }

  /** Cerrar al irse el foco fuera del componente. */
  protected alSalir(e: FocusEvent): void {
    const host = (e.currentTarget as HTMLElement | null) ?? null;
    if (this.abierto() && host && !host.contains(e.relatedTarget as Node | null)) {
      this.abierto.set(false);
    }
  }
}
