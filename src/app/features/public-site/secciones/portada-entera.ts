import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import type { DatosPortada } from '../plantillas/portada';
import { SUSTITUTOS_DE_SECCION } from './sustitutos';

/**
 * Envuelve la portada de cada plantilla. Si otro producto la sustituye entera
 * (`portadaEntera` en `sustitutos.ts`), pinta la suya con los mismos datos; si
 * no, la de la plantilla, tal cual. En Nupcialis nadie la sustituye y esto no
 * añade nada a la página: ni una caja.
 */
@Component({
  selector: 'np-portada-entera',
  imports: [NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (sustituta(); as componente) {
      <ng-container *ngComponentOutlet="componente; inputs: { datos: datos() }" />
    } @else {
      <ng-content />
    }
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class NpPortadaEntera {
  readonly datos = input.required<DatosPortada>();
  private readonly sustitutos = inject(SUSTITUTOS_DE_SECCION, { optional: true });
  protected readonly sustituta = computed(() => this.sustitutos?.('portadaEntera') ?? null);
}
