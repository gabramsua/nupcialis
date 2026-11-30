import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { BodaStore } from '@nupcialis/features/panel/boda.store';
import { NpEditorRico } from '@nupcialis/features/panel/web/editor-rico';
import { plantillaDe } from '@nupcialis/features/public-site/plantillas/catalogo';

import {
  MAX_TEXTO_BODA,
  TAMANOS,
  type CualTexto,
  type TamanoTexto,
} from '../../../dominio/textos-boda';
import { FuentesStore } from '../fuentes/fuentes.store';
import { SelectorFuente } from '../fuentes/selector-fuente';
import { BodasStore } from '../bodas/bodas.store';
import { TextosBodaStore } from './textos-boda.store';

/**
 * Un texto propio de la boda —portada, «Cómo llegar», hacienda o iglesia— con
 * Jodit, su fuente y su tamaño (REQUISITOS de Veta §4.4, §5.1). El texto se
 * guardan con su botón el texto y el tamaño; la fuente, al elegirla.
 */
@Component({
  selector: 'veta-texto-boda',
  imports: [TranslocoDirective, NpAlert, NpButton, NpInput, NpEditorRico, SelectorFuente],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="vt" *transloco="let t; prefix: 'veta.textos'">
      <h3>{{ t(cual() + '.titulo') }}</h3>
      <p class="vt__ayuda">{{ t(cual() + '.ayuda') }}</p>
      @if (textos.fallo()) {
        <np-alert status="declined" [heading]="t('fallo')" />
      }
      <div class="vt__fila">
        <veta-selector-fuente
          [etiqueta]="t('fuente')"
          [fuentes]="fuentes.todas()"
          [valor]="actual().fuenteId"
          [pilaPlantilla]="pilaPlantilla()"
          (cambio)="textos.cambiar(cual(), { fuenteId: $event })"
        />
        <label class="vt__tamano">
          {{ t('tamano.etiqueta') }}
          <select npInput (change)="ponerTamano($event)">
            @for (tam of tamanos; track tam) {
              <option [value]="tam" [selected]="tamanoElegido() === tam">
                {{ t('tamano.' + tam) }}
              </option>
            }
          </select>
        </label>
      </div>
      @if (textos.cargados()) {
        <!-- Se rehace al traer el texto del catálogo: el editor no relee su valor. -->
        @for (v of [version()]; track v) {
          @defer (on viewport) {
            <np-editor-rico
              [valor]="actual().html"
              [maximo]="maximo"
              (cambia)="borrador.set($event)"
            />
          } @placeholder {
            <p class="vt__ayuda">…</p>
          }
        }
      }
      <div>
        <button
          npButton
          size="sm"
          type="button"
          [disabled]="!hayCambios()"
          [loading]="textos.guardando()"
          (click)="guardar()"
        >
          {{ t('guardar') }}
        </button>
      </div>
      <!--
        El catálogo (§4.4): el texto de esta iglesia o hacienda para las bodas
        que se creen después. Esta boda ya tiene el suyo y no cambia.
      -->
      @if (lugar(); as l) {
        <div class="vt__catalogo">
          @if (l.texto && vacio()) {
            <button
              npButton
              size="sm"
              variant="secondary"
              type="button"
              (click)="usarCatalogo(l.texto)"
            >
              {{ t('catalogo.usar', { nombre: l.nombre }) }}
            </button>
          }
          <button
            npButton
            size="sm"
            variant="ghost"
            type="button"
            [disabled]="!puedeGuardarEnCatalogo()"
            (click)="guardarEnCatalogo(l.id)"
          >
            {{ t('catalogo.guardar', { nombre: l.nombre }) }}
          </button>
          @if (enCatalogo() === 'si') {
            <span class="vt__ayuda" role="status">{{ t('catalogo.hecho') }}</span>
          } @else if (enCatalogo() === 'fallo') {
            <span class="vt__ayuda" role="alert">{{ t('fallo') }}</span>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .vt {
      display: grid;
      gap: var(--np-space-3);
      margin-block: var(--np-space-4);
    }
    .vt__fila {
      display: grid;
      gap: var(--np-space-3);
      align-items: end;
    }
    @media (min-width: 40rem) {
      .vt__fila {
        grid-template-columns: minmax(0, 1fr) 12rem;
      }
    }
    .vt__catalogo {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2);
    }
    .vt__tamano {
      display: grid;
      gap: var(--np-space-1);
      font-size: var(--np-text-sm);
    }
    h3 {
      margin: 0;
      font-size: var(--np-text-base);
    }
    .vt__ayuda {
      margin: 0;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
  `,
})
export class TextoBoda {
  protected readonly textos = inject(TextosBodaStore);
  protected readonly fuentes = inject(FuentesStore);
  private readonly boda = inject(BodaStore);

  readonly cual = input.required<CualTexto>();
  protected readonly maximo = MAX_TEXTO_BODA;
  protected readonly tamanos = TAMANOS;
  protected readonly borrador = signal<string | null>(null);
  /** El tamaño elegido y aún sin guardar; `null` si no se ha tocado. Va con el botón, como el texto. */
  protected readonly tamano = signal<TamanoTexto | null>(null);
  protected readonly tamanoElegido = computed(() => this.tamano() ?? this.actual().tamano);
  protected readonly hayCambios = computed(() => {
    const html = this.borrador();
    const tamano = this.tamano();
    return (
      (html !== null && html !== this.actual().html) ||
      (tamano !== null && tamano !== this.actual().tamano)
    );
  });

  protected readonly actual = computed(() => this.textos.textos()[this.cual()]);

  private readonly bodas = inject(BodasStore, { optional: true });
  private readonly bodaActiva = inject(BODA_ACTIVA);
  protected readonly version = signal(0);
  protected readonly enCatalogo = signal<'si' | 'fallo' | null>(null);

  /** La iglesia o la hacienda del catálogo que tiene esta boda, si el texto es de una. */
  protected readonly lugar = computed(() => {
    const cual = this.cual();
    if ((cual !== 'iglesia' && cual !== 'hacienda') || !this.bodas) return undefined;
    const boda = this.bodas.guardada(this.bodaActiva() ?? '');
    return this.bodas.lugar(cual === 'iglesia' ? boda?.iglesiaId : boda?.haciendaId);
  });

  /** Jodit deja «<p><br></p>» al vaciar: eso no es un texto. */
  protected readonly vacio = computed(() => sinTexto(this.borrador() ?? this.actual().html));
  protected readonly puedeGuardarEnCatalogo = computed(
    () => !this.hayCambios() && !this.vacio() && this.actual().html !== (this.lugar()?.texto ?? ''),
  );
  /** Sin fuente elegida, el texto va con la de texto de la plantilla. */
  protected readonly pilaPlantilla = computed(
    () => plantillaDe(this.boda.boda()?.templateId).tipografia.texto,
  );

  protected async usarCatalogo(html: string): Promise<void> {
    if (await this.textos.cambiar(this.cual(), { html })) {
      this.borrador.set(null);
      this.version.update((v) => v + 1);
    }
  }

  protected async guardarEnCatalogo(id: string): Promise<void> {
    if (!this.bodas) return;
    const r = await this.bodas.guardarTextoDeLugar(id, this.actual().html);
    this.enCatalogo.set(r.ok ? 'si' : 'fallo');
  }

  protected ponerTamano(evento: Event): void {
    const valor = (evento.target as HTMLSelectElement).value as TamanoTexto;
    if (TAMANOS.includes(valor)) this.tamano.set(valor);
  }

  protected async guardar(): Promise<void> {
    if (!this.hayCambios()) return;
    const cambio: Partial<{ html: string; tamano: TamanoTexto }> = {};
    const html = this.borrador();
    const tamano = this.tamano();
    if (html !== null) cambio.html = html;
    if (tamano !== null) cambio.tamano = tamano;
    if (await this.textos.cambiar(this.cual(), cambio)) {
      this.borrador.set(null);
      this.tamano.set(null);
    }
  }
}

function sinTexto(html: string): boolean {
  return !html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}
