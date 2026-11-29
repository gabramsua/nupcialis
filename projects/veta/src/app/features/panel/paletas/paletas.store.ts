import { Injectable, computed, inject, signal } from '@angular/core';

import {
  PUERTA_PALETAS,
  type DatosPaleta,
  type ResultadoEscrituraPaleta,
} from '../../../core/paletas/paletas-gateway';
import { ordenarPorTonalidad, type PaletaDelEstudio } from '../../../dominio/paletas';

export type OrdenPaletas = 'tonalidad' | 'manual';

/**
 * La biblioteca de paletas, para su pantalla.
 *
 * Por defecto se ven **por tonalidad**, que es como Carmen busca («una verde
 * oliva»); el orden manual existe para quien prefiera las suyas a mano, y solo
 * ahí se ofrecen las flechas.
 */
@Injectable()
export class PaletasStore {
  private readonly puerta = inject(PUERTA_PALETAS);

  private readonly _paletas = signal<readonly PaletaDelEstudio[]>([]);
  private readonly _estado = signal<'cargando' | 'lista' | 'error'>('cargando');

  readonly estado = this._estado.asReadonly();
  readonly orden = signal<OrdenPaletas>('tonalidad');

  readonly paletas = computed(() =>
    this.orden() === 'tonalidad' ? ordenarPorTonalidad(this._paletas()) : this._paletas(),
  );

  async cargar(): Promise<void> {
    const resultado = await this.puerta.listar();
    if (resultado.ok) {
      this._paletas.set(resultado.paletas);
      this._estado.set('lista');
    } else {
      this._estado.set('error');
    }
  }

  async guardar(
    datos: Omit<DatosPaleta, 'orden'> & { orden?: number },
  ): Promise<ResultadoEscrituraPaleta> {
    const orden = datos.orden ?? this._paletas().length + 1;
    return this.tras(await this.puerta.guardar({ ...datos, orden }));
  }

  async borrar(id: string): Promise<ResultadoEscrituraPaleta> {
    return this.tras(await this.puerta.borrar(id));
  }

  /** Solo en orden manual: con el de tonalidad, mover no significaría nada. */
  async mover(id: string, direccion: -1 | 1): Promise<void> {
    const ids = this._paletas().map((p) => p.id);
    const desde = ids.indexOf(id);
    const hasta = desde + direccion;
    if (desde < 0 || hasta < 0 || hasta >= ids.length) return;
    [ids[desde], ids[hasta]] = [ids[hasta] as string, ids[desde] as string];
    await this.tras(await this.puerta.reordenar(ids));
  }

  private async tras(resultado: ResultadoEscrituraPaleta): Promise<ResultadoEscrituraPaleta> {
    if (resultado.ok) await this.cargar();
    return resultado;
  }
}
