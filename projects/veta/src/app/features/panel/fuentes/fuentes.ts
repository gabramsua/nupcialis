import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpModal } from '@nupcialis/design-system/components/modal/modal';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { PRECARGADAS, nombreDeFuente, type Fuente } from '../../../dominio/fuentes';
import type { UsoEnBoda } from '../../../dominio/usos';
import { UsosEnBodas } from '../compartidos/usos-en-bodas';
import { FuentesStore, type Pendiente } from './fuentes.store';
import { MuestrasDeFuente } from './muestras';

/**
 * Las fuentes del estudio (REQUISITOS de Veta §6.4).
 *
 * Arriba, las subidas por Carmen; abajo, las de las plantillas. Las dos en el
 * mismo formato: el nombre escrito en su fuente. Las de Carmen, con «Renombrar»
 * y «Borrar», y «Preparando…» mientras el servidor las pasa a WOFF2.
 *
 * Sin grosores ni cursivas (Gabriel, 2026-12-01): cada fichero que sube es una
 * fuente, y se usa tal cual. El trabajo tipográfico lo hace fuera de Veta.
 */
@Component({
  selector: 'veta-fuentes',
  imports: [TranslocoDirective, NpAlert, NpButton, NpInput, NpModal, NpIcon, UsosEnBodas],
  providers: [FuentesStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.fuentes'">
      <h1>{{ t('titulo') }}</h1>
      <p class="vf__intro">{{ t('intro') }}</p>
      @if (store.fallo(); as f) {
        <np-alert status="declined" [heading]="t('fallo.' + f)" />
      }

      <div class="vf__barra">
        <button npButton variant="primary" type="button" (click)="fichero.click()">
          <np-icon name="upload-simple" />
          {{ t('subir') }}
        </button>
        <input
          #fichero
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          multiple
          hidden
          (change)="preparar($event)"
        />
      </div>

      <!-- Las de Carmen, en el mismo formato que las de las plantillas, con sus botones. -->
      <section class="vf__grupo">
        <h2>{{ t('subidas') }}</h2>
        @if (store.subidas().length > 0) {
          <ul class="vf__precargadas">
            @for (f of store.subidas(); track f.id) {
              <li class="vf__subida">
                <p class="vf__muestra" [style.font-family]="f.pila">{{ f.nombre }}</p>
                @switch (estadoDe(f)) {
                  @case ('mal') {
                    <span class="vf__estado vf__estado--mal">
                      <np-icon name="warning" />{{ t('fallido') }}
                    </span>
                  }
                  @case ('preparando') {
                    <span class="vf__estado"
                      ><np-icon name="spinner-gap" />{{ t('convirtiendo') }}</span
                    >
                  }
                }
                <div class="vf__acciones">
                  <button
                    npButton
                    size="sm"
                    variant="ghost"
                    type="button"
                    (click)="pedirRenombrar(f)"
                  >
                    <np-icon name="pencil-simple" />
                    {{ t('renombrar') }}
                  </button>
                  <button npButton size="sm" variant="ghost" type="button" (click)="pedirBorrar(f)">
                    <np-icon name="trash" />
                    {{ t('borrar') }}
                  </button>
                </div>
              </li>
            }
          </ul>
        } @else if (store.cargada()) {
          <p class="vf__intro">{{ t('ningunaSubida') }}</p>
        }
      </section>

      <section class="vf__grupo">
        <h2>{{ t('precargadas') }}</h2>
        <ul class="vf__precargadas">
          @for (f of precargadas; track f.id) {
            <li>
              <p class="vf__muestra" [style.font-family]="f.pila">{{ f.nombre }}</p>
            </li>
          }
        </ul>
      </section>

      @if (pendientes().length > 0) {
        <np-modal [open]="true" [heading]="t('nueva')" (closed)="pendientes.set([])">
          <!-- Cada fichero, una fuente con su nombre. Sin grosores ni estilos. -->
          <ul class="vf__ficheros">
            @for (p of pendientes(); track $index; let i = $index) {
              <li>
                <span class="vf__fichero">{{ p.fichero.name }}</span>
                @if (p.fallo) {
                  <span class="vf__estado vf__estado--mal"
                    ><np-icon name="warning" />{{ t('falloFichero.' + p.fallo) }}</span
                  >
                } @else {
                  <label class="vf__nombre">
                    {{ t('nombre') }}
                    <input npInput [value]="nombres()[i]" (input)="ponerNombre(i, texto($event))" />
                  </label>
                }
              </li>
            }
          </ul>
          <p class="vf__intro">{{ t('licencias') }}</p>
          <div np-modal-actions>
            <button npButton variant="ghost" type="button" (click)="pendientes.set([])">
              {{ t('cancelar') }}
            </button>
            <button
              npButton
              variant="primary"
              type="button"
              [loading]="subiendo()"
              [disabled]="!puedeSubir()"
              (click)="subir()"
            >
              {{ t('subirSi') }}
            </button>
          </div>
        </np-modal>
      }

      @if (renombrando(); as f) {
        <np-modal
          [open]="true"
          [heading]="t('renombrarTitulo', { nombre: f.nombre })"
          (closed)="renombrando.set(null)"
        >
          <label class="vf__nombre">
            {{ t('nombre') }}
            <input npInput [value]="nuevoNombre()" (input)="nuevoNombre.set(texto($event))" />
          </label>
          <div np-modal-actions>
            <button npButton variant="ghost" type="button" (click)="renombrando.set(null)">
              {{ t('cancelar') }}
            </button>
            <button
              npButton
              variant="primary"
              type="button"
              [disabled]="nuevoNombre().trim() === ''"
              (click)="renombrar(f)"
            >
              <np-icon name="check" />
              {{ t('guardar') }}
            </button>
          </div>
        </np-modal>
      }

      @if (borrando(); as f) {
        <np-modal
          [open]="true"
          [heading]="t('borrarTitulo', { nombre: f.nombre })"
          (closed)="borrando.set(null)"
        >
          <veta-usos-en-bodas [usos]="usos()" />
          @if (usos()?.length) {
            <p>{{ t('conUsos') }}</p>
          }
          <div np-modal-actions>
            <button npButton variant="ghost" type="button" (click)="borrando.set(null)">
              {{ t('cancelar') }}
            </button>
            <button
              npButton
              variant="danger"
              type="button"
              [disabled]="usos() === null"
              (click)="borrar(f)"
            >
              {{ t('borrarSi') }}
            </button>
          </div>
        </np-modal>
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--np-space-4);
    }
    h1,
    h2 {
      margin: 0;
    }
    h2 {
      font-size: var(--np-text-lg);
    }
    .vf__intro {
      margin: 0;
      color: var(--np-surface-text-muted);
    }
    .vf__grupo {
      display: grid;
      gap: var(--np-space-3);
    }
    .vf__fuente {
      display: grid;
      gap: var(--np-space-2);
      padding: var(--np-space-4);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-lg);
      background: var(--np-surface-surface);
    }
    .vf__muestra {
      margin: 0;
      font-size: var(--np-text-2xl);
      line-height: 1.2;
      overflow-wrap: anywhere;
    }
    .vf__subida {
      display: grid;
      gap: var(--np-space-2);
    }
    .vf__ficheros {
      display: grid;
      gap: var(--np-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .vf__ficheros li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2);
    }
    .vf__ficheros select {
      min-block-size: var(--np-tap-target);
      padding-inline: var(--np-space-2);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
      color: inherit;
      font: inherit;
    }
    .vf__fichero {
      flex: 1 1 100%;
      font-size: var(--np-text-sm);
      word-break: break-all;
    }
    .vf__estado {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .vf__estado--mal {
      color: var(--np-declined-fg);
    }
    .vf__estado--bien {
      color: var(--np-confirmed-fg);
    }
    .vf__quitar {
      display: grid;
      place-items: center;
      inline-size: var(--np-tap-target);
      block-size: var(--np-tap-target);
      border: 0;
      border-radius: var(--np-radius-md);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }
    .vf__acciones {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
    }
    .vf__precargadas {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
      gap: var(--np-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .vf__precargadas li {
      padding: var(--np-space-3) var(--np-space-4);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
    }
    .vf__nombre {
      display: grid;
      gap: var(--np-space-1);
      margin-block-end: var(--np-space-3);
    }
  `,
})
export class PantallaFuentes {
  protected readonly store = inject(FuentesStore);
  private readonly muestras = inject(MuestrasDeFuente);

  protected readonly precargadas = PRECARGADAS;

  protected readonly pendientes = signal<readonly Pendiente[]>([]);
  /** El nombre de cada fichero pendiente: cada uno será una fuente. */
  protected readonly nombres = signal<readonly string[]>([]);
  protected readonly subiendo = signal(false);
  protected readonly borrando = signal<Fuente | null>(null);
  protected readonly usos = signal<readonly UsoEnBoda[] | null>(null);
  protected readonly renombrando = signal<Fuente | null>(null);
  protected readonly nuevoNombre = signal('');

  constructor() {
    for (const f of PRECARGADAS) this.muestras.cargar(f);
    effect(() => {
      for (const f of this.store.subidas()) this.muestras.cargar(f);
    });
  }

  /** Si algún fichero falló, «mal»; si alguno aún se prepara, «preparando»; si no, nada que decir. */
  protected estadoDe(f: Fuente): 'mal' | 'preparando' | null {
    if (f.ficheros.some((x) => x.fallido)) return 'mal';
    if (f.ficheros.some((x) => !x.url)) return 'preparando';
    return null;
  }

  protected preparar(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const ficheros = input.files ? [...input.files] : [];
    input.value = '';
    if (ficheros.length === 0) return;
    this.nombres.set(ficheros.map((f) => nombreDeFuente(f.name)));
    this.pendientes.set(this.store.preparar(ficheros));
  }

  protected ponerNombre(i: number, nombre: string): void {
    this.nombres.update((ns) => ns.map((n, j) => (j === i ? nombre : n)));
  }

  protected puedeSubir(): boolean {
    return this.pendientes().some((p, i) => !p.fallo && (this.nombres()[i] ?? '').trim() !== '');
  }

  /** Cada fichero, una fuente: Carmen sube la que quiere usar, sin grosores ni estilos. */
  protected async subir(): Promise<void> {
    this.subiendo.set(true);
    let todo = true;
    for (const [i, p] of this.pendientes().entries()) {
      const nombre = (this.nombres()[i] ?? '').trim().slice(0, 60);
      if (p.fallo || !nombre) continue;
      todo = (await this.store.subir(nombre, [p])) && todo;
    }
    this.subiendo.set(false);
    if (todo) this.pendientes.set([]);
  }

  protected pedirRenombrar(f: Fuente): void {
    this.nuevoNombre.set(f.nombre);
    this.renombrando.set(f);
  }

  protected async renombrar(f: Fuente): Promise<void> {
    const nombre = this.nuevoNombre().trim().slice(0, 60);
    if (!nombre) return;
    const r = await this.store.puerta.renombrar(f.id, nombre);
    if (r.ok) this.renombrando.set(null);
  }

  protected async pedirBorrar(f: Fuente): Promise<void> {
    this.borrando.set(f);
    this.usos.set(null);
    const r = await this.store.puerta.usos(f.id);
    if (this.borrando()?.id === f.id) this.usos.set(r.ok ? r.valor : null);
  }

  protected async borrar(f: Fuente): Promise<void> {
    await this.store.puerta.borrar(f.id);
    this.borrando.set(null);
  }

  protected texto(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }
}
