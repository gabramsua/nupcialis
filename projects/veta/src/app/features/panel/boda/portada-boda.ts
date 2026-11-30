import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';

import { CampoImagen } from '../galeria/campo-imagen';
import { TextoBoda } from './texto-boda';
import { WebBodaStore } from './web-boda.store';

/** «Acuarelas»: la portada de la boda y el camino a su carpeta de la galería. */
@Component({
  selector: 'veta-portada-boda',
  imports: [TranslocoDirective, RouterLink, NpAlert, CampoImagen, TextoBoda],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t; prefix: 'veta.web'" class="vb">
      <h2>{{ t('portada.titulo') }}</h2>
      <p class="vb__ayuda">{{ t('portada.ayuda') }}</p>
      @if (web.fallo()) {
        <np-alert status="declined" [heading]="t('falloGuardar')" />
      }
      <veta-campo-imagen
        [etiqueta]="t('portada.imagen')"
        [imagenId]="web.web().portadaId"
        [weddingId]="web.weddingId()"
        [nombreBoda]="web.nombreBoda()"
        (cambio)="web.cambiar((w) => ({ ...w, portadaId: $event }))"
      />
      <veta-texto-boda cual="portada" />
      <p class="vb__ayuda">
        {{ t('portada.galeria') }}
        <a routerLink="/webs/galeria">{{ t('portada.irGaleria') }}</a>
      </p>
    </section>
  `,
  styleUrl: './web-boda.css',
})
export class PortadaBoda {
  protected readonly web = inject(WebBodaStore);
}
