import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpButton } from '../../../design-system/components/button/button';
import { NpInput } from '../../../design-system/components/field/input';
import { NpIcon } from '../../../design-system/icons/icon';
import { fechaLarga } from '../../../shared/fecha';
import { BodaStore } from '../boda.store';
import { VARIANTE_PANEL } from '../variante';
import { MENSAJE_GENERAL, enlaceWhatsApp, mensajeDeInvitacion } from '../invitados/invitacion';

/**
 * Mandar la web a todo el mundo, de una vez (D-52).
 *
 * Antes cada invitado tenía su botón de WhatsApp y su propio mensaje, y la
 * pareja acababa mandando doscientos. Ahora hay **uno**, aquí, junto a la web
 * que se manda: un mensaje, el enlace de la boda, y WhatsApp lo reparte a
 * quien se elija (un grupo, una conversación). Cada invitado se identifica al
 * abrirla.
 */
@Component({
  selector: 'np-compartir-web',
  imports: [NgTemplateOutlet, TranslocoDirective, NpButton, NpIcon, NpInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (plegado) {
        <!-- Plegado: es un paso de una vez, cuando la web ya está publicada. -->
        <details class="cw cw--plegado">
          <summary>
            <np-icon name="whatsapp-logo" />
            <span>{{ t('panel.compartirWeb.titulo') }}</span>
            <np-icon class="cw__flecha" name="caret-down" />
          </summary>
          <ng-container [ngTemplateOutlet]="contenido" />
        </details>
      } @else {
        <section class="cw">
          <h3>{{ t('panel.compartirWeb.titulo') }}</h3>
          <ng-container [ngTemplateOutlet]="contenido" />
        </section>
      }

      <ng-template #contenido>
        <p>{{ t('panel.compartirWeb.ayuda') }}</p>

        <label>
          <span>{{ t('panel.compartirWeb.mensaje') }}</span>
          <textarea npInput rows="6" [value]="mensaje()" (input)="editar($event)"></textarea>
        </label>

        <div class="cw__acciones">
          <a
            npButton
            [href]="enlaceDeWhatsApp()"
            target="_blank"
            rel="noopener"
            data-testid="compartir-whatsapp"
          >
            <np-icon name="whatsapp-logo" />
            {{ t('panel.compartirWeb.whatsapp') }}
          </a>
          <button npButton variant="secondary" type="button" (click)="copiar(mensaje(), 'mensaje')">
            <np-icon name="copy" />
            {{
              copiado() === 'mensaje'
                ? t('panel.compartirWeb.copiado')
                : t('panel.compartirWeb.copiarMensaje')
            }}
          </button>
          <button
            npButton
            variant="ghost"
            type="button"
            (click)="copiar(enlaceDeLaWeb(), 'enlace')"
          >
            <np-icon name="link-simple" />
            {{
              copiado() === 'enlace'
                ? t('panel.compartirWeb.copiado')
                : t('panel.compartirWeb.copiarEnlace')
            }}
          </button>
        </div>
      </ng-template>
    </ng-container>
  `,
  styles: `
    .cw {
      display: flex;
      flex-direction: column;
      gap: var(--np-space-3);
      padding: var(--np-space-4);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-lg);
      background: var(--np-surface-surface);
    }
    .cw h3,
    .cw p {
      margin: 0;
    }
    .cw--plegado {
      padding-block: var(--np-space-2);
    }
    .cw--plegado[open] {
      padding-block-end: var(--np-space-4);
    }
    .cw--plegado summary {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      min-block-size: var(--np-tap-target);
      font-weight: var(--np-weight-semibold);
      cursor: pointer;
      list-style: none;
    }
    .cw--plegado summary::-webkit-details-marker {
      display: none;
    }
    .cw__flecha {
      margin-inline-start: auto;
      transition: transform 0.15s;
    }
    .cw--plegado[open] .cw__flecha {
      transform: rotate(180deg);
    }
    .cw p {
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .cw label {
      display: flex;
      flex-direction: column;
      gap: var(--np-space-1);
      font-size: var(--np-text-sm);
    }
    .cw__acciones {
      display: flex;
      flex-direction: column;
      gap: var(--np-space-2);
    }
    @media (min-width: 40rem) {
      .cw__acciones {
        flex-direction: row;
        flex-wrap: wrap;
      }
    }
  `,
})
export class NpCompartirWeb {
  private readonly boda = inject(BodaStore);
  private readonly otra = inject(VARIANTE_PANEL).compartirWeb;
  protected readonly plegado = this.otra?.plegado === true;
  /** Donde la pareja mira su panel es el enlace de su boda: de `location`, sin tablas de entornos. */
  private readonly origen = inject(DOCUMENT).location.origin.replace(/\/+$/, '') + '/';
  /** En otra app (Veta) el panel no vive en la boda: el enlace lo da la variante. */
  protected readonly enlaceDeLaWeb = computed(() =>
    this.otra ? this.otra.enlace(this.boda.boda()?.slug ?? '') : this.origen,
  );

  protected readonly copiado = signal<'mensaje' | 'enlace' | null>(null);

  /** Se rehace si cambian los datos de la boda; lo que teclee la pareja manda hasta entonces. */
  protected readonly mensaje = linkedSignal(() => {
    const boda = this.boda.boda();
    const pareja = boda?.pareja;

    return mensajeDeInvitacion(this.otra?.plantilla ?? MENSAJE_GENERAL, {
      nombre: '',
      novios: pareja ? [pareja.partnerA, pareja.partnerB].filter(Boolean).join(' y ') : '',
      fecha: boda?.weddingDate ? fechaLarga(boda.weddingDate, 'es') : '',
      enlace: this.enlaceDeLaWeb(),
    });
  });

  protected readonly enlaceDeWhatsApp = computed(() => enlaceWhatsApp(this.mensaje(), null));

  protected editar(evento: Event): void {
    this.mensaje.set((evento.target as HTMLTextAreaElement).value);
  }

  protected async copiar(texto: string, que: 'mensaje' | 'enlace'): Promise<void> {
    try {
      await navigator.clipboard.writeText(texto);
      this.copiado.set(que);
    } catch {
      // Sin permiso de portapapeles el texto está a la vista y se puede
      // seleccionar a mano: un error aquí asusta más que ayuda.
      this.copiado.set(null);
    }
  }
}
