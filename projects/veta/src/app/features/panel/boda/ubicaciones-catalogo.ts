import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import type { UbicacionDelPanel } from '@nupcialis/core/mapa/ubicaciones-gateway';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { UbicacionesStore } from '@nupcialis/features/panel/mapa/ubicaciones.store';

import type { Lugar, UbicacionDeLugar } from '../../../core/bodas/bodas-gateway';
import { BodasStore } from '../bodas/bodas.store';

interface Fila {
  readonly lugar: Lugar;
  /** El sitio de esta boda que le corresponde (ceremonia o celebración). */
  readonly sitio: UbicacionDelPanel | undefined;
  readonly conChincheta: boolean;
  /** Se puede traer la del catálogo: la boda no tiene y el catálogo sí. */
  readonly usar: boolean;
  /** Se puede guardar en el catálogo: la boda tiene una distinta de la guardada. */
  readonly guardar: boolean;
}

/**
 * Las chinchetas del catálogo (§4.4) para la iglesia y la hacienda de la boda,
 * encima del mapa de «Cómo llegar». Sin chincheta no hay botón «Cómo llegar» en
 * la web, así que se pone una vez por sitio y las bodas siguientes nacen con
 * ella. Igual que el texto: guardar en el catálogo no toca las bodas que ya hay.
 */
@Component({
  selector: 'veta-ubicaciones-catalogo',
  imports: [TranslocoDirective, NpButton, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (filas().length > 0) {
      <ul class="vu" *transloco="let t; prefix: 'veta.ubicacionCatalogo'">
        @for (f of filas(); track f.lugar.id) {
          <li class="vu__fila">
            <span class="vu__estado">
              <np-icon
                [name]="f.conChincheta ? 'map-pin' : 'warning'"
                [weight]="f.conChincheta ? 'fill' : 'regular'"
              />
              <span>
                <strong>{{ f.lugar.nombre }}</strong>
                <small>{{ f.conChincheta ? t('conChincheta') : t('sinChincheta') }}</small>
              </span>
            </span>
            @if (f.usar && f.sitio) {
              <button
                npButton
                size="sm"
                variant="secondary"
                type="button"
                [disabled]="ocupado()"
                (click)="usar(f.lugar.id, f.sitio, f.lugar.ubicacion!)"
              >
                {{ t('usar') }}
              </button>
            }
            @if (f.guardar && f.sitio) {
              <button
                npButton
                size="sm"
                variant="ghost"
                type="button"
                [disabled]="ocupado()"
                (click)="guardar(f.lugar.id, f.sitio)"
              >
                {{ t('guardar', { nombre: f.lugar.nombre }) }}
              </button>
            }
            @if (hecho() === f.lugar.id) {
              <small role="status">{{ t('hecho') }}</small>
            } @else if (fallo() === f.lugar.id) {
              <small role="alert">{{ t('fallo') }}</small>
            }
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .vu {
      display: grid;
      gap: var(--np-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .vu__fila {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2) var(--np-space-3);
    }
    .vu__estado {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-2);
      margin-inline-end: auto;
    }
    .vu__estado > span {
      display: grid;
    }
    small {
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
  `,
})
export class UbicacionesCatalogo {
  private readonly bodas = inject(BodasStore);
  private readonly sitios = inject(UbicacionesStore);
  private readonly bodaActiva = inject(BODA_ACTIVA);

  protected readonly ocupado = signal(false);
  protected readonly hecho = signal<string | null>(null);
  protected readonly fallo = signal<string | null>(null);

  protected readonly filas = computed<readonly Fila[]>(() => {
    const boda = this.bodas.guardada(this.bodaActiva() ?? '');
    const pares = [
      { lugar: this.bodas.lugar(boda?.iglesiaId), tipo: 'ceremonia' },
      { lugar: this.bodas.lugar(boda?.haciendaId), tipo: 'banquete' },
    ] as const;
    return pares.flatMap(({ lugar, tipo }) => {
      if (!lugar) return [];
      const sitio = this.sitios.ubicaciones().find((u) => u.type === tipo);
      const conChincheta = sitio?.lat != null && sitio.lng != null;
      const guardada = lugar.ubicacion ?? null;
      return [
        {
          lugar,
          sitio,
          conChincheta,
          usar: !conChincheta && guardada !== null,
          guardar:
            conChincheta &&
            (guardada === null || guardada.lat !== sitio.lat || guardada.lng !== sitio.lng),
        },
      ];
    });
  });

  /** Pone en esta boda la chincheta (y la dirección, si no tenía) del catálogo. */
  protected async usar(
    id: string,
    sitio: UbicacionDelPanel,
    guardada: UbicacionDeLugar,
  ): Promise<void> {
    await this.hacer(id, async () => {
      const r = await this.sitios.guardar({
        ...sitio,
        lat: guardada.lat,
        lng: guardada.lng,
        address: sitio.address || guardada.direccion,
      });
      return r.ok;
    });
  }

  protected async guardar(id: string, sitio: UbicacionDelPanel): Promise<void> {
    if (sitio.lat == null || sitio.lng == null) return;
    const { lat, lng } = sitio;
    await this.hacer(id, async () => {
      const r = await this.bodas.guardarUbicacionDeLugar(id, {
        lat,
        lng,
        direccion: sitio.address,
      });
      return r.ok;
    });
  }

  private async hacer(clave: string, accion: () => Promise<boolean>): Promise<void> {
    this.ocupado.set(true);
    this.hecho.set(null);
    this.fallo.set(null);
    try {
      if (await accion()) this.hecho.set(clave);
      else this.fallo.set(clave);
    } finally {
      this.ocupado.set(false);
    }
  }
}
