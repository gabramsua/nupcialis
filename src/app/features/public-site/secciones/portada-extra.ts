import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { SUSTITUTOS_DE_SECCION } from './sustitutos';

/**
 * Un hueco en la portada, debajo de la cuenta atrás, para lo que otro producto
 * quiera poner ahí (ver `sustitutos.ts`). En Nupcialis está siempre vacío y no
 * pinta nada: ni un margen.
 */
@Component({
  selector: 'np-portada-extra',
  imports: [NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (extra(); as componente) {
      <ng-container *ngComponentOutlet="componente" />
    }
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class NpPortadaExtra {
  private readonly sustitutos = inject(SUSTITUTOS_DE_SECCION, { optional: true });
  protected readonly extra = computed(() => this.sustitutos?.('portada') ?? null);
}
