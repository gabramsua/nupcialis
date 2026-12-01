import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpIcon } from '@nupcialis/design-system/icons/icon';

import {
  PUERTA_CONFIRMACION_PUBLICA,
  type FalloPublico,
} from '../../../core/confirmaciones/confirmacion-publica-gateway';
import { crearLlavesDeBoda, enlaceATexto } from '../../../dominio/cifrado';
import { leerToken } from '../../../dominio/forma-cifrado';
import { HOJA } from '../compartidos/hoja';
import { QrEnlace } from '../compartidos/qr-enlace';
import { recordado, recordar } from '../compartidos/recuerdo';
import { slugDelHost } from '../compartidos/slug';
import { UBICACION } from '../compartidos/ubicacion';
import { codigoGuardado, guardarCodigo, olvidarCodigo } from './codigo-pendiente';

type Estado = 'listo' | 'activando' | 'hecho' | 'ya' | 'no-vale' | 'error';

/**
 * Donde llegan los novios al escanear el QR de Carmen (REQUISITOS de Veta §7.2).
 *
 * `https://<slug>.<dominio>/activar#<código>`. El código va en el fragmento,
 * que el navegador no manda a ningún servidor, y se quita de la barra en
 * cuanto se lee.
 *
 * Al pulsar «Activar», **este navegador** crea las claves de la boda: la
 * pública se queda en el servidor para que los invitados cifren, y la privada
 * sale de aquí envuelta con un secreto que solo vive en el enlace que se
 * enseña al final. Carmen no ha tenido ese enlace delante en ningún momento.
 *
 * Funciona con la web en borrador: activar es justo lo que deja publicarla.
 */
@Component({
  selector: 'veta-activar',
  imports: [RouterLink, TranslocoDirective, NpIcon, QrEnlace],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="vh" *transloco="let t; prefix: 'veta.activar'">
      <p class="vh__antetitulo">{{ t('antetitulo') }}</p>
      @switch (estado()) {
        @case ('hecho') {
          <h1>{{ t('hecho.titulo') }}</h1>
          <div class="vh__aviso vh__aviso--si" role="status">
            <np-icon name="check-circle" weight="fill" />
            <p>{{ t('hecho.texto') }}</p>
          </div>
          <div class="vh__aviso vh__aviso--mal">
            <np-icon name="warning" weight="fill" />
            <p>{{ t('hecho.guardadlo') }}</p>
          </div>
          <h2>{{ t('hecho.otro') }}</h2>
          <p class="vh__ayuda">{{ t('hecho.otroTexto') }}</p>
          <veta-qr-enlace [enlace]="enlace()" [nombre]="'respuestas-' + slug" />
          <hr />
          <a class="vh__boton" routerLink="/respuestas">{{ t('hecho.abrir') }}</a>
        }
        @case ('ya') {
          <!--
            Lo normal al volver a escanear el QR de Carmen: ya activaron, y este
            móvil se acuerda del enlace. No es un error que contar.
          -->
          <h1>{{ t('ya.titulo') }}</h1>
          <div class="vh__aviso vh__aviso--si" role="status">
            <np-icon name="check-circle" weight="fill" />
            <p>{{ t('ya.texto') }}</p>
          </div>
          <div class="vh__acciones">
            <a class="vh__boton" routerLink="/respuestas">{{ t('hecho.abrir') }}</a>
          </div>
          @if (codigo) {
            <!-- Por si Carmen reinició y este QR es nuevo: se puede activar igual. -->
            <p class="vh__ayuda">{{ t('ya.nuevo') }}</p>
            <button type="button" class="vh__boton vh__boton--suave" (click)="activar()">
              {{ t('ya.activar') }}
            </button>
          }
        }
        @case ('no-vale') {
          <h1>{{ t('noVale.titulo') }}</h1>
          <div class="vh__aviso vh__aviso--mal" role="alert">
            <np-icon name="warning" weight="fill" />
            <p>{{ t('noVale.texto') }}</p>
          </div>
        }
        @default {
          <h1>{{ t('titulo') }}</h1>
          <p>{{ t('texto') }}</p>
          <ul class="va__lista">
            <li>
              <np-icon name="lock-simple" />
              <span>{{ t('soloVosotros') }}</span>
            </li>
            <li>
              <np-icon name="link-simple" />
              <span>{{ t('unEnlace') }}</span>
            </li>
            <li>
              <np-icon name="warning" />
              <span>{{ t('perderlo') }}</span>
            </li>
          </ul>
          @if (estado() === 'error') {
            <div class="vh__aviso vh__aviso--mal" role="alert">
              <np-icon name="warning" weight="fill" />
              <p>{{ t('fallo.' + (fallo() ?? 'error')) }}</p>
            </div>
          }
          <button
            type="button"
            class="vh__boton"
            [disabled]="estado() === 'activando'"
            (click)="activar()"
          >
            {{ estado() === 'activando' ? t('activando') : t('boton') }}
          </button>
        }
      }
    </main>
  `,
  styles: [
    HOJA,
    `
      hr {
        margin: var(--np-space-5) 0;
        border: 0;
        border-block-start: 1px solid var(--np-surface-border, currentColor);
      }
      .va__lista {
        display: grid;
        gap: var(--np-space-3);
        margin: 0 0 var(--np-space-5);
        padding: 0;
        list-style: none;
      }
      .va__lista li {
        display: flex;
        align-items: flex-start;
        gap: var(--np-space-3);
      }
      .va__lista np-icon {
        flex: none;
        margin-block-start: 0.15em;
      }
    `,
  ],
})
export class ActivarVeta {
  private readonly puerta = inject(PUERTA_CONFIRMACION_PUBLICA);
  private readonly documento = inject(DOCUMENT);
  private readonly ubicacion = inject(UBICACION);

  protected readonly slug = slugDelHost(this.ubicacion.hostname) ?? '';
  /**
   * El del enlace, o el que se guardó al abrirlo si la página se ha recargado
   * (ver `codigo-pendiente.ts`).
   */
  protected readonly codigo = this.leerCodigo();

  /** Este móvil ya activó (o abrió el enlace) antes. */
  private readonly yaLoTiene = this.slug !== '' && recordado(this.slug) !== null;

  protected readonly estado = signal<Estado>(
    this.yaLoTiene ? 'ya' : this.codigo && this.slug ? 'listo' : 'no-vale',
  );
  protected readonly fallo = signal<FalloPublico | null>(null);
  protected readonly enlace = signal('');

  constructor() {
    // El código no se queda en el historial ni en lo que se comparta desde aquí.
    const historial = this.documento.defaultView?.history;
    if (this.ubicacion.hash && historial?.replaceState) {
      historial.replaceState(historial.state, '', this.ubicacion.pathname);
    }
  }

  private leerCodigo(): string | null {
    if (!this.slug) return null;
    const delEnlace = leerToken(this.ubicacion.hash.replace(/^#/, ''));
    if (delEnlace) {
      guardarCodigo(this.slug, delEnlace);
      return delEnlace;
    }
    const guardado = codigoGuardado(this.slug);
    return guardado ? leerToken(guardado) : null;
  }

  protected async activar(): Promise<void> {
    if (!this.codigo || this.estado() === 'activando') return;
    this.estado.set('activando');
    this.fallo.set(null);
    try {
      const { llaves, enlace } = await crearLlavesDeBoda();
      const r = await this.puerta.activar(this.slug, this.codigo, llaves);
      if (r.ok) {
        const { protocol, host } = this.ubicacion;
        const fragmento = enlaceATexto(enlace);
        recordar(this.slug, fragmento);
        olvidarCodigo(this.slug);
        this.enlace.set(`${protocol}//${host}/respuestas#${fragmento}`);
        this.estado.set('hecho');
      } else if (r.fallo === 'no-vale') {
        olvidarCodigo(this.slug);
        this.estado.set(this.yaLoTiene ? 'ya' : 'no-vale');
      } else {
        this.fallo.set(r.fallo);
        this.estado.set('error');
      }
    } catch {
      this.fallo.set('error');
      this.estado.set('error');
    }
  }
}
