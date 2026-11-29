import { Injectable, computed, inject, signal } from '@angular/core';

import {
  UMBRALES_POR_DEFECTO,
  avisosOrdenados,
  bodasConAviso,
  hoyEn,
  type BodaParaAvisos,
  type UmbralesAvisos,
} from '../../../dominio/avisos';
import { PUERTA_AJUSTES } from '../../../core/ajustes/ajustes-gateway';
import { faltaActivar } from '../../../dominio/publicacion';
import { BodasStore } from '../bodas/bodas.store';

/** La zona de Carmen. El día cambia a medianoche en Sevilla, no en UTC. */
export const ZONA_DEL_ESTUDIO = 'Europe/Madrid';

/**
 * Los avisos del panel: lo que pinta la pantalla de avisos y el badge del menú.
 *
 * Se calcula en el navegador con las bodas del listado, sin función ni
 * consulta propia: son unas decenas de bodas y ya están cargadas.
 *
 * `tieneAcuarelas` va a `false` mientras no exista la galería de la boda
 * (V2.3): hasta entonces el aviso de acuarelas sale en toda boda en borrador
 * dentro del umbral (V-10).
 */
@Injectable()
export class AvisosDelPanel {
  private readonly bodas = inject(BodasStore);
  private readonly ajustes = inject(PUERTA_AJUSTES);
  private readonly _bodas = computed<readonly BodaParaAvisos[]>(() =>
    this.bodas.bodas().map((b) => ({
      id: b.id,
      fecha: b.fecha,
      status: b.status,
      tieneAcuarelas: false,
      faltaActivar: faltaActivar({
        status: b.status,
        confirmacionVisible: b.confirmacionVisible ?? false,
        respuestasActivadas: b.respuestasActivadas ?? false,
      }),
    })),
  );
  private readonly _umbrales = signal<UmbralesAvisos>(UMBRALES_POR_DEFECTO);
  private readonly _hoy = signal(hoyEn(ZONA_DEL_ESTUDIO));

  readonly umbrales = this._umbrales.asReadonly();
  readonly avisos = computed(() => avisosOrdenados(this._bodas(), this._umbrales(), this._hoy()));
  readonly badge = computed(() => bodasConAviso(this.avisos()));

  constructor() {
    void this.ajustes.leerUmbrales().then((u) => this._umbrales.set(u));
  }

  /** Carmen los cambia cuando quiera, desde la pantalla de avisos. */
  async guardarUmbrales(umbrales: UmbralesAvisos): Promise<boolean> {
    const ok = await this.ajustes.guardarUmbrales(umbrales);
    if (ok) this._umbrales.set(umbrales);
    return ok;
  }

  /** Para el panel que se queda abierto de un día para otro. */
  refrescarHoy(): void {
    this._hoy.set(hoyEn(ZONA_DEL_ESTUDIO));
  }
}
