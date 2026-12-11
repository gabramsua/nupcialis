import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import {
  PUERTA_SUPERADMIN,
  type UsuarioDelPanel,
} from '../../../core/superadmin/superadmin-gateway';
import { porSemana, type Acceso } from '../../../dominio/accesos';
import { fechaHora } from '../../../dominio/respuestas';

/**
 * Quién entra al panel: el último acceso de cada usuario (según Firebase Auth),
 * los accesos por semana y la lista de los treinta últimos, con el dispositivo.
 */
@Component({
  selector: 'veta-accesos-super',
  imports: [TranslocoDirective, NpInput, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.superadmin.accesos'">
      <div class="su__cifras su__cifras--anchas">
        @for (u of usuarios(); track u.email) {
          <div class="su__cifra">
            <span>{{ u.email }} · {{ t('roles.' + u.rol) }}</span>
            <strong class="su__cuando">{{ hace(u.ultimoAcceso) }}</strong>
            <span>{{ u.ultimoAcceso ? fecha(u.ultimoAcceso) : '' }}</span>
          </div>
        } @empty {
          <p class="su__vacio">{{ t('sinUsuarios') }}</p>
        }
      </div>

      <div class="su__tarjeta">
        <div class="su__acciones">
          <h2>
            <np-icon name="chart-bar" />
            {{ t('porSemana') }}
          </h2>
          <label class="su__quien">
            <span class="su__oculto">{{ t('persona') }}</span>
            <select npInput [value]="persona() ?? ''" (change)="elegida.set(valor($event) || null)">
              <option value="" [selected]="persona() === null">{{ t('todas') }}</option>
              @for (e of emails(); track e) {
                <option [value]="e" [selected]="e === persona()">{{ e }}</option>
              }
            </select>
          </label>
        </div>
        <div class="su__barras" role="img" [attr.aria-label]="t('porSemanaAria')">
          @for (s of semanas(); track s.semana) {
            <div class="su__barra" [title]="t('semanaDe', { dia: diaCorto(s.semana), n: s.n })">
              <span class="su__barra-n">{{ s.n || '' }}</span>
              <span class="su__barra-hueco" [style.block-size.%]="100">
                <span
                  class="su__barra-relleno"
                  [style.block-size.%]="(s.n / maximo()) * 100"
                ></span>
              </span>
              <span>{{ diaCorto(s.semana) }}</span>
            </div>
          }
        </div>
      </div>

      <div class="su__tarjeta">
        <h2>
          <np-icon name="clock" />
          {{ t('ultimos') }}
        </h2>
        @if (estado() === 'error') {
          <p class="su__vacio">{{ t('error') }}</p>
        } @else if (filtrados().length === 0) {
          <p class="su__vacio">{{ t(estado() === 'cargando' ? 'cargando' : 'nada') }}</p>
        } @else {
          <ul class="su__lista">
            @for (a of filtrados().slice(0, 30); track a.id) {
              <li>
                <span class="su__hora">{{ a.cuando ? fecha(a.cuando) : '' }}</span>
                <p class="su__frase">
                  <strong>{{ a.email }}</strong>
                  {{ t('desde.' + a.dispositivo) }}
                </p>
              </li>
            }
          </ul>
        }
      </div>
    </ng-container>
  `,
  styleUrls: ['./comun.scss'],
  styles: `
    .su__cifras--anchas {
      grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
    }
    .su__cifras--anchas span {
      overflow-wrap: anywhere;
    }
    .su__cuando {
      font-size: var(--np-text-lg) !important;
    }
    .su__oculto {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  `,
})
export class AccesosSuper {
  private readonly puerta = inject(PUERTA_SUPERADMIN);

  readonly usuarios = input<readonly UsuarioDelPanel[]>([]);

  protected readonly estado = signal<'cargando' | 'lista' | 'error'>('cargando');
  protected readonly accesos = signal<readonly Acceso[]>([]);
  /** La persona elegida en el desplegable; `undefined` hasta que se elige una. */
  protected readonly elegida = signal<string | null | undefined>(undefined);
  /** Por defecto, la del estudio (Carmen), haya entrado ya o no. */
  protected readonly persona = computed(() => {
    const elegida = this.elegida();
    if (elegida !== undefined) return elegida;
    return (
      this.accesos().find((a) => a.rol === 'estudio')?.email ??
      this.usuarios().find((u) => u.rol === 'estudio')?.email ??
      null
    );
  });

  /**
   * Todas las personas con acceso al panel, hayan entrado ya o no: los
   * accesos solo se apuntan desde que se desplegó el registro, y quien no ha
   * vuelto a entrar desde entonces también tiene que poder elegirse.
   */
  protected readonly emails = computed(() =>
    [...new Set([...this.usuarios().map((u) => u.email), ...this.accesos().map((a) => a.email)])]
      .filter(Boolean)
      .sort(),
  );
  protected readonly filtrados = computed(() => {
    const p = this.persona();
    return p ? this.accesos().filter((a) => a.email === p) : this.accesos();
  });
  protected readonly semanas = computed(() => porSemana(this.filtrados(), 12));
  protected readonly maximo = computed(() => Math.max(1, ...this.semanas().map((s) => s.n)));

  constructor() {
    void this.puerta.accesos(1000).then((r) => {
      if (r.ok) {
        this.accesos.set(r.valor);
        this.estado.set('lista');
      } else {
        this.estado.set('error');
      }
    });
  }

  protected fecha(d: Date): string {
    return fechaHora(d);
  }

  /** «hace 3 días», «hoy», «nunca». */
  protected hace(d: Date | null): string {
    if (!d) return '—';
    const dias = Math.floor((Date.now() - d.getTime()) / 86_400_000);
    if (dias <= 0) return 'hoy';
    if (dias === 1) return 'ayer';
    return `hace ${dias} días`;
  }

  /** `12/11` de `2026-11-12`. */
  protected diaCorto(iso: string): string {
    return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLSelectElement).value;
  }
}
