import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { GaleriaStore } from '../../../core/galeria/galeria.store';
import { tamano } from '../../../dominio/superadmin';

/**
 * La salud de la galería: cuánto ocupa, cuántas imágenes y carpetas hay, y
 * las que no se pudieron preparar para la web (se reintentan desde la
 * galería).
 */
@Component({
  selector: 'veta-tecnica-super',
  imports: [TranslocoDirective, RouterLink, NpIcon],
  providers: [GaleriaStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.superadmin.tecnica'">
      <div class="su__cifras">
        <div class="su__cifra">
          <strong>{{ galeria.imagenes().length }}</strong
          ><span>{{ t('imagenes') }}</span>
        </div>
        <div class="su__cifra">
          <strong>{{ galeria.carpetas().length }}</strong
          ><span>{{ t('carpetas') }}</span>
        </div>
        <div class="su__cifra">
          <strong>{{ ocupa() }}</strong
          ><span>{{ t('ocupa') }}</span>
        </div>
        <div class="su__cifra">
          <strong>{{ fallidas().length }}</strong
          ><span>{{ t('fallidas') }}</span>
        </div>
      </div>

      <div class="su__tarjeta">
        <h2>
          <np-icon name="warning" />
          {{ t('fallidasTitulo') }}
        </h2>
        @if (fallidas().length === 0) {
          <p class="su__vacio">{{ t('todoBien') }}</p>
        } @else {
          <p class="su__ayuda">{{ t('fallidasAyuda') }}</p>
          <ul class="su__lista">
            @for (img of fallidas(); track img.id) {
              <li>
                <span class="su__hora">{{ tamano(img.bytes) }}</span>
                <p class="su__frase">
                  {{ img.nombre }}
                  <a class="su__etiqueta" routerLink="/webs/galeria">{{ t('irGaleria') }}</a>
                </p>
              </li>
            }
          </ul>
        }
      </div>

      <div class="su__tarjeta">
        <h2>
          <np-icon name="images" />
          {{ t('masPesadas') }}
        </h2>
        <ul class="su__lista">
          @for (img of pesadas(); track img.id) {
            <li>
              <span class="su__hora">{{ tamano(img.bytes) }}</span>
              <p class="su__frase">{{ img.nombre }}</p>
            </li>
          }
        </ul>
      </div>
    </ng-container>
  `,
  styleUrls: ['./comun.scss'],
})
export class TecnicaSuper {
  protected readonly galeria = inject(GaleriaStore);
  protected readonly tamano = tamano;

  protected readonly ocupa = computed(() =>
    tamano(this.galeria.imagenes().reduce((s, i) => s + (i.bytes || 0), 0)),
  );
  protected readonly fallidas = computed(() => this.galeria.imagenes().filter((i) => i.fallida));
  protected readonly pesadas = computed(() =>
    [...this.galeria.imagenes()].sort((a, b) => b.bytes - a.bytes).slice(0, 10),
  );
}
