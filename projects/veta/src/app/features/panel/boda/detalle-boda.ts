import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { BodaAbierta } from './boda-abierta';

/**
 * La ruta `/webs/bodas/:id`.
 *
 * Solo monta `BodaAbierta` **de nuevo cada vez que cambia el id**: Angular
 * reutiliza el componente de una ruta cuando solo cambia el parámetro, y con él
 * se quedarían los stores de la boda anterior. El `@for` con `track` sobre el
 * id es la forma de decir «otra boda, otro componente».
 */
@Component({
  selector: 'veta-detalle-boda',
  imports: [BodaAbierta],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (bodaId of [id()]; track bodaId) {
      <veta-boda-abierta />
    }
  `,
})
export class DetalleBoda {
  readonly id = input.required<string>();
}
