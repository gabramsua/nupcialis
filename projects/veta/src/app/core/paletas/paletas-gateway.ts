import { InjectionToken } from '@angular/core';

import type { PaletaDelEstudio } from '../../dominio/paletas';

/**
 * Puerto de la biblioteca de paletas de Carmen (`paletas/{id}`).
 *
 * La implementación de Firestore llega con el proyecto de Firebase de Veta
 * (V0.5). Mientras tanto la pantalla funciona contra la de memoria, para poder
 * probar cómo se trabaja con ella sin tener nada desplegado.
 */
export interface DatosPaleta {
  readonly id?: string;
  readonly nombre: string;
  readonly colores: readonly string[];
  readonly orden: number;
}

export type ResultadoPaletas =
  | { readonly ok: true; readonly paletas: readonly PaletaDelEstudio[] }
  | { readonly ok: false; readonly fallo: 'sin-permiso' | 'red' | 'error' };

export type ResultadoEscrituraPaleta =
  { readonly ok: true } | { readonly ok: false; readonly fallo: 'sin-permiso' | 'red' | 'error' };

export interface PuertaPaletas {
  listar(): Promise<ResultadoPaletas>;
  guardar(datos: DatosPaleta): Promise<ResultadoEscrituraPaleta>;
  borrar(id: string): Promise<ResultadoEscrituraPaleta>;
  reordenar(ids: readonly string[]): Promise<ResultadoEscrituraPaleta>;
}

export const PUERTA_PALETAS = new InjectionToken<PuertaPaletas>('PUERTA_PALETAS');

/** En memoria: para la pantalla mientras no hay Firestore, y para los tests. */
export function crearPuertaPaletasEnMemoria(
  iniciales: readonly PaletaDelEstudio[] = [],
): PuertaPaletas {
  let paletas = [...iniciales];
  let siguiente = paletas.length + 1;

  return {
    async listar() {
      return { ok: true, paletas: [...paletas].sort((a, b) => a.orden - b.orden) };
    },
    async guardar(datos) {
      if (datos.id) {
        paletas = paletas.map((p) => (p.id === datos.id ? { ...p, ...datos, id: p.id } : p));
      } else {
        paletas = [...paletas, { ...datos, id: `paleta-${siguiente++}` }];
      }
      return { ok: true };
    },
    async borrar(id) {
      paletas = paletas.filter((p) => p.id !== id);
      return { ok: true };
    },
    async reordenar(ids) {
      paletas = paletas.map((p) => ({ ...p, orden: ids.indexOf(p.id) + 1 }));
      return { ok: true };
    },
  };
}
