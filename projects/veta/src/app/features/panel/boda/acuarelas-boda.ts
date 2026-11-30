import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpEmptyState } from '@nupcialis/design-system/components/empty-state/empty-state';
import { NpIcon } from '@nupcialis/design-system/icons/icon';

import { GaleriaStore } from '../../../core/galeria/galeria.store';
import { imagenesUsadas } from '../../../dominio/web-veta';
import { Miniatura } from '../galeria/miniatura';
import { Subidas } from '../galeria/subidas';
import { WebBodaStore } from './web-boda.store';

/**
 * «Acuarelas»: las imágenes que Carmen ha subido para esta boda (su carpeta de
 * la galería, `boda-<id>`), con las que ya se ven en la web marcadas. Se sube
 * aquí con el botón o arrastrando; para moverlas o borrarlas, la galería.
 */
@Component({
  selector: 'veta-acuarelas-boda',
  imports: [TranslocoDirective, RouterLink, NpButton, NpEmptyState, NpIcon, Miniatura, Subidas],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="va"
      *transloco="let t; prefix: 'veta.acuarelas'"
      [class.va--encima]="encima()"
      (dragover)="$event.preventDefault(); encima.set(true)"
      (dragleave)="encima.set(false)"
      (drop)="soltar($event)"
    >
      <h2>{{ t('titulo') }}</h2>
      <p class="va__ayuda">{{ t('ayuda') }}</p>
      <div class="va__barra">
        <button npButton variant="primary" type="button" (click)="fichero.click()">
          <np-icon name="upload-simple" />
          {{ t('subir') }}
        </button>
        <a routerLink="/webs/galeria">{{ t('irGaleria') }}</a>
        <input
          #fichero
          type="file"
          accept="image/png,image/jpeg"
          multiple
          hidden
          (change)="subirDesde($event)"
        />
      </div>
      <veta-subidas />
      @if (imagenes().length === 0) {
        <np-empty-state icon="images" [title]="t('vacia')" [description]="t('vaciaTexto')" />
      } @else {
        <ul class="va__rejilla">
          @for (img of imagenes(); track img.id) {
            <li>
              <veta-miniatura [imagen]="img" />
              <span class="va__nombre" [title]="img.nombre">{{ img.nombre }}</span>
              @if (enLaWeb().has(img.id)) {
                <span class="va__uso">
                  <np-icon name="eye" />
                  {{ t('enLaWeb') }}
                </span>
              }
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .va {
      display: grid;
      gap: var(--np-space-3);
      padding: var(--np-space-2);
      border: 2px dashed transparent;
      border-radius: var(--np-radius-lg);
    }
    .va--encima {
      border-color: var(--np-surface-text-muted);
    }
    h2 {
      margin: 0;
      font-size: var(--np-text-lg);
    }
    .va__ayuda {
      margin: 0;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .va__barra {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-3);
    }
    .va__rejilla {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
      gap: var(--np-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .va__rejilla li {
      display: grid;
      gap: var(--np-space-1);
      min-inline-size: 0;
    }
    .va__nombre {
      overflow: hidden;
      font-size: var(--np-text-sm);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .va__uso {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
      color: var(--np-confirmed-fg);
      font-size: var(--np-text-xs, 0.75rem);
    }
  `,
})
export class AcuarelasBoda {
  private readonly galeria = inject(GaleriaStore);
  private readonly web = inject(WebBodaStore);

  protected readonly encima = signal(false);
  private readonly carpeta = computed(() => `boda-${this.web.weddingId()}`);

  protected readonly imagenes = computed(() => this.galeria.enCarpeta(this.carpeta()));
  /** Las que se ven en la web (portada, programa, «Cómo llegar»). */
  protected readonly enLaWeb = computed(() => new Set(imagenesUsadas(this.web.web())));

  protected subirDesde(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const ficheros = input.files ? [...input.files] : [];
    input.value = '';
    void this.subir(ficheros);
  }

  protected soltar(evento: DragEvent): void {
    evento.preventDefault();
    this.encima.set(false);
    void this.subir(evento.dataTransfer?.files ? [...evento.dataTransfer.files] : []);
  }

  private async subir(ficheros: File[]): Promise<void> {
    if (ficheros.length === 0) return;
    const carpeta = await this.galeria.carpetaDeBoda(this.web.weddingId(), this.web.nombreBoda());
    if (carpeta) await this.galeria.subir(ficheros, carpeta);
  }
}
