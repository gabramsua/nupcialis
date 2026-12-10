import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { AccesoStore } from './acceso/acceso.store';
import { AvisosDelPanel } from './avisos/avisos.store';
import { PUERTA_SUPERADMIN } from '../../core/superadmin/superadmin-gateway';
import { MENU } from './menu';

const ACCESO_APUNTADO = 'veta.acceso.apuntado';

/**
 * El panel de Carmen. Misma estética que el panel de la pareja de Nupcialis
 * (REQUISITOS de Veta §9): cabecera, menú en fila deslizable en móvil y en
 * columna a partir de tableta, y el activo marcado por fondo, peso y barra, no
 * solo por color.
 *
 * El badge de avisos lleva número y texto para lectores de pantalla: el rojo
 * solo no es información.
 */
@Component({
  selector: 'veta-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, TranslocoDirective, NpButton, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <header class="veta-shell__cabecera">
        <span class="veta-shell__marca">
          <np-icon name="flower" weight="fill" />
          {{ t('veta.app') }}
        </span>
        <span class="veta-shell__quien">{{ acceso.sesion().email }}</span>
        <button npButton size="sm" variant="ghost" type="button" (click)="salir()">
          <np-icon name="sign-out" />
          {{ t('veta.acceso.salir') }}
        </button>
      </header>

      <div class="veta-shell__cuerpo">
        <nav class="veta-shell__menu" [attr.aria-label]="t('veta.menu.navegacion')">
          @for (entrada of menu(); track entrada.clave) {
            <a
              class="veta-shell__enlace"
              [routerLink]="entrada.ruta"
              routerLinkActive="veta-shell__enlace--activo"
              ariaCurrentWhenActive="page"
            >
              <np-icon [name]="entrada.icono" />
              <span class="veta-shell__nombre">{{ t('veta.menu.' + entrada.clave) }}</span>
              @if (entrada.clave === 'avisos' && avisos.badge() > 0) {
                <!-- El número se ve; la frase entera la oye el lector de pantalla. -->
                <span class="veta-shell__badge">
                  <span aria-hidden="true">{{ avisos.badge() }}</span>
                  <span class="veta-shell__oculto">{{
                    t('veta.avisos.badge', { n: avisos.badge() })
                  }}</span>
                </span>
              }
            </a>
          }
        </nav>

        <main class="veta-shell__contenido">
          <router-outlet />
        </main>
      </div>
    </ng-container>
  `,
  styles: `
    :host {
      display: block;
      min-block-size: 100dvh;
      background: var(--np-surface-canvas);
    }
    .veta-shell__cabecera {
      display: flex;
      align-items: center;
      gap: var(--np-space-3);
      padding: var(--np-space-3) var(--np-space-4);
      border-block-end: 1px solid var(--np-surface-border);
      background: var(--np-surface-surface);
    }
    .veta-shell__quien {
      margin-inline-start: auto;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .veta-shell__marca {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-2);
      font-weight: var(--np-weight-semibold);
    }
    .veta-shell__marca np-icon {
      color: var(--np-cat-rosa);
    }
    .veta-shell__cuerpo {
      display: grid;
      gap: var(--np-space-4);
      padding: var(--np-space-4);
    }
    .veta-shell__menu {
      display: flex;
      gap: var(--np-space-2);
      overflow-x: auto;
      padding-block-end: var(--np-space-2);
    }
    .veta-shell__enlace {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-2);
      flex-shrink: 0;
      min-block-size: 2.75rem;
      padding-inline: var(--np-space-3);
      border-radius: var(--np-radius-md);
      color: var(--np-surface-text);
      text-decoration: none;
      font-size: var(--np-text-sm);
      white-space: nowrap;
    }
    .veta-shell__enlace:hover {
      background: var(--np-surface-alt);
    }
    .veta-shell__enlace--activo {
      background: var(--np-surface-alt);
      font-weight: var(--np-weight-bold);
      box-shadow: inset 0 -3px 0 var(--np-cat-rosa);
    }
    .veta-shell__badge {
      display: inline-grid;
      place-items: center;
      min-inline-size: 1.5rem;
      block-size: 1.5rem;
      padding-inline: var(--np-space-1);
      border-radius: var(--np-radius-full);
      background: var(--np-declined-solid);
      color: var(--np-surface-surface);
      font-size: var(--np-text-xs);
      font-weight: var(--np-weight-bold);
    }
    .veta-shell__oculto {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .veta-shell__contenido {
      display: flex;
      flex-direction: column;
      gap: var(--np-space-4);
      min-inline-size: 0;
    }
    @media (min-width: 48rem) {
      .veta-shell__cuerpo {
        grid-template-columns: 14rem minmax(0, 1fr);
        align-items: start;
        padding: var(--np-space-5);
      }
      .veta-shell__menu {
        flex-direction: column;
        overflow-x: visible;
        padding-block-end: 0;
      }
      .veta-shell__enlace--activo {
        box-shadow: inset 4px 0 0 var(--np-cat-rosa);
      }
      .veta-shell__nombre {
        margin-inline-end: auto;
      }
    }
  `,
})
export class VetaShell {
  protected readonly avisos = inject(AvisosDelPanel);
  protected readonly acceso = inject(AccesoStore);
  private readonly router = inject(Router);
  private readonly superadmin = inject(PUERTA_SUPERADMIN, { optional: true });

  /** El menú, con «Superadmin» solo para Gabriel. */
  protected readonly menu = computed(() =>
    MENU.filter((e) => !e.soloSuperadmin || this.acceso.sesion().rol === 'superadmin'),
  );

  constructor() {
    // Un acceso por sesión del navegador, para el registro del superadmin.
    try {
      if (this.superadmin && !sessionStorage.getItem(ACCESO_APUNTADO)) {
        sessionStorage.setItem(ACCESO_APUNTADO, '1');
        void this.superadmin.registrarAcceso();
      }
    } catch {
      // Sin sessionStorage (modo privado estricto): no se apunta, y no pasa nada.
    }
  }

  protected async salir(): Promise<void> {
    await this.acceso.salir();
    await this.router.navigateByUrl('/webs/entrar');
  }
}
