import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

import {
  lista,
  nombreDeFichero,
  validarFichero,
  type Carpeta,
  type FalloFichero,
  type Imagen,
  type TipoOriginal,
} from '../../dominio/galeria';
import { PUERTA_GALERIA, type FalloGaleria } from './galeria-gateway';

export interface Subida {
  readonly clave: string;
  readonly nombre: string;
  readonly progreso: number;
  readonly fallo: FalloFichero | FalloGaleria | null;
}

/**
 * El estado de la galería para una pantalla: escucha mientras la pantalla vive
 * y lleva la cuenta de las subidas en curso. Se provee por componente, junto a
 * la puerta, porque usa Firebase (ver CLAUDE.md: nada de Firebase en raíz).
 */
@Injectable()
export class GaleriaStore {
  readonly puerta = inject(PUERTA_GALERIA);

  readonly carpetas = signal<readonly Carpeta[]>([]);
  readonly imagenes = signal<readonly Imagen[]>([]);
  readonly cargada = signal(false);
  readonly fallo = signal<FalloGaleria | null>(null);
  readonly subidas = signal<readonly Subida[]>([]);

  /** La hora, cada medio minuto: para ver cuándo una imagen lleva demasiado preparándose. */
  readonly ahora = signal(Date.now());
  /** Las que se están reintentando ahora mismo. */
  readonly reintentando = signal<ReadonlySet<string>>(new Set());

  /** Solo las que ya tienen sus variantes: las únicas que se pueden poner en una web. */
  readonly listas = computed(() => this.imagenes().filter((i) => lista(i)));

  constructor() {
    const dejar = this.puerta.escuchar(
      (e) => {
        this.carpetas.set(e.carpetas);
        this.imagenes.set(e.imagenes);
        this.cargada.set(true);
        this.fallo.set(null);
      },
      (f) => this.fallo.set(f),
    );
    const reloj = setInterval(() => this.ahora.set(Date.now()), 30_000);
    inject(DestroyRef).onDestroy(() => {
      dejar();
      clearInterval(reloj);
    });
  }

  /** «Reintentar»: el servidor vuelve a sacar las variantes del original. */
  async reprocesar(id: string): Promise<void> {
    this.reintentando.update((s) => new Set([...s, id]));
    const r = await this.puerta.reprocesar(id);
    this.reintentando.update((s) => new Set([...s].filter((x) => x !== id)));
    if (!r.ok) this.fallo.set(r.fallo);
  }

  imagen(id: string | null | undefined): Imagen | null {
    return id ? (this.imagenes().find((i) => i.id === id) ?? null) : null;
  }

  enCarpeta(carpetaId: string): readonly Imagen[] {
    return this.imagenes().filter((i) => i.carpetaId === carpetaId);
  }

  /** Sube varios ficheros a una carpeta. Devuelve los ids de los que han subido. */
  async subir(ficheros: readonly File[], carpetaId: string): Promise<string[]> {
    const ids: string[] = [];
    await Promise.all(
      ficheros.map(async (f, n) => {
        const clave = `${Date.now()}-${n}-${f.name}`;
        const nombre = nombreDeFichero(f.name);
        const invalido = validarFichero(f.type, f.size);
        this.subidas.update((s) => [...s, { clave, nombre, progreso: 0, fallo: invalido }]);
        if (invalido) return;

        const r = await this.puerta.subir(
          f,
          { nombre, tipo: f.type as TipoOriginal, carpetaId },
          (progreso) => this.cambiar(clave, { progreso }),
        );
        if (r.ok) {
          ids.push(r.valor);
          this.subidas.update((s) => s.filter((x) => x.clave !== clave));
        } else {
          this.cambiar(clave, { fallo: r.fallo });
        }
      }),
    );
    return ids;
  }

  descartarSubida(clave: string): void {
    this.subidas.update((s) => s.filter((x) => x.clave !== clave));
  }

  /** La carpeta de una boda (§5.5): se crea la primera vez que se sube desde ella. */
  async carpetaDeBoda(weddingId: string, nombre: string): Promise<string | null> {
    const id = `boda-${weddingId}`;
    if (this.carpetas().some((c) => c.id === id)) return id;
    const r = await this.puerta.crearCarpeta(nombre, id);
    return r.ok ? r.valor : null;
  }

  private cambiar(clave: string, cambio: Partial<Subida>): void {
    this.subidas.update((s) => s.map((x) => (x.clave === clave ? { ...x, ...cambio } : x)));
  }
}
