import { InjectionToken } from '@angular/core';

import type { Acceso } from '../../dominio/accesos';
import type { EntradaDeActividad } from '../../dominio/actividad';

/** Quién tiene acceso al panel, según Firebase Auth. */
export interface UsuarioDelPanel {
  readonly email: string;
  readonly rol: 'estudio' | 'superadmin';
  readonly ultimoAcceso: Date | null;
  readonly creado: Date | null;
}

export interface Estadisticas {
  /** Respuestas (sobres) por boda: solo el número. */
  readonly respuestas: Readonly<Record<string, number>>;
  readonly usuarios: readonly UsuarioDelPanel[];
}

export type ResultadoSuper<T> = { readonly ok: true; readonly valor: T } | { readonly ok: false };

/**
 * Lo del superadmin (Gabriel, 2026-12-10): el registro de actividad, los
 * accesos al panel y las estadísticas que solo da el servidor.
 */
export interface PuertaSuperadmin {
  /** Las últimas entradas, de la más reciente a la más antigua. */
  actividad(limite: number): Promise<ResultadoSuper<readonly EntradaDeActividad[]>>;
  accesos(limite: number): Promise<ResultadoSuper<readonly Acceso[]>>;
  estadisticas(): Promise<ResultadoSuper<Estadisticas>>;
  /** Apunta este acceso. Lo llama el panel una vez por sesión; si falla, no pasa nada. */
  registrarAcceso(): Promise<void>;
}

export const PUERTA_SUPERADMIN = new InjectionToken<PuertaSuperadmin>('PUERTA_SUPERADMIN');

/** Para las pruebas y `/dev/superadmin`. */
export function crearPuertaSuperadminEnMemoria(datos: {
  actividad?: readonly EntradaDeActividad[];
  accesos?: readonly Acceso[];
  estadisticas?: Estadisticas;
}): PuertaSuperadmin & { registrados: number } {
  return {
    registrados: 0,
    async actividad(limite) {
      return { ok: true, valor: (datos.actividad ?? []).slice(0, limite) };
    },
    async accesos(limite) {
      return { ok: true, valor: (datos.accesos ?? []).slice(0, limite) };
    },
    async estadisticas() {
      return { ok: true, valor: datos.estadisticas ?? { respuestas: {}, usuarios: [] } };
    },
    async registrarAcceso() {
      this.registrados += 1;
    },
  };
}
