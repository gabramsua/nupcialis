import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { PanelCronologia } from '@nupcialis/features/panel/cronologia/cronologia';

import type { ModoPrograma } from '../../../dominio/web-veta';
import { CampoImagen } from '../galeria/campo-imagen';
import { WebBodaStore } from './web-boda.store';

/**
 * El programa (REQUISITOS de Veta §5.3): una imagen, que es lo normal, o el
 * timeline de la herramienta, elegido con un botón expreso. El timeline es el
 * de Nupcialis tal cual.
 */
@Component({
  selector: 'veta-programa-boda',
  imports: [TranslocoDirective, NpAlert, CampoImagen, PanelCronologia],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t; prefix: 'veta.web'" class="vb">
      <h2>{{ t('programa.titulo') }}</h2>
      @if (web.fallo()) {
        <np-alert status="declined" [heading]="t('falloGuardar')" />
      }
      <fieldset class="vb__modos">
        <legend>{{ t('programa.como') }}</legend>
        @for (m of modos; track m) {
          <label class="vb__modo">
            <input
              type="radio"
              name="modo-programa"
              [value]="m"
              [checked]="web.web().programa.modo === m"
              (change)="poner(m)"
            />
            {{ t('programa.modo.' + m) }}
          </label>
        }
      </fieldset>

      @if (web.web().programa.modo === 'imagen') {
        <veta-campo-imagen
          [etiqueta]="t('programa.imagen')"
          [pista]="t('medidas.entera')"
          [imagenId]="web.web().programa.imagenId"
          [weddingId]="web.weddingId()"
          [nombreBoda]="web.nombreBoda()"
          (cambio)="web.cambiar((w) => ({ ...w, programa: { ...w.programa, imagenId: $event } }))"
        />
        @if (!web.web().programa.imagenId) {
          <p class="vb__ayuda">{{ t('programa.sinImagen') }}</p>
        }
      }
    </section>
    @if (web.web().programa.modo === 'timeline') {
      <np-panel-cronologia />
    }
  `,
  styleUrl: './web-boda.css',
})
export class ProgramaBoda {
  protected readonly web = inject(WebBodaStore);
  protected readonly modos: readonly ModoPrograma[] = ['imagen', 'timeline'];

  protected poner(modo: ModoPrograma): void {
    void this.web.cambiar((w) => ({ ...w, programa: { ...w.programa, modo } }));
  }
}
