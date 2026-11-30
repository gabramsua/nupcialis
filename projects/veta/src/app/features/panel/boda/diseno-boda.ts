import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { BodaStore } from '@nupcialis/features/panel/boda.store';
import { plantillaDe } from '@nupcialis/features/public-site/plantillas/catalogo';

import { PUERTA_WEB_BODA, type DisenoDeBoda } from '../../../core/bodas/web-boda-gateway';
import { repartirPapeles, textoLegible, type PaletaDelEstudio } from '../../../dominio/paletas';
import { FuentesStore } from '../fuentes/fuentes.store';
import { SelectorFuente } from '../fuentes/selector-fuente';
import { PaletasStore } from '../paletas/paletas.store';

/**
 * Paleta y fuentes de la boda (V2.4, V2.5), debajo del selector de plantilla.
 *
 * - **Paleta**: una de las de Carmen. La boda guarda **su copia** (los seis
 *   papeles en `theme.palette`, y de dónde salió en `veta.paleta`): retocar o
 *   borrar la paleta del estudio no cambia ninguna boda.
 * - **Fuentes**: títulos y texto, cada una escrita en su fuente; `null` es la de
 *   la plantilla.
 */
@Component({
  selector: 'veta-diseno-boda',
  imports: [TranslocoDirective, RouterLink, NpAlert, NpIcon, SelectorFuente],
  // FuentesStore viene de BodaAbierta: la comparten el diseño y los textos.
  providers: [PaletasStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.diseno'">
      @if (fallo()) {
        <np-alert status="declined" [heading]="t('falloGuardar')" />
      }

      <section class="vd">
        <h2>{{ t('paleta') }}</h2>
        <p class="vd__ayuda">{{ t('paletaAyuda') }}</p>
        @if (aviso()) {
          <np-alert status="attention" [heading]="t('contraste')" />
        }
        <ul class="vd__paletas" role="radiogroup" [attr.aria-label]="t('paleta')">
          <li>
            <button
              type="button"
              role="radio"
              class="vd__paleta"
              [attr.aria-checked]="!diseno().paleta"
              (click)="elegirPaleta(null)"
            >
              <span class="vd__nombre">{{ t('dePlantilla') }}</span>
            </button>
          </li>
          @for (p of paletas.paletas(); track p.id) {
            <li>
              <button
                type="button"
                role="radio"
                class="vd__paleta"
                [attr.aria-checked]="diseno().paleta?.id === p.id"
                (click)="elegirPaleta(p)"
              >
                <span class="vd__muestras" aria-hidden="true">
                  @for (c of p.colores; track $index) {
                    <span [style.background]="c"></span>
                  }
                </span>
                <span class="vd__nombre">
                  @if (diseno().paleta?.id === p.id) {
                    <np-icon name="check-circle" weight="fill" />
                  }
                  {{ p.nombre }}
                </span>
              </button>
            </li>
          }
        </ul>
        @if (diseno().paleta; as copia) {
          @if (!existe(copia.id)) {
            <p class="vd__ayuda">{{ t('copia', { nombre: copia.nombre }) }}</p>
          }
        }
        <p class="vd__ayuda">
          <a routerLink="/webs/paletas">{{ t('irPaletas') }}</a>
        </p>
      </section>

      <section class="vd">
        <h2>{{ t('fuentes') }}</h2>
        <div class="vd__fuentes">
          <veta-selector-fuente
            [etiqueta]="t('titulos')"
            [fuentes]="fuentes.todas()"
            [valor]="diseno().fuentes.titulos"
            [pilaPlantilla]="plantilla().tipografia.titulos"
            (cambio)="elegirFuente('titulos', $event)"
          />
          <veta-selector-fuente
            [etiqueta]="t('texto')"
            [fuentes]="fuentes.todas()"
            [valor]="diseno().fuentes.texto"
            [pilaPlantilla]="plantilla().tipografia.texto"
            (cambio)="elegirFuente('texto', $event)"
          />
        </div>
        <p class="vd__ayuda">
          <a routerLink="/webs/fuentes">{{ t('irFuentes') }}</a>
        </p>
      </section>
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--np-space-6);
      margin-block-start: var(--np-space-6);
    }
    .vd {
      display: grid;
      gap: var(--np-space-3);
    }
    h2 {
      margin: 0;
      font-size: var(--np-text-lg);
    }
    .vd__ayuda {
      margin: 0;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .vd__paletas {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
      gap: var(--np-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .vd__paleta {
      display: grid;
      gap: var(--np-space-2);
      inline-size: 100%;
      min-block-size: var(--np-tap-target);
      padding: var(--np-space-2);
      border: 2px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
      color: inherit;
      font: inherit;
      text-align: start;
      cursor: pointer;
    }
    .vd__paleta[aria-checked='true'] {
      border-color: var(--np-surface-text);
    }
    .vd__muestras {
      display: flex;
      block-size: 1.75rem;
      overflow: hidden;
      border-radius: var(--np-radius-sm, 4px);
    }
    .vd__muestras span {
      flex: 1;
    }
    .vd__nombre {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
      font-size: var(--np-text-sm);
    }
    .vd__fuentes {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
      gap: var(--np-space-4);
    }
  `,
})
export class DisenoBoda {
  protected readonly paletas = inject(PaletasStore);
  protected readonly fuentes = inject(FuentesStore);
  private readonly boda = inject(BodaStore);
  private readonly puerta = inject(PUERTA_WEB_BODA);
  private readonly bodaActiva = inject(BODA_ACTIVA);

  protected readonly diseno = signal<DisenoDeBoda>({
    paleta: null,
    fuentes: { titulos: null, texto: null },
  });
  protected readonly fallo = signal(false);

  protected readonly plantilla = computed(() => plantillaDe(this.boda.boda()?.templateId));

  /** Texto y fondo de la paleta de la boda sin contraste AA: se avisa, no se bloquea. */
  protected readonly aviso = computed(() => {
    const p = this.boda.boda()?.palette;
    return p ? !textoLegible(p) : false;
  });

  constructor() {
    void this.paletas.cargar();
    void this.cargar();
  }

  private async cargar(): Promise<void> {
    const id = this.bodaActiva();
    if (!id) return;
    const d = await this.puerta.leerDiseno(id);
    if (d) this.diseno.set(d);
  }

  protected existe(id: string): boolean {
    return this.paletas.paletas().some((p) => p.id === id);
  }

  protected async elegirPaleta(p: PaletaDelEstudio | null): Promise<void> {
    const papeles = p ? repartirPapeles(p.colores) : null;
    if (p && !papeles) return;
    const ok = await this.boda.guardarPaleta(papeles);
    if (!ok) {
      this.fallo.set(true);
      return;
    }
    await this.guardar({
      ...this.diseno(),
      paleta: p ? { id: p.id, nombre: p.nombre, colores: [...p.colores] } : null,
    });
  }

  protected elegirFuente(papel: 'titulos' | 'texto', id: string | null): void {
    void this.guardar({ ...this.diseno(), fuentes: { ...this.diseno().fuentes, [papel]: id } });
  }

  private async guardar(d: DisenoDeBoda): Promise<void> {
    const id = this.bodaActiva();
    if (!id) return;
    const anterior = this.diseno();
    this.diseno.set(d);
    const ok = await this.puerta.guardarDiseno(id, d);
    this.fallo.set(!ok);
    if (!ok) this.diseno.set(anterior);
  }
}
