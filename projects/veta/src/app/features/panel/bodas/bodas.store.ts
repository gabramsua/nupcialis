import { Injectable, computed, inject, signal } from '@angular/core';

import {
  PUERTA_BODAS,
  type BodaGuardada,
  type DatosAlta,
  type FalloBodas,
  type Lugar,
  type Resultado,
  type TipoLugar,
  type UbicacionDeLugar,
} from '../../../core/bodas/bodas-gateway';
import type { EstadoBoda } from '../../../dominio/avisos';
import type { UsoEnBoda } from '../../../dominio/usos';
import {
  agruparBodas,
  filtrarBodas,
  ordenarPorFecha,
  type AgruparPor,
  type BodaDelListado,
  FILTRO_INICIAL,
  filtroTocado,
  type FiltroBodas,
} from '../../../dominio/bodas';

/**
 * Las bodas del estudio y el catálogo de lugares, para todo el panel.
 *
 * Se provee en la ruta del panel, no en la pantalla del listado: el badge de
 * avisos del menú las necesita en cualquier pantalla. Se cargan una vez al
 * entrar; filtrar y agrupar es en memoria (`dominio/bodas.ts`).
 */
@Injectable()
export class BodasStore {
  private readonly puerta = inject(PUERTA_BODAS);

  private readonly _guardadas = signal<readonly BodaGuardada[]>([]);
  private readonly _lugares = signal<readonly Lugar[]>([]);
  private readonly _estado = signal<'cargando' | 'lista' | 'error'>('cargando');

  readonly estado = this._estado.asReadonly();
  readonly lugares = this._lugares.asReadonly();
  readonly haciendas = computed(() => this.lugaresDe('hacienda'));
  readonly iglesias = computed(() => this.lugaresDe('iglesia'));

  readonly filtro = signal<FiltroBodas>(FILTRO_INICIAL);
  readonly agrupar = signal<AgruparPor | null>(null);

  /** Las bodas con el nombre de su hacienda e iglesia ya puesto. */
  readonly bodas = computed<readonly BodaDelListado[]>(() => {
    const nombres = new Map(this._lugares().map((l) => [l.id, l.nombre]));
    return ordenarPorFecha(
      this._guardadas().map((b) => ({
        ...b,
        haciendaNombre: b.haciendaId ? (nombres.get(b.haciendaId) ?? null) : null,
        iglesiaNombre: b.iglesiaId ? (nombres.get(b.iglesiaId) ?? null) : null,
      })),
    );
  });

  readonly filtradas = computed(() => filtrarBodas(this.bodas(), this.filtro()));

  readonly grupos = computed(() => {
    const por = this.agrupar();
    return por ? agruparBodas(this.filtradas(), por) : null;
  });

  /** Hay algo que quitar: distinto de las vigentes, que es con lo que abre. */
  readonly hayFiltro = computed(() => filtroTocado(this.filtro()));

  constructor() {
    void this.cargar();
  }

  async cargar(): Promise<void> {
    const [bodas, lugares] = await Promise.all([this.puerta.listar(), this.puerta.listarLugares()]);
    if (bodas.ok && lugares.ok) {
      this._guardadas.set(bodas.valor);
      this._lugares.set(lugares.valor);
      this._estado.set('lista');
    } else {
      this._estado.set('error');
    }
  }

  guardada(id: string): BodaGuardada | undefined {
    return this._guardadas().find((b) => b.id === id);
  }

  async crear(datos: DatosAlta): Promise<Resultado<string>> {
    return this.tras(await this.puerta.crear(datos));
  }

  async actualizar(id: string, datos: DatosAlta): Promise<Resultado> {
    return this.tras(await this.puerta.actualizar(id, datos));
  }

  async borrar(id: string): Promise<Resultado> {
    return this.tras(await this.puerta.borrar(id));
  }

  async cambiarEstado(id: string, estado: EstadoBoda): Promise<Resultado> {
    return this.tras(await this.puerta.cambiarEstado(id, estado));
  }

  async crearLugar(tipo: TipoLugar, nombre: string): Promise<Resultado<string>> {
    return this.tras(await this.puerta.crearLugar(tipo, nombre.trim()));
  }

  async guardarTextoDeLugar(id: string, texto: string): Promise<Resultado> {
    return this.tras(await this.puerta.guardarTextoDeLugar(id, texto));
  }

  async guardarUbicacionDeLugar(id: string, ubicacion: UbicacionDeLugar): Promise<Resultado> {
    return this.tras(await this.puerta.guardarUbicacionDeLugar(id, ubicacion));
  }

  async guardarImagenDeLugar(id: string, imagenId: string | null): Promise<Resultado> {
    return this.tras(await this.puerta.guardarImagenDeLugar(id, imagenId));
  }

  async borrarLugar(id: string): Promise<Resultado> {
    return this.tras(await this.puerta.borrarLugar(id));
  }

  /** Las bodas que tienen este sitio, para avisar antes de borrarlo. */
  usosDeLugar(id: string): readonly UsoEnBoda[] {
    return this._guardadas()
      .filter((b) => b.haciendaId === id || b.iglesiaId === id)
      .map((b) => ({
        weddingId: b.id,
        nombres: [b.novio, b.novia].filter(Boolean).join(' y '),
        fecha: b.fecha || null,
        status: b.status,
      }));
  }

  lugar(id: string | null | undefined): Lugar | undefined {
    return id ? this._lugares().find((l) => l.id === id) : undefined;
  }

  limpiarFiltro(): void {
    this.filtro.set(FILTRO_INICIAL);
  }

  cambiarFiltro(cambio: Partial<FiltroBodas>): void {
    this.filtro.update((f) => ({ ...f, ...cambio }));
  }

  private lugaresDe(tipo: TipoLugar): readonly Lugar[] {
    return this._lugares()
      .filter((l) => l.tipo === tipo)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  private async tras<T>(
    resultado: { ok: true; valor: T } | { ok: false; fallo: FalloBodas },
  ): Promise<typeof resultado> {
    if (resultado.ok) await this.cargar();
    return resultado;
  }
}
