import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';

import { hashDeId, type LlavesDeBoda, type Sobre } from '../../dominio/cifrado';
import type { PuertaConfirmacionPublica, Resultado } from './confirmacion-publica-gateway';

/**
 * Las invocables de las confirmaciones, en memoria, para las pruebas. Hace lo
 * mismo que el servidor con lo mismo que tiene el servidor: guarda la pública,
 * la privada envuelta y el hash del id, y nunca ve un secreto ni una respuesta.
 */
export class PuertaConfirmacionPublicaEnMemoria implements PuertaConfirmacionPublica {
  llaves: LlavesDeBoda | null = null;
  readonly sobres: { id: string; creadoEn: string; sobre: Sobre }[] = [];
  private usado = false;

  constructor(
    readonly preguntas: readonly Pregunta[],
    private readonly codigo: string,
    readonly slug = 'juanymaria',
  ) {}

  async formulario(slug: string) {
    if (slug !== this.slug) return NO_VALE;
    return ok({
      abierto: this.llaves !== null,
      clavePublica: this.llaves?.clavePublica ?? null,
      preguntas: this.preguntas,
    });
  }

  async enviar(slug: string, sobre: Sobre) {
    if (slug !== this.slug || !this.llaves) return NO_VALE;
    this.sobres.push({
      id: `s${this.sobres.length + 1}`,
      creadoEn: new Date(Date.UTC(2026, 3, 1, 10, this.sobres.length)).toISOString(),
      sobre: JSON.parse(JSON.stringify(sobre)) as Sobre,
    });
    return ok(null);
  }

  async activar(slug: string, codigo: string, llaves: LlavesDeBoda) {
    if (slug !== this.slug || codigo !== this.codigo || this.usado || this.llaves) return NO_VALE;
    this.usado = true;
    this.llaves = JSON.parse(JSON.stringify(llaves)) as LlavesDeBoda;
    return ok(null);
  }

  async leer(slug: string, id: string) {
    const llaves = await this.siVale(slug, id);
    if (!llaves) return NO_VALE;
    return ok({
      clavePublica: llaves.clavePublica,
      clavePrivadaEnvuelta: llaves.clavePrivadaEnvuelta,
      activadoEn: null,
      preguntas: this.preguntas,
      sobres: this.sobres,
    });
  }

  async regenerar(
    slug: string,
    id: string,
    nuevo: Pick<LlavesDeBoda, 'clavePrivadaEnvuelta' | 'idHash'>,
  ) {
    const llaves = await this.siVale(slug, id);
    if (!llaves) return NO_VALE;
    this.llaves = { ...llaves, ...nuevo };
    return ok(null);
  }

  private async siVale(slug: string, id: string): Promise<LlavesDeBoda | null> {
    if (slug !== this.slug || !this.llaves) return null;
    return (await hashDeId(id)) === this.llaves.idHash ? this.llaves : null;
  }
}

function ok<T>(valor: T): Resultado<T> {
  return { ok: true, valor };
}

const NO_VALE = { ok: false, fallo: 'no-vale' } as const;
