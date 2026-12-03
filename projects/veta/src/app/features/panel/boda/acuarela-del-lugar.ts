import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import type { TipoLugar } from '../../../core/bodas/bodas-gateway';
import { BodasStore } from '../bodas/bodas.store';
import { CampoImagen } from '../galeria/campo-imagen';
import { WebBodaStore } from './web-boda.store';

/**
 * La acuarela de la iglesia o la hacienda de esta boda, guardada en el
 * catálogo para las siguientes (V-20, opción C: «asociar la acuarela a este
 * lugar»). Es la que sale primero al buscar por ese sitio en la galería y la
 * que «Usar la acuarela de…» pone de un toque en otra boda.
 *
 * Es del sitio, no de la boda: cambiarla aquí no cambia ninguna web.
 */
@Component({
  selector: 'veta-acuarela-del-lugar',
  imports: [TranslocoDirective, NpAlert, NpIcon, CampoImagen],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (lugar(); as l) {
      <section class="va" *transloco="let t; prefix: 'veta.web.acuarelaLugar'">
        <h3>
          <np-icon [name]="tipo() === 'iglesia' ? 'church' : 'tent'" />
          {{ t('titulo', { lugar: l.nombre }) }}
        </h3>
        <p class="va__ayuda">{{ t('ayuda', { lugar: l.nombre }) }}</p>
        <veta-campo-imagen
          [etiqueta]="t('etiqueta', { lugar: l.nombre })"
          [imagenId]="l.imagenId ?? null"
          [weddingId]="web.weddingId()"
          [nombreBoda]="web.nombreBoda()"
          (cambio)="guardar(l.id, $event)"
        />
        @if (fallo()) {
          <np-alert status="declined" [heading]="t('fallo')" />
        }
      </section>
    }
  `,
  styles: `
    .va {
      display: grid;
      gap: var(--np-space-2);
      margin-block: var(--np-space-4);
      padding: var(--np-space-4);
      border: 1px dashed var(--np-surface-border);
      border-radius: var(--np-radius-md);
    }
    .va h3 {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      margin: 0;
      font-size: var(--np-text-base);
    }
    .va__ayuda {
      margin: 0;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
  `,
})
export class AcuarelaDelLugar {
  protected readonly web = inject(WebBodaStore);
  private readonly bodas = inject(BodasStore, { optional: true });
  private readonly bodaActiva = inject(BODA_ACTIVA);

  readonly tipo = input.required<TipoLugar>();

  protected readonly fallo = signal(false);

  /** El sitio del catálogo que tiene esta boda, si tiene. */
  protected readonly lugar = computed(() => {
    if (!this.bodas) return undefined;
    const boda = this.bodas.guardada(this.bodaActiva() ?? '');
    return this.bodas.lugar(this.tipo() === 'iglesia' ? boda?.iglesiaId : boda?.haciendaId);
  });

  protected async guardar(id: string, imagenId: string | null): Promise<void> {
    if (!this.bodas) return;
    this.fallo.set(!(await this.bodas.guardarImagenDeLugar(id, imagenId)).ok);
  }
}
