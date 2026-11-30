import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
  type OnInit,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { PUERTA_RESPUESTAS } from '@nupcialis/core/rsvp/respuestas-gateway';
import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { BodaStore } from '@nupcialis/features/panel/boda.store';
import { PanelFaqs } from '@nupcialis/features/panel/faqs/faqs';
import { FaqsStore } from '@nupcialis/features/panel/faqs/faqs.store';
import { PreguntasRsvp } from '@nupcialis/features/panel/rsvp/preguntas';
import { PreguntasStore } from '@nupcialis/features/panel/rsvp/preguntas.store';
import { VARIANTE_PANEL, type VariantePanel } from '@nupcialis/features/panel/variante';

import type { TipoPlantilla } from '../../../core/firebase/plantillas.firestore';
import { INICIAR_PLANTILLA } from './iniciar';
import { RESPUESTAS_CERRADAS } from '../boda/variante-veta';

/** El editor de Nupcialis sin nada de boda: ni plazo, ni enlace a respuestas. */
const VARIANTE_PLANTILLA: VariantePanel = {
  enlace: () => null,
  accesoInvitados: false,
  acompanantes: false,
  fechaLimite: false,
  categoriasFaq: false,
};

/** El editor no mira la boda si no hay plazo; esto es lo poco que pide al construirse. */
const BODA_DE_PLANTILLA = { boda: signal(null), guardarFechaLimite: async () => false };

/**
 * Las plantillas del estudio (REQUISITOS de Veta §6.1 y §6.2): las preguntas
 * del formulario y las FAQ con las que nace cada boda, con **el mismo editor**
 * de Nupcialis. La «boda activa» es una marca: las puertas de la ruta escriben
 * en `plantillasFormulario` y `plantillasFaq`, no en ninguna boda.
 */
@Component({
  selector: 'veta-plantilla',
  imports: [TranslocoDirective, NpAlert, PreguntasRsvp, PanelFaqs],
  providers: [
    { provide: BODA_ACTIVA, useValue: signal('plantilla') },
    { provide: VARIANTE_PANEL, useValue: VARIANTE_PLANTILLA },
    { provide: BodaStore, useValue: BODA_DE_PLANTILLA },
    { provide: PUERTA_RESPUESTAS, useValue: RESPUESTAS_CERRADAS },
    PreguntasStore,
    FaqsStore,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.plantillas'">
      <h1>{{ t(tipo() + '.titulo') }}</h1>
      <p class="vp__intro">{{ t(tipo() + '.intro') }}</p>
      @if (fallo()) {
        <np-alert status="declined" [heading]="t('fallo')" />
      }
      @if (lista()) {
        @if (tipo() === 'formulario') {
          <np-preguntas-rsvp />
        } @else {
          <np-panel-faqs />
        }
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--np-space-4);
    }
    h1 {
      margin: 0;
    }
    .vp__intro {
      margin: 0;
      color: var(--np-surface-text-muted);
    }
  `,
})
export class PantallaPlantilla implements OnInit {
  private readonly iniciar = inject(INICIAR_PLANTILLA);

  readonly tipo = input.required<TipoPlantilla>();
  protected readonly lista = signal(false);
  protected readonly fallo = signal(false);

  async ngOnInit(): Promise<void> {
    // Primero se siembra, luego se pinta el editor: así carga lo sembrado.
    try {
      await this.iniciar(this.tipo());
    } catch {
      this.fallo.set(true);
    }
    this.lista.set(true);
  }
}
