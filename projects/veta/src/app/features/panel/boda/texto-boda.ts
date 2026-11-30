import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { BodaStore } from '@nupcialis/features/panel/boda.store';
import { NpEditorRico } from '@nupcialis/features/panel/web/editor-rico';
import { plantillaDe } from '@nupcialis/features/public-site/plantillas/catalogo';

import { MAX_TEXTO_BODA, type CualTexto } from '../../../dominio/textos-boda';
import { FuentesStore } from '../fuentes/fuentes.store';
import { SelectorFuente } from '../fuentes/selector-fuente';
import { TextosBodaStore } from './textos-boda.store';

/**
 * Un texto propio de la boda —portada, hacienda o iglesia— con Jodit y su
 * fuente (REQUISITOS de Veta §4.4, §5.1). El texto se guarda con su botón; la
 * fuente, al elegirla.
 */
@Component({
  selector: 'veta-texto-boda',
  imports: [TranslocoDirective, NpAlert, NpButton, NpEditorRico, SelectorFuente],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="vt" *transloco="let t; prefix: 'veta.textos'">
      <h3>{{ t(cual() + '.titulo') }}</h3>
      <p class="vt__ayuda">{{ t(cual() + '.ayuda') }}</p>
      @if (textos.fallo()) {
        <np-alert status="declined" [heading]="t('fallo')" />
      }
      <veta-selector-fuente
        [etiqueta]="t('fuente')"
        [fuentes]="fuentes.todas()"
        [valor]="actual().fuenteId"
        [pilaPlantilla]="pilaPlantilla()"
        (cambio)="textos.cambiar(cual(), { fuenteId: $event })"
      />
      @if (textos.cargados()) {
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
      <div>
        <button
          npButton
          size="sm"
          type="button"
          [disabled]="borrador() === null || borrador() === actual().html"
          [loading]="textos.guardando()"
          (click)="guardar()"
        >
          {{ t('guardar') }}
        </button>
      </div>
    </div>
  `,
  styles: `
    .vt {
      display: grid;
      gap: var(--np-space-3);
      margin-block: var(--np-space-4);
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
  protected readonly borrador = signal<string | null>(null);

  protected readonly actual = computed(() => this.textos.textos()[this.cual()]);
  /** Sin fuente elegida, el texto va con la de texto de la plantilla. */
  protected readonly pilaPlantilla = computed(
    () => plantillaDe(this.boda.boda()?.templateId).tipografia.texto,
  );

  protected async guardar(): Promise<void> {
    const html = this.borrador();
    if (html === null) return;
    if (await this.textos.cambiar(this.cual(), { html })) this.borrador.set(null);
  }
}
