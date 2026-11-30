import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpModal } from '@nupcialis/design-system/components/modal/modal';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import {
  PESOS,
  PRECARGADAS,
  nombreDeFuente,
  type EstiloFuente,
  type Fuente,
} from '../../../dominio/fuentes';
import type { UsoEnBoda } from '../../../dominio/usos';
import { UsosEnBodas } from '../compartidos/usos-en-bodas';
import { FuentesStore, type Pendiente } from './fuentes.store';
import { MuestrasDeFuente } from './muestras';

/**
 * Las fuentes del estudio (REQUISITOS de Veta §6.4).
 *
 * Arriba, las subidas por Carmen: cada una con sus ficheros (un fichero por
 * peso y estilo), que pasan de «Convirtiendo» a listos cuando el servidor los
 * deja en WOFF2. Abajo, las precargadas de las plantillas. Todo nombre se ve
 * escrito en su fuente, con una frase de muestra.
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
        <button npButton variant="primary" type="button" (click)="elegirFicheros(fichero, null)">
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

      <section class="vf__grupo">
        <h2>{{ t('subidas') }}</h2>
        @for (f of store.subidas(); track f.id) {
          <article class="vf__fuente">
            <header>
              <p class="vf__muestra" [style.font-family]="f.pila">{{ f.nombre }}</p>
              <p class="vf__frase" [style.font-family]="f.pila">{{ t('frase') }}</p>
            </header>
            <ul class="vf__ficheros">
              @for (x of f.ficheros; track x.archivoId) {
                <li>
                  <select
                    [attr.aria-label]="t('peso')"
                    (change)="cambiar(f, x.archivoId, numero($event), x.estilo)"
                  >
                    @for (p of pesos; track p) {
                      <option [value]="p" [selected]="p === x.peso">
                        {{ p }} · {{ t('pesos.' + p) }}
                      </option>
                    }
                  </select>
                  <select
                    [attr.aria-label]="t('estilo')"
                    (change)="
                      cambiar(
                        f,
                        x.archivoId,
                        x.peso,
                        texto($event) === 'italic' ? 'italic' : 'normal'
                      )
                    "
                  >
                    <option value="normal" [selected]="x.estilo === 'normal'">
                      {{ t('normal') }}
                    </option>
                    <option value="italic" [selected]="x.estilo === 'italic'">
                      {{ t('cursiva') }}
                    </option>
                  </select>
                  @if (x.fallido) {
                    <span class="vf__estado vf__estado--mal"
                      ><np-icon name="warning" />{{ t('fallido') }}</span
                    >
                  } @else if (!x.url) {
                    <span class="vf__estado"
                      ><np-icon name="spinner-gap" />{{ t('convirtiendo') }}</span
                    >
                  } @else {
                    <span class="vf__estado vf__estado--bien"
                      ><np-icon name="check-circle" />{{ t('lista') }}</span
                    >
                  }
                  <button
                    type="button"
                    class="vf__quitar"
                    [attr.aria-label]="t('quitarFichero')"
                    (click)="store.puerta.quitarFichero(f.id, x.archivoId)"
                  >
                    <np-icon name="x" />
                  </button>
                </li>
              }
            </ul>
            <div class="vf__acciones">
              <button
                npButton
                size="sm"
                variant="ghost"
                type="button"
                (click)="elegirFicheros(fichero, f)"
              >
                <np-icon name="plus" />
                {{ t('anadir') }}
              </button>
              <button npButton size="sm" variant="ghost" type="button" (click)="pedirBorrar(f)">
                <np-icon name="trash" />
                {{ t('borrar') }}
              </button>
            </div>
          </article>
        } @empty {
          @if (store.cargada()) {
            <p class="vf__intro">{{ t('ningunaSubida') }}</p>
          }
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
        <np-modal
          [open]="true"
          [heading]="destino() ? t('anadirA', { nombre: destino()!.nombre }) : t('nueva')"
          (closed)="pendientes.set([])"
        >
          @if (!destino()) {
            <label class="vf__nombre">
              {{ t('nombre') }}
              <input npInput [value]="nombre()" (input)="nombre.set(texto($event))" />
            </label>
          }
          <ul class="vf__ficheros">
            @for (p of pendientes(); track $index; let i = $index) {
              <li>
                <span class="vf__fichero">{{ p.fichero.name }}</span>
                @if (p.fallo) {
                  <span class="vf__estado vf__estado--mal"
                    ><np-icon name="warning" />{{ t('falloFichero.' + p.fallo) }}</span
                  >
                } @else {
                  <select
                    [attr.aria-label]="t('peso')"
                    (change)="ajustar(i, { peso: numero($event) })"
                  >
                    @for (w of pesos; track w) {
                      <option [value]="w" [selected]="w === p.peso">
                        {{ w }} · {{ t('pesos.' + w) }}
                      </option>
                    }
                  </select>
                  <select
                    [attr.aria-label]="t('estilo')"
                    (change)="
                      ajustar(i, { estilo: texto($event) === 'italic' ? 'italic' : 'normal' })
                    "
                  >
                    <option value="normal" [selected]="p.estilo === 'normal'">
                      {{ t('normal') }}
                    </option>
                    <option value="italic" [selected]="p.estilo === 'italic'">
                      {{ t('cursiva') }}
                    </option>
                  </select>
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
    }
    .vf__frase {
      margin: 0;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-lg);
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
  protected readonly pesos = PESOS;

  protected readonly pendientes = signal<readonly Pendiente[]>([]);
  protected readonly destino = signal<Fuente | null>(null);
  protected readonly nombre = signal('');
  protected readonly subiendo = signal(false);
  protected readonly borrando = signal<Fuente | null>(null);
  protected readonly usos = signal<readonly UsoEnBoda[] | null>(null);

  constructor() {
    for (const f of PRECARGADAS) this.muestras.cargar(f);
    effect(() => {
      for (const f of this.store.subidas()) this.muestras.cargar(f);
    });
  }

  protected elegirFicheros(input: HTMLInputElement, destino: Fuente | null): void {
    this.destino.set(destino);
    input.click();
  }

  protected preparar(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const ficheros = input.files ? [...input.files] : [];
    input.value = '';
    if (ficheros.length === 0) return;
    this.nombre.set(nombreDeFuente(ficheros[0]!.name));
    this.pendientes.set(this.store.preparar(ficheros));
  }

  protected ajustar(i: number, cambio: Partial<Pick<Pendiente, 'peso' | 'estilo'>>): void {
    this.pendientes.update((ps) => ps.map((p, j) => (j === i ? { ...p, ...cambio } : p)));
  }

  protected puedeSubir(): boolean {
    return (
      this.pendientes().some((p) => !p.fallo) &&
      (this.destino() !== null || this.nombre().trim() !== '')
    );
  }

  protected async subir(): Promise<void> {
    this.subiendo.set(true);
    const ok = await this.store.subir(
      this.nombre().trim().slice(0, 60),
      this.pendientes(),
      this.destino()?.id,
    );
    this.subiendo.set(false);
    if (ok) this.pendientes.set([]);
  }

  protected cambiar(f: Fuente, archivoId: string, peso: number, estilo: EstiloFuente): void {
    void this.store.puerta.cambiarFichero(f.id, archivoId, { peso, estilo });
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

  protected numero(e: Event): number {
    return Number((e.target as HTMLSelectElement).value);
  }

  protected texto(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }
}
