import { Injectable, computed, signal } from '@angular/core';

import {
  UMBRALES_POR_DEFECTO,
  avisosOrdenados,
  bodasConAviso,
  hoyEn,
  type BodaParaAvisos,
  type UmbralesAvisos,
} from '../../../dominio/avisos';

/** La zona de Carmen. El día cambia a medianoche en Sevilla, no en UTC. */
export const ZONA_DEL_ESTUDIO = 'Europe/Madrid';

/**
 * Los avisos del panel: lo que pinta la pantalla de avisos y el badge del menú.
 *
 * Se calcula en el navegador con las bodas del listado, sin función ni
 * consulta propia: son unas decenas de bodas y ya están cargadas. Las bodas y
 * los umbrales los pone quien los lee de Firestore (V1, V4.1); mientras tanto
 * está vacío y el badge no sale.
 */
@Injectable()
export class AvisosDelPanel {
  private readonly _bodas = signal<readonly BodaParaAvisos[]>([]);
  private readonly _umbrales = signal<UmbralesAvisos>(UMBRALES_POR_DEFECTO);
  private readonly _hoy = signal(hoyEn(ZONA_DEL_ESTUDIO));

  readonly umbrales = this._umbrales.asReadonly();
  readonly avisos = computed(() => avisosOrdenados(this._bodas(), this._umbrales(), this._hoy()));
  readonly badge = computed(() => bodasConAviso(this.avisos()));

  ponerBodas(bodas: readonly BodaParaAvisos[]): void {
    this._bodas.set(bodas);
  }

  ponerUmbrales(umbrales: UmbralesAvisos): void {
    this._umbrales.set(umbrales);
  }

  /** Para el panel que se queda abierto de un día para otro. */
  refrescarHoy(): void {
    this._hoy.set(hoyEn(ZONA_DEL_ESTUDIO));
  }
}
