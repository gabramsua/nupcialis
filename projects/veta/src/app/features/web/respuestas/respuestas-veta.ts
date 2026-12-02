import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  type OnInit,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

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
import { leerContenido, type RespuestaAbierta } from '../../../dominio/respuestas';
import { HOJA } from '../compartidos/hoja';
import { ExploradorRespuestas } from './explorador-respuestas';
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
  imports: [TranslocoDirective, NpIcon, QrEnlace, ExploradorRespuestas],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      class="vh vr"
      [class.vr--ancho]="estado() === 'listo'"
      *transloco="let t; prefix: 'veta.respuestas'"
    >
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
            <veta-explorador-respuestas
              [preguntas]="preguntasOrdenadas()"
              [abiertas]="abiertas()"
              [slug]="slug"
            />
          } @else {
            <div class="vh__aviso" role="status">
              <np-icon name="tray" />
              <p>{{ t('ninguna') }}</p>
            </div>
          }

          <details class="vh__bloque vr__enlace">
            <summary>
              <np-icon name="link-simple" />
              {{ t('regenerar.titulo') }}
              <np-icon class="vr__caret" name="caret-down" />
            </summary>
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
          </details>
        }
      }
    </main>
  `,
  styles: [
    HOJA,
    `
      .vr--ancho {
        inline-size: min(80rem, 100%);
      }
      .vr__privado {
        display: flex;
        align-items: center;
        gap: var(--np-space-2);
      }
      .vr__enlace {
        margin-block-start: var(--np-space-8);
        padding-block-start: var(--np-space-4);
        border-block-start: 1px solid var(--np-surface-border);
      }
      .vr__enlace summary {
        display: flex;
        align-items: center;
        gap: var(--np-space-2);
        margin-block-end: var(--np-space-3);
        font-weight: var(--np-weight-medium);
        cursor: pointer;
        list-style: none;
      }
      .vr__enlace summary::-webkit-details-marker {
        display: none;
      }
      .vr__caret {
        transition: transform 0.15s;
      }
      .vr__enlace[open] .vr__caret {
        transform: rotate(180deg);
      }
    `,
  ],
})
export class RespuestasVeta implements OnInit {
  private readonly puerta = inject(PUERTA_CONFIRMACION_PUBLICA);
  private readonly documento = inject(DOCUMENT);
  private readonly ubicacion = inject(UBICACION);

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

  protected readonly confirmando = signal(false);
  protected readonly regenerando = signal(false);
  protected readonly falloRegenerar = signal<FalloPublico | null>(null);
  protected readonly nuevo = signal<string | null>(null);

  protected readonly preguntasOrdenadas = computed(() =>
    [...(this.datos()?.preguntas ?? [])].sort((a, b) => a.order - b.order),
  );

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
}
