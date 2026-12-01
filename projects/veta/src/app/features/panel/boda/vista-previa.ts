import { NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  output,
  signal,
  viewChild,
  type AfterViewInit,
  type Type,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { variablesDeMarca } from '@nupcialis/core/tenant/marca';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { BodaStore } from '@nupcialis/features/panel/boda.store';
import { plantillaDe } from '@nupcialis/features/public-site/plantillas/catalogo';
import { cargarPlantilla } from '@nupcialis/features/public-site/plantillas/cargador';
import { Fuentes } from '@nupcialis/features/public-site/plantillas/fuentes';
import { PUERTA_REGALOS_ABIERTOS } from '@nupcialis/core/regalos/regalos-abiertos-gateway';
import { OPCIONES_WEB } from '@nupcialis/features/public-site/secciones/opciones-web';
import { SUSTITUTOS_DE_SECCION } from '@nupcialis/features/public-site/secciones/sustitutos';

import { DatosWeb } from '../../web/secciones/datos-web';
import { FuentesWeb } from '../../web/secciones/fuentes-web';
import { OPCIONES_WEB_VETA, sustitutosVeta } from '../../web/secciones/sustitutos-veta';
import { PUERTA_CONFIRMACION_PUBLICA } from '../../../core/confirmaciones/confirmacion-publica-gateway';
import { DatosDeLaPrevia, formularioDeLaPrevia, regalosDeLaPrevia } from './datos-de-la-previa';
import { exportarAPdf } from './exportar-pdf';

type Dispositivo = 'movil' | 'ordenador';

/**
 * La web de la boda tal y como va quedando, mientras Carmen la monta.
 *
 * Es la plantilla de verdad, con las secciones propias de Veta (programa,
 * «Cómo llegar», texto de portada), la paleta y las fuentes, pintada con lo
 * que hay en el panel **ahora**: no hace falta publicar ni esperar a nada.
 * En móvil (lo que verán casi todos los invitados) o a lo ancho.
 *
 * Solo para mirar: el contenido está `inert`, así que un enlace de la web no
 * saca a Carmen del panel.
 */
@Component({
  selector: 'veta-vista-previa',
  imports: [NgComponentOutlet, TranslocoDirective, NpButton, NpIcon],
  providers: [
    { provide: DatosWeb, useFactory: () => new DatosDeLaPrevia() },
    FuentesWeb,
    { provide: SUSTITUTOS_DE_SECCION, useFactory: sustitutosVeta },
    { provide: OPCIONES_WEB, useValue: OPCIONES_WEB_VETA },
    { provide: PUERTA_REGALOS_ABIERTOS, useFactory: regalosDeLaPrevia },
    { provide: PUERTA_CONFIRMACION_PUBLICA, useFactory: formularioDeLaPrevia },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cerrar.emit()' },
  template: `
    <div
      class="vp"
      role="dialog"
      aria-modal="true"
      [attr.aria-label]="t('titulo')"
      *transloco="let t; prefix: 'veta.previa'"
    >
      <header class="vp__barra">
        <strong>{{ t('titulo') }}</strong>
        <div class="vp__dispositivos" role="radiogroup" [attr.aria-label]="t('dispositivo')">
          @for (d of dispositivos; track d) {
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="dispositivo() === d"
              (click)="dispositivo.set(d)"
            >
              {{ t(d) }}
            </button>
          }
        </div>
        <span class="vp__nota">{{ t('nota') }}</span>
        <button
          npButton
          variant="secondary"
          type="button"
          [disabled]="exportando() || !plantilla()"
          (click)="exportar()"
        >
          <np-icon name="file-pdf" />
          {{ exportando() ? t('exportando') : t('exportar') }}
        </button>
        <button #cerrarBoton npButton variant="secondary" type="button" (click)="cerrar.emit()">
          <np-icon name="x" />
          {{ t('cerrar') }}
        </button>
      </header>
      <div class="vp__escenario" #escenario>
        <div
          #marco
          class="vp__marco"
          [class.vp__marco--movil]="dispositivo() === 'movil'"
          [style]="estilo()"
        >
          <div inert>
            @if (plantilla(); as componente) {
              <ng-container *ngComponentOutlet="componente; inputs: { datos: datos.portada() }" />
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .vp {
      position: fixed;
      inset: 0;
      z-index: 50;
      display: grid;
      grid-template-rows: auto 1fr;
      background: var(--np-surface-canvas);
    }
    .vp__barra {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-3);
      padding: var(--np-space-2) var(--np-space-4);
      border-block-end: 1px solid var(--np-surface-border);
      background: var(--np-surface-surface);
    }
    .vp__nota {
      flex: 1;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .vp__dispositivos {
      display: inline-flex;
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      overflow: hidden;
    }
    .vp__dispositivos button {
      min-block-size: var(--np-tap-target);
      padding-inline: var(--np-space-3);
      border: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .vp__dispositivos button[aria-checked='true'] {
      background: var(--np-surface-text);
      color: var(--np-surface-canvas);
    }
    .vp__escenario {
      overflow: auto;
      padding: var(--np-space-4);
    }
    /*
     * Contenedor: las plantillas miden sus títulos en \`cqi\` (y no en \`vw\`), así
     * que en el marco de «Móvil» se ven como en un móvil y no con el tamaño de
     * la pantalla del ordenador. En la web de verdad no hay contenedor y \`cqi\`
     * vale lo que el ancho de la pantalla.
     */
    .vp__marco {
      container-type: inline-size;
      min-block-size: 100%;
      margin-inline: auto;
      overflow: hidden;
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-lg);
      background: var(--np-marca-background, #fff);
      box-shadow: 0 8px 32px rgb(0 0 0 / 12%);
    }
    .vp__marco--movil {
      inline-size: 390px;
      max-inline-size: 100%;
      border-radius: 2rem;
    }
  `,
})
export class VistaPrevia implements AfterViewInit {
  protected readonly datos = inject(DatosWeb) as DatosDeLaPrevia;
  private readonly boda = inject(BodaStore);
  private readonly fuentesPlantilla = inject(Fuentes);
  private readonly fuentesWeb = inject(FuentesWeb);

  readonly cerrar = output();

  protected readonly dispositivos: readonly Dispositivo[] = ['movil', 'ordenador'];
  protected readonly dispositivo = signal<Dispositivo>('movil');
  protected readonly plantilla = signal<Type<unknown> | null>(null);
  private readonly cerrarBoton = viewChild<ElementRef<HTMLButtonElement>>('cerrarBoton');
  private readonly marco = viewChild<ElementRef<HTMLElement>>('marco');
  private readonly escenario = viewChild<ElementRef<HTMLElement>>('escenario');
  protected readonly exportando = signal(false);

  protected readonly estilo = computed(() => ({
    ...variablesDeMarca(this.boda.boda()?.palette ?? null),
    ...this.fuentesWeb.aplicar(
      this.datos.fuentes(),
      Object.values(this.datos.textos()).map((t) => t?.fuente ?? null),
    ),
  }));

  constructor() {
    const p = plantillaDe(this.boda.boda()?.templateId);
    this.fuentesPlantilla.cargar(p);
    void cargarPlantilla(p.id).then((c) => this.plantilla.set(c));
  }

  /**
   * El diálogo de imprimir del navegador con la web tal como se ve en el
   * marco (móvil u ordenador): ahí se elige «Guardar como PDF».
   */
  protected async exportar(): Promise<void> {
    const marco = this.marco()?.nativeElement;
    if (!marco || this.exportando()) return;
    this.exportando.set(true);
    try {
      const pareja = this.boda.boda()?.pareja;
      const novios = [pareja?.partnerA, pareja?.partnerB].filter(Boolean).join(' y ');
      await exportarAPdf(marco, {
        titulo: novios ? `Web de ${novios}` : 'Web de la boda',
        escenario: this.escenario()?.nativeElement ?? null,
      });
    } finally {
      this.exportando.set(false);
    }
  }

  ngAfterViewInit(): void {
    this.cerrarBoton()?.nativeElement.focus();
  }
}
