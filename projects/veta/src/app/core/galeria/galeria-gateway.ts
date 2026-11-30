import { InjectionToken } from '@angular/core';

import {
  rutaOriginal,
  type Carpeta,
  type Imagen,
  type TipoOriginal,
  type UsoDeImagen,
  type Variantes,
} from '../../dominio/galeria';

/**
 * Puerto de la galería de Carmen (`carpetas/{id}`, `galeria/{id}` y Storage).
 *
 * Se **escucha** en vez de leerse una vez: las variantes las hace el servidor
 * después de subir, y la pantalla tiene que ver cómo cada imagen pasa de
 * «procesando» a lista sin recargar.
 */
/** `app-check`: Firebase no se fía de este navegador (en local, falta el token de depuración). */
export type FalloGaleria = 'sin-permiso' | 'app-check' | 'red' | 'error';

export type Resultado<T = null> =
  { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly fallo: FalloGaleria };

export interface EstadoGaleria {
  readonly carpetas: readonly Carpeta[];
  readonly imagenes: readonly Imagen[];
}

export interface PuertaGaleria {
  /** Llama a `alCambiar` con todo cada vez que algo cambia. Devuelve cómo dejar de escuchar. */
  escuchar(
    alCambiar: (estado: EstadoGaleria) => void,
    alFallar: (f: FalloGaleria) => void,
  ): () => void;
  crearCarpeta(nombre: string, id?: string): Promise<Resultado<string>>;
  renombrarCarpeta(id: string, nombre: string): Promise<Resultado>;
  borrarCarpeta(id: string): Promise<Resultado>;
  /** Crea la ficha y sube el original. `alProgreso` va de 0 a 1. */
  subir(
    fichero: Blob,
    datos: { readonly nombre: string; readonly tipo: TipoOriginal; readonly carpetaId: string },
    alProgreso: (fraccion: number) => void,
  ): Promise<Resultado<string>>;
  renombrar(id: string, nombre: string): Promise<Resultado>;
  mover(id: string, carpetaId: string): Promise<Resultado>;
  /** Vuelve a pedir al servidor las variantes de una imagen ya subida. */
  reprocesar(id: string): Promise<Resultado>;
  /** Borra la ficha; el servidor borra el original y las variantes. */
  borrar(id: string): Promise<Resultado>;
  /** Las bodas que la usan, para avisar antes de borrar (§6.5). */
  usos(id: string): Promise<Resultado<readonly UsoDeImagen[]>>;
}

export const PUERTA_GALERIA = new InjectionToken<PuertaGaleria>('PUERTA_GALERIA');

// ── En memoria ───────────────────────────────────────────────────────────────

/**
 * Para las pruebas y para mirar la pantalla sin Firebase. `procesar` simula al
 * servidor: pone las variantes de una imagen subida.
 */
export class PuertaGaleriaEnMemoria implements PuertaGaleria {
  carpetas: Carpeta[] = [];
  imagenes: Imagen[] = [];
  usosPorImagen = new Map<string, UsoDeImagen[]>();
  private oyentes = new Set<(e: EstadoGaleria) => void>();
  private siguiente = 1;

  constructor(estado?: Partial<EstadoGaleria>) {
    this.carpetas = [...(estado?.carpetas ?? [])];
    this.imagenes = [...(estado?.imagenes ?? [])];
  }

  escuchar(alCambiar: (estado: EstadoGaleria) => void): () => void {
    this.oyentes.add(alCambiar);
    queueMicrotask(() => alCambiar(this.estado()));
    return () => this.oyentes.delete(alCambiar);
  }

  async crearCarpeta(nombre: string, id = `c${this.siguiente++}`) {
    if (!this.carpetas.some((c) => c.id === id)) {
      this.carpetas.push({ id, nombre, orden: this.carpetas.length + 1 });
    }
    this.avisar();
    return ok(id);
  }

  async renombrarCarpeta(id: string, nombre: string) {
    this.carpetas = this.carpetas.map((c) => (c.id === id ? { ...c, nombre } : c));
    this.avisar();
    return ok(null);
  }

  async borrarCarpeta(id: string) {
    this.carpetas = this.carpetas.filter((c) => c.id !== id);
    this.avisar();
    return ok(null);
  }

  async subir(
    fichero: Blob,
    datos: { nombre: string; tipo: TipoOriginal; carpetaId: string },
    alProgreso: (f: number) => void,
  ) {
    const id = `i${this.siguiente++}`;
    alProgreso(1);
    this.imagenes.push({
      id,
      carpetaId: datos.carpetaId,
      nombre: datos.nombre,
      ancho: null,
      alto: null,
      bytes: fichero.size,
      tipo: datos.tipo,
      variantes: {},
      fallida: false,
      creadaEn: Date.now(),
    });
    void rutaOriginal(id, datos.tipo);
    this.avisar();
    return ok(id);
  }

  /** Lo que haría `vetaVariantesImagen`. */
  procesar(id: string, variantes: Variantes, ancho = 3000, alto = 2000): void {
    this.imagenes = this.imagenes.map((i) => (i.id === id ? { ...i, variantes, ancho, alto } : i));
    this.avisar();
  }

  readonly reprocesadas: string[] = [];

  async reprocesar(id: string) {
    this.reprocesadas.push(id);
    this.imagenes = this.imagenes.map((i) => (i.id === id ? { ...i, fallida: false } : i));
    this.avisar();
    return ok(null);
  }

  async renombrar(id: string, nombre: string) {
    this.imagenes = this.imagenes.map((i) => (i.id === id ? { ...i, nombre } : i));
    this.avisar();
    return ok(null);
  }

  async mover(id: string, carpetaId: string) {
    this.imagenes = this.imagenes.map((i) => (i.id === id ? { ...i, carpetaId } : i));
    this.avisar();
    return ok(null);
  }

  async borrar(id: string) {
    this.imagenes = this.imagenes.filter((i) => i.id !== id);
    this.avisar();
    return ok(null);
  }

  async usos(id: string) {
    return ok<readonly UsoDeImagen[]>(this.usosPorImagen.get(id) ?? []);
  }

  private estado(): EstadoGaleria {
    return { carpetas: [...this.carpetas], imagenes: [...this.imagenes] };
  }

  private avisar(): void {
    const e = this.estado();
    for (const o of this.oyentes) o(e);
  }
}

function ok<T>(valor: T): Resultado<T> {
  return { ok: true, valor };
}
