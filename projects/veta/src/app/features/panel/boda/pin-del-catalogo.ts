import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import type { ColocarPin, PinEnEdicion } from '@nupcialis/features/panel/mapa/extra-del-pin';

import { BodasStore } from '../bodas/bodas.store';

/**
 * Debajo del pin, en el popup de una ubicación (`EXTRA_DEL_PIN`): la chincheta
 * de la iglesia o la hacienda del catálogo (§4.4).
 *
 * - Con pin puesto y distinto del guardado: «Guardar esta ubicación en… para
 *   las próximas bodas». Las bodas nuevas con ese sitio nacen con ella.
 * - Sin pin y con uno guardado: «Usar la ubicación guardada de…», que lo pone
 *   en el formulario (se guarda con el botón del popup, como siempre).
 *
 * La ceremonia es la iglesia de la boda; la celebración, su hacienda. Otros
 * tipos (parking, hotel…) no tienen sitio en el catálogo y no sale nada.
 */
@Component({
  selector: 'veta-pin-del-catalogo',
  imports: [TranslocoDirective, NpButton, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (lugar(); as l) {
      <div class="vpc" *transloco="let t; prefix: 'veta.pinCatalogo'">
        @if (puedeUsar()) {
          <button npButton size="sm" variant="secondary" type="button" (click)="usar()">
            <np-icon name="map-pin" />
            {{ t('usar', { nombre: l.nombre }) }}
          </button>
        }
        @if (puedeGuardar()) {
          <button
            npButton
            size="sm"
            variant="secondary"
            type="button"
            [loading]="guardando()"
            (click)="guardar(l.id)"
          >
            <np-icon name="map-pin" />
            {{ t('guardar', { nombre: l.nombre }) }}
          </button>
        }
        @if (estado() === 'hecho') {
          <small role="status">{{ t('hecho', { nombre: l.nombre }) }}</small>
        } @else if (estado() === 'fallo') {
          <small role="alert">{{ t('fallo') }}</small>
        }
      </div>
    }
  `,
  styles: `
    .vpc {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2);
    }
    small {
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
  `,
})
export class PinDelCatalogo {
  readonly pin = input.required<PinEnEdicion>();
  readonly colocar = input<ColocarPin | null>(null);

  private readonly bodas = inject(BodasStore);
  private readonly bodaActiva = inject(BODA_ACTIVA);
  protected readonly guardando = signal(false);
  protected readonly estado = signal<'hecho' | 'fallo' | null>(null);

  protected readonly lugar = computed(() => {
    const boda = this.bodas.guardada(this.bodaActiva() ?? '');
    const tipo = this.pin().tipo;
    if (tipo === 'ceremonia') return this.bodas.lugar(boda?.iglesiaId) ?? null;
    if (tipo === 'banquete') return this.bodas.lugar(boda?.haciendaId) ?? null;
    return null;
  });

  private readonly conPin = computed(() => this.pin().lat !== null && this.pin().lng !== null);

  protected readonly puedeGuardar = computed(() => {
    const guardada = this.lugar()?.ubicacion ?? null;
    const { lat, lng } = this.pin();
    return this.conPin() && (guardada === null || guardada.lat !== lat || guardada.lng !== lng);
  });

  protected readonly puedeUsar = computed(
    () => !this.conPin() && !!this.lugar()?.ubicacion && this.colocar() !== null,
  );

  protected usar(): void {
    const guardada = this.lugar()?.ubicacion;
    if (!guardada) return;
    this.colocar()?.({ lat: guardada.lat, lng: guardada.lng, direccion: guardada.direccion });
  }

  protected async guardar(id: string): Promise<void> {
    const { lat, lng, direccion } = this.pin();
    if (lat === null || lng === null || this.guardando()) return;
    this.guardando.set(true);
    this.estado.set(null);
    try {
      const r = await this.bodas.guardarUbicacionDeLugar(id, { lat, lng, direccion });
      this.estado.set(r.ok ? 'hecho' : 'fallo');
    } finally {
      this.guardando.set(false);
    }
  }
}
