import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { HOJA } from './hoja';

/**
 * Un enlace privado de los novios, para guardarlo y pasárselo al otro: el
 * enlace en claro, copiar, y su QR para escanearlo con el otro móvil.
 *
 * La librería del QR (`uqr`) se carga aquí y no antes: solo llega a esta
 * pantalla quien acaba de activar o de cambiar el enlace.
 */
@Component({
  selector: 'veta-qr-enlace',
  imports: [TranslocoDirective, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.enlace'">
      <label class="qe__campo">
        <span>{{ t('etiqueta') }}</span>
        <input type="text" readonly [value]="enlace()" (focus)="seleccionar($event)" />
      </label>
      <div class="vh__acciones">
        <button type="button" class="vh__boton" (click)="copiar()">
          <np-icon [name]="copiado() ? 'check' : 'copy'" />
          {{ copiado() ? t('copiado') : t('copiar') }}
        </button>
        @if (puedeCompartir) {
          <button type="button" class="vh__boton vh__boton--suave" (click)="compartir()">
            <np-icon name="link-simple" />
            {{ t('compartir') }}
          </button>
        }
      </div>
      @if (svg(); as qr) {
        <figure class="qe__qr">
          <div class="qe__imagen" role="img" [attr.aria-label]="t('alt')" [innerHTML]="qr"></div>
          <figcaption>{{ t('qr') }}</figcaption>
        </figure>
        <button type="button" class="vh__boton vh__boton--suave" (click)="descargar()">
          <np-icon name="download-simple" />
          {{ t('descargar') }}
        </button>
      }
    </ng-container>
  `,
  styles: [
    HOJA,
    `
      :host {
        display: block;
        min-block-size: 0;
        background: none;
      }
      .qe__campo {
        display: grid;
        gap: var(--np-space-1);
        margin-block-end: var(--np-space-3);
        font-size: var(--np-text-sm);
      }
      .qe__campo input {
        min-block-size: var(--np-tap-target);
        padding-inline: var(--np-space-3);
        border: 1px solid currentColor;
        border-radius: var(--np-radius-md);
        background: transparent;
        color: inherit;
        font: inherit;
        font-family: var(--np-font-mono, monospace);
        font-size: var(--np-text-xs, 0.75rem);
      }
      .qe__qr {
        display: grid;
        justify-items: center;
        gap: var(--np-space-2);
        margin: 0 0 var(--np-space-3);
        font-size: var(--np-text-sm);
      }
      .qe__imagen {
        inline-size: min(15rem, 100%);
        padding: var(--np-space-2);
        border-radius: var(--np-radius-md);
        background: var(--np-surface-surface);
      }
      .qe__imagen :is(svg) {
        display: block;
        inline-size: 100%;
        block-size: auto;
      }
    `,
  ],
})
export class QrEnlace {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly documento = inject(DOCUMENT);

  readonly enlace = input.required<string>();
  /** Para el nombre del fichero que se descarga. */
  readonly nombre = input('enlace-respuestas');

  protected readonly svg = signal<SafeHtml | null>(null);
  protected readonly copiado = signal(false);
  protected readonly puedeCompartir =
    typeof this.documento.defaultView?.navigator.share === 'function';
  private svgCrudo = '';

  constructor() {
    effect(() => void this.pintar(this.enlace()));
  }

  private async pintar(enlace: string): Promise<void> {
    const { renderSVG } = await import('uqr');
    this.svgCrudo = renderSVG(enlace, { ecc: 'M', border: 2 });
    // Lo genera la librería a partir de nuestro propio texto: no hay nada de
    // fuera que sanear. Sin esto, Angular quitaría el <svg>.
    this.svg.set(this.sanitizer.bypassSecurityTrustHtml(this.svgCrudo));
  }

  protected seleccionar(evento: Event): void {
    (evento.target as HTMLInputElement).select();
  }

  protected async copiar(): Promise<void> {
    try {
      await this.documento.defaultView?.navigator.clipboard.writeText(this.enlace());
      this.copiado.set(true);
    } catch {
      // Sin permiso de portapapeles: el enlace está a la vista para copiarlo a mano.
    }
  }

  protected async compartir(): Promise<void> {
    try {
      await this.documento.defaultView?.navigator.share({ url: this.enlace() });
    } catch {
      // Cancelado: no pasa nada.
    }
  }

  protected descargar(): void {
    const url = URL.createObjectURL(new Blob([this.svgCrudo], { type: 'image/svg+xml' }));
    const a = this.documento.createElement('a');
    a.href = url;
    a.download = `${this.nombre()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
