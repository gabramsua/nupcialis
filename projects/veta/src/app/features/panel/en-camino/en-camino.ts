import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { map } from 'rxjs';

import { NpEmptyState } from '@nupcialis/design-system/components/empty-state/empty-state';
import { NpStatusChip } from '@nupcialis/design-system/components/status-chip/status-chip';

import { MENU, type ClaveMenu } from '../menu';

/**
 * La pantalla de una entrada del menú que todavía no está construida.
 *
 * Dice qué va a haber y en qué fase llega, en vez de una página en blanco. Se
 * quita entrada a entrada según se construyen (`docs/veta/PLAN-IMPLEMENTACION.md`).
 */
@Component({
  selector: 'veta-en-camino',
  imports: [TranslocoDirective, NpEmptyState, NpStatusChip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <header class="veta-en-camino__cabecera">
        <h1>
          {{ t(clave() === 'detalle' ? 'veta.enCamino.detalleTitulo' : 'veta.menu.' + clave()) }}
        </h1>
        <np-status-chip status="pending" [label]="t('veta.enCamino.fase', { fase: fase() })" />
      </header>
      <np-empty-state
        [icon]="icono()"
        [title]="t('veta.enCamino.titulo')"
        [description]="t('veta.enCamino.' + clave())"
      />
    </ng-container>
  `,
  styles: `
    .veta-en-camino__cabecera {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-3);
    }
    h1 {
      margin: 0;
      font-size: var(--np-text-xl);
    }
  `,
})
export class EnCamino {
  private readonly datos = toSignal(inject(ActivatedRoute).data.pipe(map((d) => d)), {
    initialValue: {} as Record<string, unknown>,
  });

  protected readonly clave = computed(
    () => (this.datos()['clave'] as ClaveMenu | 'detalle' | undefined) ?? 'bodas',
  );
  protected readonly fase = computed(() => (this.datos()['fase'] as string) ?? '');
  protected readonly icono = computed(
    () => MENU.find((e) => e.clave === this.clave())?.icono ?? 'diamond',
  );
}
