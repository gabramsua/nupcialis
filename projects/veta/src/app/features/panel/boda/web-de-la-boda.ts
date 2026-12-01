import { ChangeDetectionStrategy, Component } from '@angular/core';

import { EditorSecciones } from '@nupcialis/features/panel/web/editor-secciones';
import { AJUSTE_DE_LA_PREVIA } from '@nupcialis/features/panel/web/datos-previa';
import type { DatosPortada } from '@nupcialis/features/public-site/plantillas/portada';

import { PROVEEDORES_DE_LA_PREVIA, usarEstiloDeLaPrevia } from './previa-comun';

/**
 * «La web» de una boda: el editor de secciones de Nupcialis, con su visor
 * pintando **lo de Veta** (sus secciones propias, sus opciones, la paleta y las
 * fuentes de Carmen). Sin esto el visor enseñaba lo de Nupcialis (por ejemplo,
 * las fichas del mapa en lugar de «Cómo llegar»), y no lo que verán los
 * invitados.
 *
 * Las variables de la paleta y las fuentes van en el anfitrión y bajan hasta
 * la plantilla del visor.
 */
@Component({
  selector: 'veta-web-de-la-boda',
  imports: [EditorSecciones],
  providers: [
    ...PROVEEDORES_DE_LA_PREVIA,
    // Una sola página y con slug: así los regalos se pintan dentro.
    {
      provide: AJUSTE_DE_LA_PREVIA,
      useValue: (d: DatosPortada): DatosPortada => ({
        ...d,
        slug: d.slug || 'previa',
        layout: 'onepage',
      }),
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style]': 'estilo()' },
  template: `<np-editor-secciones />`,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class WebDeLaBoda {
  protected readonly estilo = usarEstiloDeLaPrevia();
}
