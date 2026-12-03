import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { BodaStore } from '@nupcialis/features/panel/boda.store';

import { CampoImagen } from '../galeria/campo-imagen';
import { TextoBoda } from './texto-boda';
import { huecoDePortada } from '../../../dominio/medidas-imagenes';
import { WebBodaStore } from './web-boda.store';

/** «Acuarelas»: la portada de la boda y el camino a su carpeta de la galería. */
@Component({
  selector: 'veta-portada-boda',
  imports: [TranslocoDirective, NpAlert, CampoImagen, TextoBoda],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t; prefix: 'veta.web'" class="vb">
      <h2>{{ t('portada.titulo') }}</h2>
      <p class="vb__ayuda">
        {{ t('portada.ayuda') }} <br />
        {{ t('portada.galeria') }}
      </p>
      @if (web.fallo()) {
        <np-alert status="declined" [heading]="t('falloGuardar')" />
      }
      <veta-campo-imagen
        [etiqueta]="t('portada.imagen')"
        [pista]="t('medidas.portada.' + hueco())"
        [imagenId]="web.web().portadaId"
        [weddingId]="web.weddingId()"
        [nombreBoda]="web.nombreBoda()"
        (cambio)="web.cambiar((w) => ({ ...w, portadaId: $event }))"
      />
      <veta-texto-boda cual="portada" />
    </section>
  `,
  styleUrl: './web-boda.css',
})
export class PortadaBoda {
  protected readonly web = inject(WebBodaStore);
  private readonly boda = inject(BodaStore);
  /** Cómo pinta la plantilla de esta boda la portada, para decir qué medida necesita. */
  protected readonly hueco = computed(() => huecoDePortada(this.boda.boda()?.templateId));
}
