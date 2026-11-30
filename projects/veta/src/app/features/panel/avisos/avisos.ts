import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpEmptyState } from '@nupcialis/design-system/components/empty-state/empty-state';
import { NpField } from '@nupcialis/design-system/components/field/field';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpStatusChip } from '@nupcialis/design-system/components/status-chip/status-chip';
import type { NpStatus } from '@nupcialis/design-system/tokens/semantic.generated';
import type { NpIconName } from '@nupcialis/design-system/icons/icon-name.generated';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { validarUmbral, type TipoAviso, type UmbralesAvisos } from '../../../dominio/avisos';
import { BodasStore } from '../bodas/bodas.store';
import { fechaLarga } from '../bodas/lista-bodas';
import { AvisosDelPanel } from './avisos.store';

const ASPECTO: Record<TipoAviso, { readonly chip: NpStatus; readonly icono: NpIconName }> = {
  web: { chip: 'declined', icono: 'eye' },
  acuarelas: { chip: 'attention', icono: 'palette' },
  activar: { chip: 'attention', icono: 'qr-code' },
  archivar: { chip: 'info', icono: 'archive' },
};

/**
 * Los avisos (REQUISITOS de Veta §8): qué boda necesita qué, del más urgente
 * al menos, y los tres umbrales que los disparan, en la misma pantalla.
 *
 * Cada aviso dice qué es con icono, chip y texto —«Faltan 12 días»—, y lleva
 * a la boda que lo resuelve.
 */
@Component({
  selector: 'veta-avisos',
  imports: [
    RouterLink,
    TranslocoDirective,
    NpButton,
    NpEmptyState,
    NpField,
    NpInput,
    NpStatusChip,
    NpIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.avisos'">
      <h1>{{ t('titulo') }}</h1>

      @if (filas().length === 0) {
        <np-empty-state
          icon="check-circle"
          [title]="t('ninguno')"
          [description]="t('ningunoTexto')"
        />
      } @else {
        <ul class="veta-avisos__lista">
          @for (fila of filas(); track fila.clave) {
            <li class="veta-avisos__fila">
              <np-icon [name]="fila.icono" />
              <span class="veta-avisos__que">
                <a [routerLink]="['/webs/bodas', fila.bodaId]">{{
                  t('pareja', { novio: fila.novio, novia: fila.novia })
                }}</a>
                <small>{{ fila.fecha }}</small>
              </span>
              <np-status-chip [status]="fila.chip" [label]="t('tipo.' + fila.tipo)" />
              <span class="veta-avisos__dias">
                {{
                  fila.dias >= 0 ? t('faltan', { n: fila.dias }) : t('pasaron', { n: -fila.dias })
                }}
              </span>
            </li>
          }
        </ul>
      }

      <details class="veta-avisos__ajustes">
        <summary>
          <np-icon name="gear" />
          <span>{{ t('umbrales.titulo') }}</span>
          <np-icon class="veta-avisos__flecha" name="caret-down" />
        </summary>
        <form class="veta-avisos__umbrales" (submit)="guardar($event)">
          <p>{{ t('umbrales.intro') }}</p>
          @for (clave of claves; track clave) {
            <np-field
              [label]="t('umbrales.' + clave)"
              [error]="errores()[clave] ? t('umbrales.error') : null"
            >
              <input
                npInput
                type="number"
                min="0"
                max="365"
                inputmode="numeric"
                [value]="borrador()[clave]"
                (input)="cambiar(clave, $event)"
              />
            </np-field>
          }
          <button npButton variant="primary" type="submit" [disabled]="hayErrores()">
            <np-icon name="check" />
            {{ t('umbrales.guardar') }}
          </button>
          @if (guardado() === 'si') {
            <p role="status" class="veta-avisos__guardado">
              <np-icon name="check-circle" /> {{ t('umbrales.guardado') }}
            </p>
          } @else if (guardado() === 'error') {
            <p role="alert" class="veta-avisos__error">
              <np-icon name="x-circle" /> {{ t('umbrales.noGuardado') }}
            </p>
          }
        </form>
      </details>
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--np-space-4);
    }
    h1 {
      margin: 0;
      font-size: var(--np-text-xl);
    }
    p {
      margin: 0;
      color: var(--np-surface-text-muted);
    }
    .veta-avisos__lista {
      display: grid;
      gap: var(--np-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .veta-avisos__fila {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2) var(--np-space-3);
      padding: var(--np-space-3) var(--np-space-4);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
    }
    .veta-avisos__que {
      display: grid;
      margin-inline-end: auto;
    }
    .veta-avisos__que a {
      font-weight: var(--np-weight-semibold);
      color: var(--np-surface-text);
    }
    .veta-avisos__que small,
    .veta-avisos__dias {
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .veta-avisos__ajustes {
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
    }
    .veta-avisos__ajustes summary {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      min-block-size: 3rem;
      padding: var(--np-space-3) var(--np-space-4);
      font-weight: var(--np-weight-semibold);
      cursor: pointer;
      list-style: none;
    }
    .veta-avisos__ajustes summary::-webkit-details-marker {
      display: none;
    }
    .veta-avisos__flecha {
      margin-inline-start: auto;
      transition: transform 0.15s;
    }
    .veta-avisos__ajustes[open] .veta-avisos__flecha {
      transform: rotate(180deg);
    }
    .veta-avisos__umbrales {
      display: grid;
      gap: var(--np-space-3);
      padding: 0 var(--np-space-4) var(--np-space-4);
    }
    .veta-avisos__umbrales button {
      justify-self: start;
    }
    .veta-avisos__guardado,
    .veta-avisos__error {
      display: inline-flex;
      gap: var(--np-space-1);
      align-items: center;
      color: var(--np-confirmed-fg);
    }
    .veta-avisos__error {
      color: var(--np-declined-fg);
    }
  `,
})
export class PantallaAvisos {
  private readonly avisos = inject(AvisosDelPanel);
  private readonly bodas = inject(BodasStore);

  protected readonly claves: readonly (keyof UmbralesAvisos)[] = [
    'acuarelasDias',
    'webDias',
    'archivarDias',
  ];

  // Sigue a los umbrales guardados (llegan de Firestore después de pintar) y
  // se puede editar encima: lo que hace `linkedSignal`.
  protected readonly borrador = linkedSignal<Record<keyof UmbralesAvisos, string>>(() =>
    this.comoTexto(this.avisos.umbrales()),
  );
  protected readonly guardado = signal<'si' | 'error' | null>(null);

  protected readonly errores = computed(() => {
    const b = this.borrador();
    return Object.fromEntries(
      this.claves.map((c) => [c, validarUmbral(b[c] === '' ? NaN : Number(b[c])) !== null]),
    ) as Record<keyof UmbralesAvisos, boolean>;
  });
  protected readonly hayErrores = computed(() => Object.values(this.errores()).some(Boolean));

  protected readonly filas = computed(() =>
    this.avisos.avisos().map((aviso) => {
      const boda = this.bodas.bodas().find((b) => b.id === aviso.bodaId);
      return {
        ...aviso,
        ...ASPECTO[aviso.tipo],
        clave: `${aviso.bodaId}:${aviso.tipo}`,
        novio: boda?.novio ?? '',
        novia: boda?.novia ?? '',
        fecha: boda ? fechaLarga(boda.fecha) : '',
      };
    }),
  );

  protected cambiar(clave: keyof UmbralesAvisos, evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.borrador.update((b) => ({ ...b, [clave]: valor }));
    this.guardado.set(null);
  }

  protected async guardar(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.hayErrores()) return;
    const b = this.borrador();
    const ok = await this.avisos.guardarUmbrales({
      acuarelasDias: Number(b.acuarelasDias),
      webDias: Number(b.webDias),
      archivarDias: Number(b.archivarDias),
    });
    this.guardado.set(ok ? 'si' : 'error');
  }

  private comoTexto(u: UmbralesAvisos): Record<keyof UmbralesAvisos, string> {
    return {
      acuarelasDias: String(u.acuarelasDias),
      webDias: String(u.webDias),
      archivarDias: String(u.archivarDias),
    };
  }
}
