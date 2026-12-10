import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

import type { BodaGuardada } from '../../../core/bodas/bodas-gateway';
import { necesitanAtencion, porMes, recuento, diasHasta } from '../../../dominio/superadmin';
import { BodasStore } from '../bodas/bodas.store';

/**
 * Cómo van las bodas: cuántas hay en cada estado y cuántas se celebran pronto,
 * por mes, las que necesitan que alguien las mire y cuántas respuestas tiene
 * cada una (solo el número: el contenido está cifrado).
 */
@Component({
  selector: 'veta-bodas-super',
  imports: [TranslocoDirective, RouterLink, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.superadmin.bodas'">
      @let r = cuentas();
      <div class="su__cifras">
        <div class="su__cifra">
          <strong>{{ r.total }}</strong
          ><span>{{ t('total') }}</span>
        </div>
        <div class="su__cifra">
          <strong>{{ r.porEstado.draft }}</strong
          ><span>{{ t('borrador') }}</span>
        </div>
        <div class="su__cifra">
          <strong>{{ r.porEstado.active }}</strong
          ><span>{{ t('publicadas') }}</span>
        </div>
        <div class="su__cifra">
          <strong>{{ r.porEstado.archived }}</strong
          ><span>{{ t('archivadas') }}</span>
        </div>
        <div class="su__cifra">
          <strong>{{ r.en30 }}</strong
          ><span>{{ t('en30') }}</span>
        </div>
        <div class="su__cifra">
          <strong>{{ r.en60 }}</strong
          ><span>{{ t('en60') }}</span>
        </div>
      </div>

      <div class="su__tarjeta">
        <h2>
          <np-icon name="warning" />
          {{ t('atencion.titulo') }}
        </h2>
        <p class="su__ayuda">{{ t('atencion.ayuda') }}</p>
        @if (atencion().length === 0) {
          <p class="su__vacio">{{ t('atencion.nada') }}</p>
        } @else {
          <ul class="su__lista">
            @for (a of atencion(); track a.boda.id) {
              <li>
                <span class="su__hora">{{ cuando(a.dias) }}</span>
                <div>
                  <p class="su__frase">
                    <a [routerLink]="['/webs/bodas', a.boda.id]">{{ nombre(a.boda) }}</a>
                  </p>
                  <div class="su__etiquetas">
                    @for (m of a.motivos; track m) {
                      <span
                        class="su__etiqueta"
                        [class.su__etiqueta--mal]="
                          m === 'celebradaSinArchivar' || m === 'sinActivar'
                        "
                        [class.su__etiqueta--ojo]="m === 'borradorCerca' || m === 'sinInfo'"
                      >
                        {{ t('atencion.motivos.' + m) }}
                      </span>
                    }
                  </div>
                </div>
              </li>
            }
          </ul>
        }
      </div>

      <div class="su__tarjeta">
        <h2>
          <np-icon name="calendar" />
          {{ t('porMes') }}
        </h2>
        <div class="su__barras" role="img" [attr.aria-label]="t('porMesAria')">
          @for (m of meses(); track m.mes) {
            <div class="su__barra" [title]="m.mes + ': ' + m.n">
              <span class="su__barra-n">{{ m.n || '' }}</span>
              <span class="su__barra-hueco" [style.block-size.%]="100">
                <span
                  class="su__barra-relleno"
                  [style.block-size.%]="(m.n / maximoMes()) * 100"
                ></span>
              </span>
              <span>{{ t('meses.' + m.mes.slice(5, 7)) }}</span>
            </div>
          }
        </div>
      </div>

      <div class="su__tarjeta">
        <h2>
          <np-icon name="list" />
          {{ t('lista.titulo') }}
        </h2>
        <div class="su__tabla-marco">
          <table class="su__tabla">
            <thead>
              <tr>
                <th scope="col">{{ t('lista.boda') }}</th>
                <th scope="col">{{ t('lista.fecha') }}</th>
                <th scope="col">{{ t('lista.estado') }}</th>
                <th scope="col">{{ t('lista.confirmaciones') }}</th>
                <th scope="col" class="su__numero">{{ t('lista.respuestas') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (b of vigentes(); track b.id) {
                <tr>
                  <td>
                    <a [routerLink]="['/webs/bodas', b.id]">{{ nombre(b) }}</a>
                  </td>
                  <td>{{ fecha(b.fecha) }}</td>
                  <td>
                    <span class="su__etiqueta" [class.su__etiqueta--bien]="b.status === 'active'">
                      {{ t('estados.' + b.status) }}
                    </span>
                  </td>
                  <td>
                    @if (!b.confirmacionVisible) {
                      {{ t('lista.sinFormulario') }}
                    } @else if (b.respuestasActivadas) {
                      <span class="su__etiqueta su__etiqueta--bien">{{
                        t('lista.activadas')
                      }}</span>
                    } @else {
                      <span class="su__etiqueta su__etiqueta--ojo">{{
                        t('lista.sinActivar')
                      }}</span>
                    }
                  </td>
                  <td class="su__numero">{{ respuestasDe(b.id) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>
  `,
  styleUrls: ['./comun.scss'],
})
export class BodasSuper {
  private readonly store = inject(BodasStore);

  /** Respuestas por boda; `null` mientras llegan (o si el servidor no responde). */
  readonly respuestas = input<Readonly<Record<string, number>> | null>(null);

  private readonly hoy = new Date();
  private readonly guardadas = computed(() =>
    this.store
      .bodas()
      .map((b) => this.store.guardada(b.id))
      .filter((b): b is BodaGuardada => b !== undefined),
  );
  protected readonly cuentas = computed(() => recuento(this.guardadas(), this.hoy));
  protected readonly atencion = computed(() => necesitanAtencion(this.guardadas(), this.hoy));
  protected readonly meses = computed(() => porMes(this.guardadas(), this.hoy));
  protected readonly maximoMes = computed(() => Math.max(1, ...this.meses().map((m) => m.n)));
  protected readonly vigentes = computed(() =>
    this.guardadas().filter((b) => b.status !== 'archived'),
  );

  protected nombre(b: BodaGuardada): string {
    return [b.novio, b.novia].filter(Boolean).join(' y ') || b.slug;
  }

  protected fecha(iso: string): string {
    return iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '';
  }

  /** «en 12 días», «hoy», «hace 3 días». */
  protected cuando(dias: number): string {
    if (dias === 0) return 'hoy';
    return dias > 0 ? `en ${dias} días` : `hace ${-dias} días`;
  }

  protected respuestasDe(id: string): string {
    const r = this.respuestas();
    return r ? String(r[id] ?? 0) : '…';
  }

  protected diasHasta = diasHasta;
}
