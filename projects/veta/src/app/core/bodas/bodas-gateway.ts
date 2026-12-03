import { InjectionToken } from '@angular/core';

import type { EstadoBoda } from '../../dominio/avisos';

/**
 * Puerto de las bodas y del catálogo de haciendas e iglesias (REQUISITOS de
 * Veta §4).
 *
 * La implementación de verdad será una función (`provisionWedding` de Veta)
 * para crear —reserva el slug por transacción y copia las plantillas— y
 * Firestore para leer y editar. Llega con el proyecto de Firebase de Veta. Hasta
 * entonces el panel trabaja contra la de memoria.
 */

export interface BodaGuardada {
  readonly id: string;
  readonly slug: string;
  readonly novio: string;
  readonly novia: string;
  /** `AAAA-MM-DD`. */
  readonly fecha: string;
  readonly lanzamiento: string | null;
  readonly haciendaId: string | null;
  readonly iglesiaId: string | null;
  readonly status: EstadoBoda;
  readonly infoCompleta: boolean;
  /** La web enseña el formulario de confirmación (§7.2). */
  readonly confirmacionVisible: boolean;
  /** Los novios han activado las confirmaciones con el QR (§7.2). */
  readonly respuestasActivadas: boolean;
}

/** Lo que se rellena en el popup de alta, y lo que se edita después. */
export interface DatosAlta {
  readonly novio: string;
  readonly novia: string;
  readonly fecha: string;
  readonly lanzamiento: string | null;
  readonly haciendaId: string | null;
  readonly iglesiaId: string | null;
  readonly infoCompleta: boolean;
  readonly slug: string;
}

export type TipoLugar = 'hacienda' | 'iglesia';

export interface Lugar {
  readonly id: string;
  readonly tipo: TipoLugar;
  readonly nombre: string;
  /**
   * El texto de este sitio para las bodas nuevas (§4.4), HTML de Jodit. Cada
   * boda lo copia al nacer y luego lo edita a su aire. Vacío si no hay.
   */
  readonly texto?: string;
  /**
   * Dónde está, para el botón «Cómo llegar»: las bodas nuevas nacen con la
   * chincheta puesta. `null` o ausente si nadie la ha guardado aún.
   */
  readonly ubicacion?: UbicacionDeLugar | null;
  /**
   * La acuarela del sitio (V-20, opción C): una imagen de la galería. Es la que
   * sale al buscar por este sitio y la que «Usar la acuarela de…» pone en las
   * bodas siguientes. `null` o ausente si no hay.
   */
  readonly imagenId?: string | null;
}

export interface UbicacionDeLugar {
  readonly lat: number;
  readonly lng: number;
  readonly direccion: string;
}

export type FalloBodas = 'slug-ocupado' | 'sin-permiso' | 'red' | 'error';

export type Resultado<T = void> =
  { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly fallo: FalloBodas };

export interface PuertaBodas {
  listar(): Promise<Resultado<readonly BodaGuardada[]>>;
  crear(datos: DatosAlta): Promise<Resultado<string>>;
  actualizar(id: string, datos: DatosAlta): Promise<Resultado>;
  borrar(id: string): Promise<Resultado>;
  /** Publicar, volver a borrador, archivar o reactivar (§4.3). */
  cambiarEstado(id: string, estado: EstadoBoda): Promise<Resultado>;
  listarLugares(): Promise<Resultado<readonly Lugar[]>>;
  crearLugar(tipo: TipoLugar, nombre: string): Promise<Resultado<string>>;
  /** El texto del sitio para las próximas bodas. No toca las que ya lo copiaron. */
  guardarTextoDeLugar(id: string, texto: string): Promise<Resultado>;
  /**
   * Quita el sitio del catálogo. Las bodas que lo tenían dejan de apuntarle,
   * pero conservan su texto y su ubicación, que son copias suyas.
   */
  borrarLugar(id: string): Promise<Resultado>;
  /** La chincheta del sitio para las próximas bodas. No toca las que ya la tienen. */
  guardarUbicacionDeLugar(id: string, ubicacion: UbicacionDeLugar): Promise<Resultado>;
  /** Asocia una acuarela de la galería al sitio, o la quita con `null`. */
  guardarImagenDeLugar(id: string, imagenId: string | null): Promise<Resultado>;
}

export const PUERTA_BODAS = new InjectionToken<PuertaBodas>('PUERTA_BODAS');

/** En memoria: para el panel mientras no hay Firestore, y para los tests. */
export function crearPuertaBodasEnMemoria(
  bodasIniciales: readonly BodaGuardada[] = [],
  lugaresIniciales: readonly Lugar[] = [],
): PuertaBodas {
  let bodas = [...bodasIniciales];
  let lugares = [...lugaresIniciales];
  let siguiente = 1;
  const ok = <T>(valor: T) => ({ ok: true as const, valor });
  const ocupado = (slug: string, salvo?: string) =>
    bodas.some((b) => b.slug === slug && b.id !== salvo);

  return {
    async listar() {
      return ok([...bodas]);
    },
    async crear(datos) {
      if (ocupado(datos.slug)) return { ok: false, fallo: 'slug-ocupado' };
      const id = `boda-${siguiente++}`;
      // Toda boda nace en borrador (§4.3).
      bodas = [
        ...bodas,
        { ...datos, id, status: 'draft', confirmacionVisible: true, respuestasActivadas: false },
      ];
      return ok(id);
    },
    async actualizar(id, datos) {
      if (ocupado(datos.slug, id)) return { ok: false, fallo: 'slug-ocupado' };
      bodas = bodas.map((b) => (b.id === id ? { ...b, ...datos } : b));
      return ok(undefined);
    },
    async borrar(id) {
      bodas = bodas.filter((b) => b.id !== id);
      return ok(undefined);
    },
    async cambiarEstado(id, estado) {
      bodas = bodas.map((b) => (b.id === id ? { ...b, status: estado } : b));
      return ok(undefined);
    },
    async listarLugares() {
      return ok([...lugares]);
    },
    async crearLugar(tipo, nombre) {
      const id = `${tipo}-${siguiente++}`;
      lugares = [...lugares, { id, tipo, nombre }];
      return ok(id);
    },
    async guardarTextoDeLugar(id, texto) {
      lugares = lugares.map((l) => (l.id === id ? { ...l, texto } : l));
      return ok(undefined);
    },
    async guardarUbicacionDeLugar(id, ubicacion) {
      lugares = lugares.map((l) => (l.id === id ? { ...l, ubicacion } : l));
      return ok(undefined);
    },
    async guardarImagenDeLugar(id, imagenId) {
      lugares = lugares.map((l) => (l.id === id ? { ...l, imagenId } : l));
      return ok(undefined);
    },
    async borrarLugar(id) {
      lugares = lugares.filter((l) => l.id !== id);
      bodas = bodas.map((b) => ({
        ...b,
        haciendaId: b.haciendaId === id ? null : b.haciendaId,
        iglesiaId: b.iglesiaId === id ? null : b.iglesiaId,
      }));
      return ok(undefined);
    },
  };
}
