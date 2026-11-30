import { InjectionToken } from '@angular/core';

import type { EstiloFuente, ExtensionFuente, Fuente } from '../../dominio/fuentes';
import type { UsoEnBoda } from '../../dominio/usos';

/**
 * Puerto de las fuentes subidas (`fuentes/{id}` y Storage). Las precargadas no
 * pasan por aquí: salen del catálogo de plantillas (`dominio/fuentes.ts`).
 */
export type FalloFuentes = 'sin-permiso' | 'red' | 'error';

export type ResultadoFuentes<T = null> =
  { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly fallo: FalloFuentes };

export interface ArchivoParaSubir {
  readonly fichero: Blob;
  readonly ext: ExtensionFuente;
  readonly peso: number;
  readonly estilo: EstiloFuente;
}

export interface PuertaFuentes {
  /** Escucha: los ficheros pasan de «convirtiendo» a listos sin recargar. */
  escuchar(
    alCambiar: (fuentes: readonly Fuente[]) => void,
    alFallar: (f: FalloFuentes) => void,
  ): () => void;
  /** Crea la fuente (o añade a una existente si llega `fuenteId`) y sube los ficheros. */
  subir(
    nombre: string,
    archivos: readonly ArchivoParaSubir[],
    fuenteId?: string,
  ): Promise<ResultadoFuentes<string>>;
  renombrar(id: string, nombre: string): Promise<ResultadoFuentes>;
  cambiarFichero(
    id: string,
    archivoId: string,
    cambio: { readonly peso: number; readonly estilo: EstiloFuente },
  ): Promise<ResultadoFuentes>;
  quitarFichero(id: string, archivoId: string): Promise<ResultadoFuentes>;
  borrar(id: string): Promise<ResultadoFuentes>;
  /** Las bodas que la usan y su estado, para avisar antes de borrarla. */
  usos(id: string): Promise<ResultadoFuentes<readonly UsoEnBoda[]>>;
}

export const PUERTA_FUENTES = new InjectionToken<PuertaFuentes>('PUERTA_FUENTES');

/** En memoria, para pruebas. `convertir` hace lo que haría el servidor. */
export class PuertaFuentesEnMemoria implements PuertaFuentes {
  fuentes: Fuente[] = [];
  usosPorFuente = new Map<string, UsoEnBoda[]>();
  private oyentes = new Set<(f: readonly Fuente[]) => void>();
  private n = 1;

  constructor(iniciales: readonly Fuente[] = []) {
    this.fuentes = [...iniciales];
  }

  escuchar(alCambiar: (f: readonly Fuente[]) => void) {
    this.oyentes.add(alCambiar);
    queueMicrotask(() => alCambiar([...this.fuentes]));
    return () => this.oyentes.delete(alCambiar);
  }

  async subir(nombre: string, archivos: readonly ArchivoParaSubir[], fuenteId?: string) {
    const id = fuenteId ?? `f${this.n++}`;
    const nuevos = archivos.map((a) => ({
      archivoId: `a${this.n++}`,
      peso: a.peso,
      estilo: a.estilo,
      url: null,
      fallido: false,
    }));
    const previa = this.fuentes.find((f) => f.id === id);
    if (previa) {
      this.fuentes = this.fuentes.map((f) =>
        f.id === id ? { ...f, ficheros: [...f.ficheros, ...nuevos] } : f,
      );
    } else {
      this.fuentes.push({
        id,
        nombre,
        origen: 'subida',
        pila: `'veta-${id}', georgia, serif`,
        google: null,
        ficheros: nuevos,
      });
    }
    this.avisar();
    return { ok: true as const, valor: id };
  }

  convertir(id: string): void {
    this.fuentes = this.fuentes.map((f) =>
      f.id === id
        ? {
            ...f,
            ficheros: f.ficheros.map((x) => ({
              ...x,
              url: `https://x/${id}/${x.archivoId}.woff2`,
            })),
          }
        : f,
    );
    this.avisar();
  }

  async renombrar(id: string, nombre: string) {
    this.fuentes = this.fuentes.map((f) => (f.id === id ? { ...f, nombre } : f));
    this.avisar();
    return { ok: true as const, valor: null };
  }

  async cambiarFichero(
    id: string,
    archivoId: string,
    cambio: { peso: number; estilo: EstiloFuente },
  ) {
    this.fuentes = this.fuentes.map((f) =>
      f.id === id
        ? {
            ...f,
            ficheros: f.ficheros.map((x) => (x.archivoId === archivoId ? { ...x, ...cambio } : x)),
          }
        : f,
    );
    this.avisar();
    return { ok: true as const, valor: null };
  }

  async quitarFichero(id: string, archivoId: string) {
    this.fuentes = this.fuentes.map((f) =>
      f.id === id ? { ...f, ficheros: f.ficheros.filter((x) => x.archivoId !== archivoId) } : f,
    );
    this.avisar();
    return { ok: true as const, valor: null };
  }

  async borrar(id: string) {
    this.fuentes = this.fuentes.filter((f) => f.id !== id);
    this.avisar();
    return { ok: true as const, valor: null };
  }

  async usos(id: string) {
    return { ok: true as const, valor: this.usosPorFuente.get(id) ?? [] };
  }

  private avisar(): void {
    for (const o of this.oyentes) o([...this.fuentes]);
  }
}
