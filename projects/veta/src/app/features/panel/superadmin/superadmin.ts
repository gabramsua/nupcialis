import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';
import type { NpIconName } from '@nupcialis/design-system/icons/icon-name.generated';

import { PUERTA_SUPERADMIN, type Estadisticas } from '../../../core/superadmin/superadmin-gateway';
import { AccesosSuper } from './accesos-super';
import { ActividadSuper } from './actividad-super';
import { BodasSuper } from './bodas-super';
import { TecnicaSuper } from './tecnica-super';

type Pestana = 'actividad' | 'accesos' | 'bodas' | 'tecnica';

const PESTANAS: readonly { clave: Pestana; icono: NpIconName }[] = [
  { clave: 'actividad', icono: 'clock' },
  { clave: 'accesos', icono: 'users' },
  { clave: 'bodas', icono: 'chart-bar' },
  { clave: 'tecnica', icono: 'images' },
];

/**
 * El panel del superadmin (Gabriel, 2026-12-10): qué se ha hecho, quién ha
 * entrado, cómo van las bodas y la salud de la galería. Solo para Gabriel
 * (`guardaSuperadmin`); Carmen no ve la entrada del menú ni puede leer nada
 * de esto (reglas de `actividad/` y `accesos/`).
 *
 * Las estadísticas del servidor (respuestas por boda y usuarios del panel) se
 * piden una vez aquí y las usan dos pestañas.
 */
@Component({
  selector: 'veta-superadmin',
  imports: [TranslocoDirective, NpIcon, ActividadSuper, AccesosSuper, BodasSuper, TecnicaSuper],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="vs" *transloco="let t; prefix: 'veta.superadmin'">
      <header>
        <h1>{{ t('titulo') }}</h1>
        <p class="vs__intro">{{ t('intro') }}</p>
      </header>

      <div class="vs__pestanas" role="tablist" [attr.aria-label]="t('titulo')">
        @for (p of pestanas; track p.clave) {
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="pestana() === p.clave"
            (click)="pestana.set(p.clave)"
          >
            <np-icon [name]="p.icono" [weight]="pestana() === p.clave ? 'fill' : 'regular'" />
            {{ t('pestanas.' + p.clave) }}
          </button>
        }
      </div>

      @switch (pestana()) {
        @case ('actividad') {
          <veta-actividad-super />
        }
        @case ('accesos') {
          <veta-accesos-super [usuarios]="estadisticas()?.usuarios ?? []" />
        }
        @case ('bodas') {
          <veta-bodas-super [respuestas]="estadisticas()?.respuestas ?? null" />
        }
        @case ('tecnica') {
          <veta-tecnica-super />
        }
      }
    </section>
  `,
  styleUrl: './superadmin.scss',
})
export class PantallaSuperadmin {
  private readonly puerta = inject(PUERTA_SUPERADMIN);

  protected readonly pestanas = PESTANAS;
  protected readonly pestana = signal<Pestana>('actividad');
  protected readonly estadisticas = signal<Estadisticas | null>(null);

  constructor() {
    void this.puerta.estadisticas().then((r) => {
      if (r.ok) this.estadisticas.set(r.valor);
    });
  }
}
