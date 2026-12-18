import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import type { ResultadoTenant } from '@nupcialis/core/tenant/tenant-loader';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { estiloDeLaBoda } from '@nupcialis/features/public-site/tema';
import { OPCIONES_WEB } from '@nupcialis/features/public-site/secciones/opciones-web';
import { SUSTITUTOS_DE_SECCION } from '@nupcialis/features/public-site/secciones/sustitutos';
import { PublicShell } from '@nupcialis/layouts/public-shell/public-shell';

import { legalesCompletos } from '../../dominio/datos-legales';
import { FondoWeb, variablesDeFondo } from './compartidos/fondo-web';
import { recordado } from './compartidos/recuerdo';
import { DatosWeb } from './secciones/datos-web';
import { DatosWebVeta } from './secciones/datos-web-veta';
import { FuentesWeb } from './secciones/fuentes-web';
import { OPCIONES_WEB_VETA, sustitutosVeta } from './secciones/sustitutos-veta';
import { slugDelHost } from './compartidos/slug';
import { UBICACION } from './compartidos/ubicacion';

/**
 * La web de la boda: la de Nupcialis tal cual, y debajo la puerta de los novios
 * a sus confirmaciones, **solo en un móvil que ya tiene su enlace** (lo guardó
 * al activar o al abrirlo). Un invitado no la ve nunca: no hay nada que
 * enseñarle y no debe saber que existe una página de respuestas.
 *
 * El enlace no lleva el secreto: `/respuestas` lo coge del móvil.
 */
@Component({
  selector: 'veta-web',
  imports: [PublicShell, RouterLink, TranslocoDirective, NpIcon, FondoWeb],
  // El programa en imagen y «Cómo llegar» de Carmen, en lugar de los de
  // Nupcialis: las plantillas los encuentran aquí, en el inyector de arriba.
  providers: [
    DatosWebVeta,
    { provide: DatosWeb, useExisting: DatosWebVeta },
    FuentesWeb,
    { provide: SUSTITUTOS_DE_SECCION, useFactory: sustitutosVeta },
    { provide: OPCIONES_WEB, useValue: OPCIONES_WEB_VETA },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Los colores de la pareja, para que la puerta no desentone al pie de la web.
  host: { '[style]': 'estilo()' },
  template: `
    @if (fondo(); as f) {
      <veta-fondo-web [fondo]="f" />
    }
    <np-public-shell [tenant]="tenant()" />
    @if (esDeLosNovios) {
      <p class="vw" *transloco="let t; prefix: 'veta.web'">
        <a routerLink="/respuestas">
          <np-icon name="lock-simple" />
          {{ t('misRespuestas') }}
        </a>
        <small>{{ t('soloEnEsteMovil') }}</small>
      </p>
    }
    <!-- El pie: la política de privacidad (Gabriel, 2026-12-03). -->
    @if (hayPrivacidad) {
      <footer class="vw vw--pie" *transloco="let t; prefix: 'veta.privacidad'">
        <a routerLink="/privacidad">{{ t('enlace') }}</a>
      </footer>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .vw {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--np-space-1);
      margin: 0;
      padding: var(--np-space-5) var(--np-space-4) var(--np-space-6);
      background: var(--np-fondo-lienzo, var(--np-marca-background, var(--np-surface-canvas)));
      color: var(--np-marca-text, var(--np-surface-text));
      font-size: var(--np-text-sm);
    }
    .vw a {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-2);
      min-block-size: var(--np-tap-target);
      color: inherit;
    }
    .vw small {
      opacity: 0.7;
    }
    .vw--pie {
      padding-block: var(--np-space-3) var(--np-space-5);
      font-size: var(--np-text-xs);
    }
  `,
})
export class WebVeta {
  readonly tenant = input.required<ResultadoTenant>();
  private readonly datos = inject(DatosWebVeta);
  private readonly fuentesWeb = inject(FuentesWeb);
  /**
   * Colores de la boda y, si Carmen las eligió, sus fuentes: las variables se
   * heredan hasta la plantilla, que las usa en lugar de las suyas.
   */
  protected readonly fondo = this.datos.fondo;

  protected readonly estilo = computed(() => ({
    ...estiloDeLaBoda(this.tenant()),
    ...variablesDeFondo(this.fondo()),
    ...this.fuentesWeb.aplicar(
      this.datos.fuentes(),
      Object.values(this.datos.textos()).map((t) => t?.fuente ?? null),
    ),
  }));

  private readonly slug = slugDelHost(inject(UBICACION).hostname) ?? '';
  protected readonly esDeLosNovios = this.slug !== '' && recordado(this.slug) !== null;
  /** Hasta que no estén los datos de Veta, ni enlace ni página. */
  protected readonly hayPrivacidad = legalesCompletos();

  constructor() {
    effect(() => void this.datos.cargar(this.tenant()));
  }
}
