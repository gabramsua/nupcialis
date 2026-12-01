import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

import { PUERTA_FUENTES, type FalloFuentes } from '../../../core/fuentes/fuentes-gateway';
import {
  PRECARGADAS,
  extensionDeFuente,
  validarFuente,
  type FalloFuente,
  type Fuente,
} from '../../../dominio/fuentes';

/** Un fichero elegido para subir, con lo que se ha adivinado de él. */
export interface Pendiente {
  readonly fichero: File;
  readonly peso: number;
  readonly estilo: 'normal' | 'italic';
  readonly fallo: FalloFuente | null;
}

/**
 * Las fuentes del estudio: las precargadas y las subidas, escuchando para ver
 * llegar las conversiones. Se provee por componente (usa Firebase).
 */
@Injectable()
export class FuentesStore {
  readonly puerta = inject(PUERTA_FUENTES);

  readonly subidas = signal<readonly Fuente[]>([]);
  readonly cargada = signal(false);
  readonly fallo = signal<FalloFuentes | null>(null);

  /** Las subidas primero: son las que Carmen ha traído a propósito. */
  readonly todas = computed<readonly Fuente[]>(() => [...this.subidas(), ...PRECARGADAS]);

  constructor() {
    const dejar = this.puerta.escuchar(
      (f) => {
        this.subidas.set(f);
        this.cargada.set(true);
        this.fallo.set(null);
      },
      (f) => this.fallo.set(f),
    );
    inject(DestroyRef).onDestroy(dejar);
  }

  fuente(id: string | null): Fuente | null {
    return id ? (this.todas().find((f) => f.id === id) ?? null) : null;
  }

  preparar(ficheros: readonly File[]): Pendiente[] {
    return ficheros.map((fichero) => ({
      fichero,
      // Sin grosores ni cursivas: cada fichero es una fuente y se usa tal cual.
      peso: 400,
      estilo: 'normal' as const,
      fallo: validarFuente(fichero.name, fichero.size),
    }));
  }

  async subir(
    nombre: string,
    pendientes: readonly Pendiente[],
    fuenteId?: string,
  ): Promise<boolean> {
    const validos = pendientes.filter((p) => !p.fallo);
    if (validos.length === 0) return false;
    const r = await this.puerta.subir(
      nombre,
      validos.map((p) => ({
        fichero: p.fichero,
        ext: extensionDeFuente(p.fichero.name)!,
        peso: p.peso,
        estilo: p.estilo,
      })),
      fuenteId,
    );
    if (!r.ok) this.fallo.set(r.fallo);
    return r.ok;
  }
}
