import { Injectable, inject, signal } from '@angular/core';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';

import { PUERTA_WEB_BODA } from '../../../core/bodas/web-boda-gateway';
import {
  textosVacios,
  type CualTexto,
  type TextoConFuente,
  type TextosBoda,
} from '../../../dominio/textos-boda';

/** Los tres textos de la boda abierta. */
@Injectable()
export class TextosBodaStore {
  private readonly puerta = inject(PUERTA_WEB_BODA);
  private readonly bodaActiva = inject(BODA_ACTIVA);

  readonly textos = signal<TextosBoda>(textosVacios());
  readonly cargados = signal(false);
  readonly guardando = signal(false);
  readonly fallo = signal(false);

  constructor() {
    void this.cargar();
  }

  private async cargar(): Promise<void> {
    const id = this.bodaActiva();
    if (!id) return;
    const t = await this.puerta.leerTextos(id);
    if (t) this.textos.set(t);
    this.cargados.set(true);
  }

  async cambiar(cual: CualTexto, cambio: Partial<TextoConFuente>): Promise<boolean> {
    const id = this.bodaActiva();
    if (!id) return false;
    const anterior = this.textos();
    const nuevos = { ...anterior, [cual]: { ...anterior[cual], ...cambio } };
    this.textos.set(nuevos);
    this.guardando.set(true);
    const ok = await this.puerta.guardarTextos(id, nuevos);
    this.guardando.set(false);
    this.fallo.set(!ok);
    if (!ok) this.textos.set(anterior);
    return ok;
  }
}
