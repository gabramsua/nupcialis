import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  type OnInit,
} from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { descargarXlsx } from '@nupcialis/features/panel/invitados/exportar-xlsx';

import {
  PUERTA_CONFIRMACION_PUBLICA,
  type FalloPublico,
  type RespuestasCifradas,
} from '../../../core/confirmaciones/confirmacion-publica-gateway';
import {
  abrirLlaves,
  abrirSobre,
  enlaceATexto,
  hashDeId,
  regenerarEnlace,
  textoAEnlace,
  type EnlaceNovios,
} from '../../../dominio/cifrado';
import {
  fechaHora,
  hojaDeRespuestas,
  leerContenido,
  resumenes,
  valorLegible,
  type RespuestaAbierta,
  type Textos,
} from '../../../dominio/respuestas';
import { HOJA } from '../compartidos/hoja';
import { QrEnlace } from '../compartidos/qr-enlace';
import { olvidar, recordado, recordar } from '../compartidos/recuerdo';
import { slugDelHost } from '../compartidos/slug';
import { UBICACION } from '../compartidos/ubicacion';

type Estado = 'cargando' | 'listo' | 'no-vale' | 'sin-enlace' | 'error';

/**
 * Las respuestas de los invitados, abiertas en el navegador de los novios
 * (REQUISITOS de Veta §7.3).
 *
 * `https://<slug>.<dominio>/respuestas#<id>.<secreto>`. Al servidor solo va el
 * `id`, que le dice qué sobres dar; el `secreto` abre aquí la clave privada y
 * con ella los sobres. Nada legible sale de esta pestaña, tampoco el Excel, que
 * se monta aquí mismo.
 *
 * El fragmento no se quita de la barra, al revés que en la activación: este
 * enlace es para guardarlo en favoritos y volver.
 */
@Component({
  selector: 'veta-respuestas',
  imports: [TranslocoDirective, NpIcon, QrEnlace],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="vh vr" *transloco="let t; prefix: 'veta.respuestas'">
      <p class="vh__antetitulo">{{ t('antetitulo') }}</p>
      <h1>{{ t('titulo') }}</h1>
      @switch (estado()) {
        @case ('cargando') {
          <p class="vh__ayuda">{{ t('cargando') }}</p>
        }
        @case ('sin-enlace') {
          <div class="vh__aviso" role="status">
            <np-icon name="info" weight="fill" />
            <p>{{ t('sinEnlace') }}</p>
          </div>
        }
        @case ('no-vale') {
          <div class="vh__aviso vh__aviso--mal" role="alert">
            <np-icon name="warning" weight="fill" />
            <p>{{ t('noVale') }}</p>
          </div>
        }
        @case ('error') {
          <div class="vh__aviso vh__aviso--mal" role="alert">
            <np-icon name="warning" weight="fill" />
            <p>{{ t('fallo.' + (fallo() ?? 'error')) }}</p>
          </div>
          <button type="button" class="vh__boton" (click)="cargar()">{{ t('reintentar') }}</button>
        }
        @case ('listo') {
          <p class="vr__total">
            <strong>{{ abiertas().length }}</strong>
            {{ t(abiertas().length === 1 ? 'una' : 'varias') }}
          </p>
          <p class="vh__ayuda vr__privado">
            <np-icon name="lock-simple" />
            {{ t('privado') }}
          </p>
          @if (ilegibles() > 0) {
            <div class="vh__aviso vh__aviso--ojo">
              <np-icon name="info" weight="fill" />
              <p>{{ t('ilegibles', { n: ilegibles() }) }}</p>
            </div>
          }

          @if (abiertas().length > 0) {
            <div class="vh__acciones">
              <button type="button" class="vh__boton" (click)="excel()">
                <np-icon name="download-simple" />
                {{ t('excel') }}
              </button>
            </div>
            @if (sinExcel()) {
              <div class="vh__aviso vh__aviso--mal" role="alert">
                <np-icon name="warning" weight="fill" />
                <p>{{ t('sinExcel') }}</p>
              </div>
            }

            <section class="vh__bloque">
              <h2>{{ t('porPregunta') }}</h2>
              @for (r of resumen(); track r.pregunta.id) {
                <details class="vr__pregunta" [open]="r.tipo !== 'textos'">
                  <summary>
                    {{ r.pregunta.label }}
                    <np-icon class="vr__caret" name="caret-down" />
                  </summary>
                  @switch (r.tipo) {
                    @case ('opciones') {
                      <ul class="vr__cuentas">
                        @for (c of r.cuentas; track c.etiqueta) {
                          <li>
                            <span>{{ c.etiqueta }}</span>
                            <strong>{{ c.n }}</strong>
                          </li>
                        }
                      </ul>
                    }
                    @case ('suma') {
                      <p class="vr__suma">{{ t('suma', { total: r.total, n: r.n }) }}</p>
                    }
                    @case ('textos') {
                      <ul class="vr__textos">
                        @for (v of r.valores; track $index) {
                          <li>{{ v }}</li>
                        }
                      </ul>
                    }
                  }
                </details>
              }
            </section>

            <section class="vh__bloque">
              <h2>{{ t('unaAUna') }}</h2>
              @for (a of abiertasRecientes(); track a.id) {
                <details class="vr__pregunta">
                  <summary>
                    {{ primera(a) }}
                    @if (a.recibida) {
                      <small>{{ fecha(a.recibida) }}</small>
                    }
                    <np-icon class="vr__caret" name="caret-down" />
                  </summary>
                  <dl class="vr__una">
                    @for (p of preguntasOrdenadas(); track p.id) {
                      @if (a.respuestas[p.id] !== undefined) {
                        <dt>{{ p.label }}</dt>
                        <dd>{{ legible(p, a.respuestas[p.id]) }}</dd>
                      }
                    }
                  </dl>
                </details>
              }
            </section>
          } @else {
            <p>{{ t('ninguna') }}</p>
          }

          <section class="vh__bloque">
            <h2>{{ t('regenerar.titulo') }}</h2>
            @if (nuevo(); as enlaceNuevo) {
              <div class="vh__aviso vh__aviso--si" role="status">
                <np-icon name="check-circle" weight="fill" />
                <p>{{ t('regenerar.hecho') }}</p>
              </div>
              <veta-qr-enlace [enlace]="enlaceNuevo" [nombre]="'respuestas-' + slug" />
            } @else if (confirmando()) {
              <div class="vh__aviso vh__aviso--mal">
                <np-icon name="warning" weight="fill" />
                <p>{{ t('regenerar.seguro') }}</p>
              </div>
              @if (falloRegenerar(); as f) {
                <div class="vh__aviso vh__aviso--mal" role="alert">
                  <np-icon name="warning" weight="fill" />
                  <p>{{ t('fallo.' + f) }}</p>
                </div>
              }
              <div class="vh__acciones">
                <button
                  type="button"
                  class="vh__boton"
                  [disabled]="regenerando()"
                  (click)="regenerar()"
                >
                  <np-icon name="arrows-clockwise" />
                  {{ t('regenerar.confirmar') }}
                </button>
                <button
                  type="button"
                  class="vh__boton vh__boton--suave"
                  (click)="confirmando.set(false)"
                >
                  {{ t('regenerar.cancelar') }}
                </button>
              </div>
            } @else {
              <p class="vh__ayuda">{{ t('regenerar.texto') }}</p>
              <button
                type="button"
                class="vh__boton vh__boton--suave"
                (click)="confirmando.set(true)"
              >
                <np-icon name="arrows-clockwise" />
                {{ t('regenerar.boton') }}
              </button>
            }
          </section>
        }
      }
    </main>
  `,
  styles: [
    HOJA,
    `
      .vr__total {
        margin-block-end: var(--np-space-2);
        font-size: var(--np-text-lg);
      }
      .vr__total strong {
        font-size: var(--np-text-2xl);
      }
      .vr__privado {
        display: flex;
        align-items: center;
        gap: var(--np-space-2);
      }
      .vr__pregunta {
        margin-block-end: var(--np-space-2);
        padding: var(--np-space-3) var(--np-space-4);
        border: 1px solid var(--np-surface-border, currentColor);
        border-radius: var(--np-radius-md);
      }
      .vr__pregunta summary {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: var(--np-space-2);
        font-weight: var(--np-weight-medium);
        cursor: pointer;
      }
      .vr__pregunta summary::-webkit-details-marker {
        display: none;
      }
      .vr__caret {
        margin-inline-start: auto;
        transition: transform 0.15s;
      }
      .vr__pregunta[open] .vr__caret {
        transform: rotate(180deg);
      }
      .vr__pregunta summary small {
        margin-inline-start: auto;
        font-weight: normal;
        opacity: 0.7;
      }
      .vr__cuentas,
      .vr__textos {
        display: grid;
        gap: var(--np-space-1);
        margin: var(--np-space-3) 0 0;
        padding: 0;
        list-style: none;
      }
      .vr__cuentas li {
        display: flex;
        justify-content: space-between;
        gap: var(--np-space-3);
      }
      .vr__textos li {
        padding-block: var(--np-space-1);
        border-block-end: 1px solid var(--np-surface-border, transparent);
        white-space: pre-line;
      }
      .vr__suma {
        margin: var(--np-space-3) 0 0;
      }
      .vr__una {
        display: grid;
        gap: var(--np-space-1);
        margin: var(--np-space-3) 0 0;
      }
      .vr__una dt {
        font-size: var(--np-text-sm);
        opacity: 0.7;
      }
      .vr__una dd {
        margin: 0 0 var(--np-space-2);
        white-space: pre-line;
      }
    `,
  ],
})
export class RespuestasVeta implements OnInit {
  private readonly puerta = inject(PUERTA_CONFIRMACION_PUBLICA);
  private readonly documento = inject(DOCUMENT);
  private readonly ubicacion = inject(UBICACION);
  private readonly transloco = inject(TranslocoService);

  protected readonly slug = slugDelHost(this.ubicacion.hostname) ?? '';
  /**
   * El del `#` si viene; si no, el que recuerda este móvil (se entra desde la
   * web de la boda, sin el enlace a mano).
   */
  private readonly delRecuerdo = !textoAEnlace(this.ubicacion.hash);
  private enlace: EnlaceNovios | null = textoAEnlace(
    this.delRecuerdo && this.slug ? (recordado(this.slug) ?? '') : this.ubicacion.hash,
  );

  protected readonly estado = signal<Estado>('cargando');
  protected readonly fallo = signal<FalloPublico | null>(null);
  private readonly datos = signal<RespuestasCifradas | null>(null);
  protected readonly abiertas = signal<readonly RespuestaAbierta[]>([]);
  protected readonly ilegibles = signal(0);
  protected readonly sinExcel = signal(false);

  protected readonly confirmando = signal(false);
  protected readonly regenerando = signal(false);
  protected readonly falloRegenerar = signal<FalloPublico | null>(null);
  protected readonly nuevo = signal<string | null>(null);

  protected readonly preguntasOrdenadas = computed(() =>
    [...(this.datos()?.preguntas ?? [])].sort((a, b) => a.order - b.order),
  );
  protected readonly resumen = computed(() =>
    resumenes(this.preguntasOrdenadas(), this.abiertas(), this.textos()),
  );
  protected readonly abiertasRecientes = computed(() => [...this.abiertas()].reverse());

  ngOnInit(): void {
    void this.cargar();
  }

  async cargar(): Promise<void> {
    const enlace = this.enlace;
    if (!enlace || !this.slug) {
      this.estado.set(this.delRecuerdo ? 'sin-enlace' : 'no-vale');
      return;
    }
    this.estado.set('cargando');
    this.fallo.set(null);

    const r = await this.puerta.leer(this.slug, enlace.id);
    if (!r.ok) {
      if (r.fallo === 'no-vale') {
        // Un recuerdo que ya no vale (cambiaron el enlace en el otro móvil) se olvida.
        if (this.delRecuerdo) olvidar(this.slug);
        this.estado.set('no-vale');
      } else {
        this.fallo.set(r.fallo);
        this.estado.set('error');
      }
      return;
    }

    let privada: CryptoKey;
    try {
      privada = await abrirLlaves(r.valor.clavePrivadaEnvuelta, enlace.secreto);
    } catch {
      // El id vale pero el secreto no: un enlace copiado a medias.
      if (this.delRecuerdo) olvidar(this.slug);
      this.estado.set('no-vale');
      return;
    }

    const abiertas: RespuestaAbierta[] = [];
    let ilegibles = 0;
    for (const s of r.valor.sobres) {
      const contenido = s.sobre
        ? leerContenido(await abrirSobre(privada, s.sobre).catch(() => null))
        : null;
      if (!contenido) {
        ilegibles++;
        continue;
      }
      abiertas.push({
        id: s.id,
        recibida: s.creadoEn ? new Date(s.creadoEn) : null,
        respuestas: contenido.respuestas,
      });
    }

    // Vale: este móvil se lo queda para la próxima vez.
    recordar(this.slug, enlaceATexto(enlace));
    this.datos.set(r.valor);
    this.abiertas.set(abiertas);
    this.ilegibles.set(ilegibles);
    this.estado.set('listo');
  }

  protected async excel(): Promise<void> {
    const t = (k: string) => this.transloco.translate(`veta.respuestas.${k}`);
    const hoja = hojaDeRespuestas(
      this.preguntasOrdenadas(),
      this.abiertas(),
      this.textos(),
      t('hoja'),
    );
    this.sinExcel.set(!(await descargarXlsx([hoja], `respuestas-${this.slug}.xlsx`)));
  }

  protected async regenerar(): Promise<void> {
    const viejo = this.enlace;
    const datos = this.datos();
    if (!viejo || !datos || this.regenerando()) return;
    this.regenerando.set(true);
    this.falloRegenerar.set(null);
    try {
      const { llaves, enlace } = await regenerarEnlace(
        {
          clavePublica: datos.clavePublica,
          clavePrivadaEnvuelta: datos.clavePrivadaEnvuelta,
          idHash: await hashDeId(viejo.id),
        },
        viejo,
      );
      const r = await this.puerta.regenerar(this.slug, viejo.id, {
        clavePrivadaEnvuelta: llaves.clavePrivadaEnvuelta,
        idHash: llaves.idHash,
      });
      if (!r.ok) {
        this.falloRegenerar.set(r.fallo);
        return;
      }
      this.enlace = enlace;
      this.datos.set({ ...datos, clavePrivadaEnvuelta: llaves.clavePrivadaEnvuelta });
      const { protocol, host, pathname } = this.ubicacion;
      const texto = enlaceATexto(enlace);
      recordar(this.slug, texto);
      // El viejo ya no vale: la barra pasa a tener el nuevo, para el favorito.
      this.documento.defaultView?.history.replaceState(null, '', `${pathname}#${texto}`);
      this.nuevo.set(`${protocol}//${host}/respuestas#${texto}`);
    } catch {
      this.falloRegenerar.set('error');
    } finally {
      this.regenerando.set(false);
    }
  }

  protected primera(a: RespuestaAbierta): string {
    const p = this.preguntasOrdenadas().find((x) => a.respuestas[x.id] !== undefined);
    return p ? String(this.legible(p, a.respuestas[p.id]) ?? '') : '';
  }

  protected legible(p: Pregunta, valor: unknown): string {
    return String(valorLegible(p, valor, this.textos()) ?? '');
  }

  protected fecha(d: Date): string {
    return fechaHora(d);
  }

  private textos(): Textos {
    const t = (k: string) => this.transloco.translate(`veta.respuestas.${k}`);
    return { si: t('si'), no: t('no'), recibida: t('recibida') };
  }
}
