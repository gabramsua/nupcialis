import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { DATOS_LEGALES, legalesCompletos } from '../../../dominio/datos-legales';
import { HOJA } from '../compartidos/hoja';

/**
 * La política de privacidad de las webs de boda: qué se hace con lo que un
 * invitado manda en el formulario. La misma en todas las bodas; quien responde
 * es Veta (`dominio/datos-legales.ts`). Se llega desde el pie de la web.
 */
@Component({
  selector: 'veta-privacidad',
  imports: [TranslocoDirective, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="vh vp" *transloco="let t; prefix: 'veta.privacidad'">
      <p class="vh__antetitulo">
        <a routerLink="/">{{ t('volver') }}</a>
      </p>
      <h1>{{ t('titulo') }}</h1>
      @if (completos) {
        <section>
          <h2>{{ t('responsable.titulo') }}</h2>
          <p>{{ t('responsable.texto') }}</p>
          <ul>
            <li>{{ datos.titular }}</li>
            <li>{{ t('nif', { nif: datos.nif }) }}</li>
            <li>{{ datos.domicilio }}</li>
            <li>
              <a [href]="'mailto:' + datos.correo">{{ datos.correo }}</a>
            </li>
          </ul>
        </section>
        <section>
          <h2>{{ t('datos.titulo') }}</h2>
          <p>{{ t('datos.texto') }}</p>
          <p>{{ t('datos.salud') }}</p>
        </section>
        <section>
          <h2>{{ t('quien.titulo') }}</h2>
          <p>{{ t('quien.texto') }}</p>
        </section>
        <section>
          <h2>{{ t('base.titulo') }}</h2>
          <p>{{ t('base.texto') }}</p>
        </section>
        <section>
          <h2>{{ t('conservacion.titulo') }}</h2>
          <p>{{ t('conservacion.texto', { plazo: datos.conservacion }) }}</p>
        </section>
        <section>
          <h2>{{ t('proveedores.titulo') }}</h2>
          <p>{{ t('proveedores.texto') }}</p>
        </section>
        <section>
          <h2>{{ t('derechos.titulo') }}</h2>
          <p>{{ t('derechos.texto', { correo: datos.correo }) }}</p>
          <p>{{ t('derechos.aepd') }}</p>
        </section>
        <section>
          <h2>{{ t('cookies.titulo') }}</h2>
          <p>{{ t('cookies.texto') }}</p>
        </section>
      } @else {
        <p>{{ t('pendiente') }}</p>
      }
    </main>
  `,
  styles: [
    HOJA,
    `
      .vp section {
        margin-block-start: var(--np-space-5);
      }
      .vp h2 {
        margin: 0 0 var(--np-space-2);
        font-size: var(--np-text-lg);
      }
      .vp p,
      .vp ul {
        margin: 0 0 var(--np-space-3);
        line-height: 1.6;
      }
    `,
  ],
})
export class PrivacidadVeta {
  protected readonly datos = DATOS_LEGALES;
  protected readonly completos = legalesCompletos();
}
