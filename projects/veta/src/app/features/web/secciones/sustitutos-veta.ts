import { ChangeDetectionStrategy, Component, inject, type Type } from '@angular/core';

import type { Sustitutos } from '@nupcialis/features/public-site/secciones/sustitutos';

import { ComoLlegarVeta } from './como-llegar-veta';
import { DatosWebVeta } from './datos-web-veta';
import { PortadaTextoVeta } from './portada-texto-veta';
import { ProgramaVeta } from './programa-veta';

/**
 * Mientras llega `public/veta`: nada. Así no asoma la cronología de Nupcialis
 * medio segundo para cambiarse luego por la imagen.
 */
@Component({
  selector: 'veta-esperando',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class Esperando {}

/**
 * Qué pinta Veta en lugar de las secciones de Nupcialis, boda a boda. `null`
 * es «lo de Nupcialis»: un programa en modo timeline, o un «Cómo llegar» que
 * Carmen aún no ha terminado, se ven como en Nupcialis.
 */
export function sustitutosVeta(): Sustitutos {
  const datos = inject(DatosWebVeta);
  return (tipo): Type<unknown> | null => {
    if (!datos.cargado()) return tipo === 'portada' ? null : Esperando;
    if (tipo === 'portada') return datos.textos().portada ? PortadaTextoVeta : null;
    if (tipo === 'cronologia') {
      const modo = datos.programa()?.modo;
      return modo === 'imagen' || modo === 'pendiente' ? ProgramaVeta : null;
    }
    return datos.comoLlegar() ? ComoLlegarVeta : null;
  };
}
