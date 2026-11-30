import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpStatusChip } from '@nupcialis/design-system/components/status-chip/status-chip';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import {
  PUERTA_ACTIVACION,
  type FalloActivacion,
} from '../../../core/confirmaciones/activacion-gateway';
import { enlaceDeActivacion } from '../../../dominio/enlaces';
import { fechaLarga } from '../bodas/lista-bodas';

/**
 * El QR con el que los novios activan sus confirmaciones (REQUISITOS de Veta
 * §7.2, V-07).
 *
 * El QR **no lleva el secreto de las respuestas**: lleva un código de un solo
 * uso que solo sirve para que el navegador de los novios cree las claves. Por
 * eso Carmen puede enseñarlo, descargarlo o imprimirlo con la papelería.
 *
 * El código sale de la función una vez y no se guarda en claro: si Carmen
 * cierra esto sin haberlo descargado, genera otro (el anterior deja de valer).
 *
 * La librería del QR (`uqr`) se carga al pulsar, no con el panel.
 */
@Component({
  selector: 'veta-activacion-qr',
  imports: [TranslocoDirective, NpAlert, NpButton, NpStatusChip, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="veta-qr" *transloco="let t; prefix: 'veta.qr'">
      <h2>{{ t('titulo') }}</h2>

      @if (activada()) {
        <np-status-chip status="confirmed" [label]="t('activada')" />
        <p>{{ t('activadaTexto') }}</p>
        @if (confirmandoReinicio()) {
          <np-alert status="declined" [heading]="t('reiniciarTitulo')">
            <p>{{ t('reiniciarTexto') }}</p>
            <div class="veta-qr__acciones">
              <button npButton variant="danger" size="sm" type="button" (click)="generar(true)">
                {{ t('reiniciarConfirmar') }}
              </button>
              <button
                npButton
                variant="ghost"
                size="sm"
                type="button"
                (click)="confirmandoReinicio.set(false)"
              >
                {{ t('cancelar') }}
              </button>
            </div>
          </np-alert>
        } @else {
          <button
            npButton
            variant="ghost"
            size="sm"
            type="button"
            (click)="confirmandoReinicio.set(true)"
          >
            {{ t('reiniciar') }}
          </button>
        }
      } @else {
        <p>{{ t('explicacion') }}</p>

        <!-- Las instrucciones para Carmen, plegadas: cuando ya sabe, no las vuelve a leer. -->
        <details class="veta-qr__pasos">
          <summary>
            <np-icon name="info" />
            <span>{{ t('comoFunciona') }}</span>
            <np-icon class="veta-qr__flecha" name="caret-down" />
          </summary>
          <ol>
            @for (paso of pasos; track paso) {
              <li>{{ t('pasos.' + paso) }}</li>
            }
          </ol>
          <ul class="veta-qr__ojo">
            @for (aviso of avisos; track aviso) {
              <li>
                <np-icon name="warning" />
                <span>{{ t('ojo.' + aviso) }}</span>
              </li>
            }
          </ul>
        </details>

        @if (svg(); as qr) {
          <div
            class="veta-qr__imagen"
            role="img"
            [attr.aria-label]="t('alt')"
            [innerHTML]="qr"
          ></div>
          <p class="veta-qr__caduca">
            <np-icon name="calendar" />
            {{ t('caduca', { fecha: caducaEn() }) }}
          </p>
          <div class="veta-qr__acciones">
            <button npButton size="sm" type="button" (click)="descargar()">
              <np-icon name="download-simple" />
              {{ t('descargar') }}
            </button>
            <button npButton size="sm" variant="ghost" type="button" (click)="copiar()">
              <np-icon name="copy" />
              {{ copiado() ? t('copiado') : t('copiar') }}
            </button>
          </div>
          <p class="veta-qr__nota">{{ t('nota') }}</p>
        } @else {
          <button
            npButton
            variant="primary"
            type="button"
            [loading]="generando()"
            (click)="generar(false)"
          >
            <np-icon name="qr-code" />
            {{ t('generar') }}
          </button>
        }
      }

      @if (fallo(); as f) {
        <np-alert status="declined" [heading]="t('fallo.' + f)" />
      }
    </section>
  `,
  styles: `
    .veta-qr__pasos summary {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      min-block-size: var(--np-tap-target);
      font-weight: var(--np-weight-medium);
      cursor: pointer;
      list-style: none;
    }
    .veta-qr__pasos summary::-webkit-details-marker {
      display: none;
    }
    .veta-qr__flecha {
      margin-inline-start: auto;
      transition: transform 0.15s;
    }
    .veta-qr__pasos[open] .veta-qr__flecha {
      transform: rotate(180deg);
    }
    .veta-qr {
      display: grid;
      gap: var(--np-space-3);
      padding: var(--np-space-4);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
    }
    h2 {
      margin: 0;
      font-size: var(--np-text-lg);
    }
    p {
      margin: 0;
    }
    .veta-qr__imagen {
      inline-size: min(16rem, 100%);
      padding: var(--np-space-2);
      background: var(--np-surface-surface);
    }
    .veta-qr__imagen :is(svg) {
      display: block;
      inline-size: 100%;
      block-size: auto;
    }
    .veta-qr__acciones {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
    }
    .veta-qr__caduca {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
    }
    .veta-qr__caduca,
    .veta-qr__nota {
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    :host > section > button,
    :host np-status-chip {
      justify-self: start;
    }
  `,
})
export class ActivacionQr {
  private readonly puerta = inject(PUERTA_ACTIVACION);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly documento = inject(DOCUMENT);

  readonly weddingId = input.required<string>();
  readonly slug = input.required<string>();
  readonly activada = input(false);
  /** Al reiniciar, el panel tiene que volver a leer la boda: ya no está activada. */
  readonly reiniciada = output<void>();

  protected readonly pasos = ['generar', 'ensenar', 'escanear', 'guardar', 'publicar'] as const;
  protected readonly avisos = ['unSoloUso', 'quienPrimero', 'perderlo'] as const;

  protected readonly generando = signal(false);
  protected readonly fallo = signal<FalloActivacion | null>(null);
  protected readonly svg = signal<SafeHtml | null>(null);
  protected readonly caducaEn = signal('');
  protected readonly copiado = signal(false);
  protected readonly confirmandoReinicio = signal(false);

  private enlace = '';
  private svgCrudo = '';

  protected async generar(reiniciar: boolean): Promise<void> {
    this.fallo.set(null);
    this.generando.set(true);
    const resultado = await this.puerta.crear(this.weddingId(), reiniciar);
    this.generando.set(false);

    if (!resultado.ok) {
      this.fallo.set(resultado.fallo);
      return;
    }

    const { location } = this.documento;
    this.enlace = enlaceDeActivacion(
      location.protocol,
      location.host,
      this.slug(),
      resultado.codigo,
    );
    const { renderSVG } = await import('uqr');
    this.svgCrudo = renderSVG(this.enlace, { ecc: 'M', border: 2 });
    // El SVG lo genera la librería en este navegador a partir de nuestro propio
    // texto: no hay nada de fuera que sanear. Angular, sin esto, quitaría el <svg>.
    this.svg.set(this.sanitizer.bypassSecurityTrustHtml(this.svgCrudo));
    this.caducaEn.set(fechaLarga(resultado.caducaEn.slice(0, 10)));
    this.confirmandoReinicio.set(false);
    if (reiniciar) this.reiniciada.emit();
  }

  protected descargar(): void {
    const url = URL.createObjectURL(new Blob([this.svgCrudo], { type: 'image/svg+xml' }));
    const a = this.documento.createElement('a');
    a.href = url;
    a.download = `qr-activacion-${this.slug()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  protected async copiar(): Promise<void> {
    await navigator.clipboard?.writeText(this.enlace);
    this.copiado.set(true);
  }
}
