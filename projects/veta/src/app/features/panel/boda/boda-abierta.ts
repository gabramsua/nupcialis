import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { map } from 'rxjs';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpModal } from '@nupcialis/design-system/components/modal/modal';
import { NpStatusChip } from '@nupcialis/design-system/components/status-chip/status-chip';
import type { NpIconName } from '@nupcialis/design-system/icons/icon-name.generated';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { AlojamientosStore } from '@nupcialis/features/panel/alojamientos/alojamientos.store';
import { PanelAutobuses } from '@nupcialis/features/panel/autobuses/autobuses';
import { BodaStore } from '@nupcialis/features/panel/boda.store';
import { CronologiaStore } from '@nupcialis/features/panel/cronologia/cronologia.store';
import { DatosBoda } from '@nupcialis/features/panel/datos/datos-boda';
import { SelectorPlantilla } from '@nupcialis/features/panel/diseno/selector-plantilla';
import { FaqsStore } from '@nupcialis/features/panel/faqs/faqs.store';
import { PanelFaqs } from '@nupcialis/features/panel/faqs/faqs';
import { UbicacionesStore } from '@nupcialis/features/panel/mapa/ubicaciones.store';
import { PersonasStore } from '@nupcialis/features/panel/personas/personas.store';
import { PanelRegalos } from '@nupcialis/features/panel/regalos/regalos-panel';
import { RegalosStore } from '@nupcialis/features/panel/regalos/regalos.store';
import { PreguntasRsvp } from '@nupcialis/features/panel/rsvp/preguntas';
import { PreguntasStore } from '@nupcialis/features/panel/rsvp/preguntas.store';
import { VARIANTE_PANEL } from '@nupcialis/features/panel/variante';

import {
  accionesDeEstado,
  bloqueoDe,
  confirmacionVisible,
  estadoTrasAccion,
  type AccionEstado,
} from '../../../dominio/publicacion';
import type { BodaGuardada, DatosAlta } from '../../../core/bodas/bodas-gateway';
import { webDeLaBoda } from '../../../dominio/enlaces';
import { BodasStore } from '../bodas/bodas.store';
import { fechaLarga } from '../bodas/lista-bodas';
import { ActivacionQr } from './activacion-qr';
import { AcuarelasBoda } from './acuarelas-boda';
import { ComoLlegarBoda } from './como-llegar-boda';
import { FormularioPrevia } from './formulario-previa';
import { VistaPrevia } from './vista-previa';
import { WebDeLaBoda } from './web-de-la-boda';
import { DisenoBoda } from './diseno-boda';
import { PortadaBoda } from './portada-boda';
import { ProgramaBoda } from './programa-boda';
import { TextosBodaStore } from './textos-boda.store';
import { WebBodaStore } from './web-boda.store';
import { FuentesStore } from '../fuentes/fuentes.store';
import { GaleriaStore } from '../../../core/galeria/galeria.store';
import { varianteVeta } from './variante-veta';

/** Las secciones del detalle, en el orden del encargo (REQUISITOS de Veta §5). */
/** En el orden de las pestañas (Gabriel, 2026-11-30). */
export const SECCIONES_DETALLE = [
  'datos',
  'diseno',
  'web',
  'portada',
  'acuarelas',
  'programa',
  'comoLlegar',
  'autobuses',
  'formulario',
  'regalos',
  'preguntas',
] as const;
export type SeccionDetalle = (typeof SECCIONES_DETALLE)[number];

const ICONOS: Record<SeccionDetalle, NpIconName> = {
  datos: 'heart',
  portada: 'images',
  acuarelas: 'paint-brush',
  web: 'list-checks',
  diseno: 'palette',
  formulario: 'check-circle',
  comoLlegar: 'map-pin',
  regalos: 'gift',
  autobuses: 'bus',
  programa: 'calendar',
  preguntas: 'question',
};

/**
 * Una boda abierta: los módulos del panel de Nupcialis sobre la boda que ha
 * elegido Carmen (REQUISITOS de Veta §2.3 y §5).
 *
 * **Los stores se proveen aquí, en el componente, y no en la ruta.** Los de la
 * ruta se crean una vez y se reutilizan; estos se crean con cada boda que se
 * abre (el detalle monta este componente de nuevo al cambiar de id), así que
 * nunca se ve una boda con los datos de la anterior.
 *
 * `BODA_ACTIVA` sale del id de la ruta. No da permisos: los da el claim de
 * estudio y los deciden las reglas (regla de oro 1 de Veta).
 */
@Component({
  selector: 'veta-boda-abierta',
  imports: [
    RouterLink,
    TranslocoDirective,
    NpAlert,
    NpButton,
    NpStatusChip,
    NpIcon,
    DatosBoda,
    SelectorPlantilla,
    PreguntasRsvp,
    PanelRegalos,
    PanelAutobuses,
    PanelFaqs,
    ActivacionQr,
    PortadaBoda,
    ProgramaBoda,
    ComoLlegarBoda,
    DisenoBoda,
    AcuarelasBoda,
    VistaPrevia,
    WebDeLaBoda,
    FormularioPrevia,
    NpModal,
  ],
  providers: [
    {
      provide: BODA_ACTIVA,
      useFactory: () => signal(inject(ActivatedRoute).snapshot.paramMap.get('id')),
    },
    {
      provide: VARIANTE_PANEL,
      useFactory: () => varianteVeta(inject(ActivatedRoute).snapshot.paramMap.get('id') ?? ''),
    },
    BodaStore,
    FaqsStore,
    CronologiaStore,
    AlojamientosStore,
    PersonasStore,
    UbicacionesStore,
    PreguntasStore,
    RegalosStore,
    GaleriaStore,
    WebBodaStore,
    TextosBodaStore,
    FuentesStore,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'veta.boda'">
      <a class="veta-boda__volver" routerLink="/webs/bodas">
        <np-icon name="arrow-left" />
        {{ t('volver') }}
      </a>

      @if (boda.estado() === 'cargando') {
        <p role="status">{{ t('cargando') }}</p>
      } @else if (boda.estado() !== 'lista' || !boda.boda()) {
        <np-alert status="declined" [heading]="t('noSeAbre')" />
      } @else {
        <header class="veta-boda__cabecera">
          <div>
            <h1>{{ t('pareja', { novio: pareja().partnerA, novia: pareja().partnerB }) }}</h1>
            <p class="veta-boda__meta">
              @if (fecha(); as f) {
                {{ f }} ·
              }
              <code>{{ boda.boda()?.slug }}</code>
            </p>
          </div>
          <div class="veta-boda__derecha">
            <np-status-chip [status]="chipEstado()" [label]="t('estado.' + status())" />
            <!-- La vista previa, en otra pestaña (Gabriel, 2026-12-03). -->
            <a
              npButton
              variant="secondary"
              [routerLink]="[]"
              [queryParams]="{ previa: 1, seccion: seccion() }"
              target="_blank"
              rel="noopener"
            >
              <np-icon name="eye" />
              {{ t('vistaPrevia') }}
            </a>
            @if (status() === 'active' && webPublicada(); as url) {
              <!-- Con el verde de «Publicada», para que no se confunda con las demás. -->
              <a
                npButton
                variant="secondary"
                class="veta-boda__ver-web"
                [href]="url"
                target="_blank"
                rel="noopener"
              >
                <np-icon name="arrow-square-out" />
                {{ t('verWeb') }}
              </a>
            }
            <!-- Publicar (y el resto de cambios de estado), justo después de mirarla. -->
            @for (accion of acciones(); track accion) {
              <button
                npButton
                type="button"
                [variant]="
                  accion === 'publicar' || accion === 'reactivar' ? 'primary' : 'secondary'
                "
                [disabled]="!!bloqueo(accion) || cambiando()"
                (click)="cambiar(accion)"
              >
                {{ t('accion.' + accion) }}
              </button>
            }
          </div>
        </header>
        @if (previa()) {
          <veta-vista-previa (cerrar)="cerrarPrevia()" />
        }

        <!--
          Publicar sin «Tenemos toda la información»: no lo impide, pero lo
          pregunta (Gabriel, 2026-12-03). Si ya está todo, se marca de paso.
        -->
        @if (preguntandoInfo()) {
          <np-modal
            [open]="true"
            [heading]="t('infoIncompleta.titulo')"
            (closed)="preguntandoInfo.set(false)"
          >
            <p>{{ t('infoIncompleta.texto') }}</p>
            <p>{{ t('infoIncompleta.siEsta') }}</p>
            @if (falloMarcar()) {
              <np-alert status="declined" [heading]="t('infoIncompleta.fallo')" />
            }
            <div np-modal-actions>
              <button npButton variant="ghost" type="button" (click)="preguntandoInfo.set(false)">
                {{ t('infoIncompleta.esperar') }}
              </button>
              <button
                npButton
                variant="secondary"
                type="button"
                [disabled]="cambiando()"
                (click)="publicarIgualmente()"
              >
                {{ t('infoIncompleta.igualmente') }}
              </button>
              <button
                npButton
                variant="primary"
                type="button"
                [loading]="cambiando()"
                (click)="marcarYPublicar()"
              >
                <np-icon name="check" />
                {{ t('infoIncompleta.marcar') }}
              </button>
            </div>
          </np-modal>
        }

        <div class="veta-boda__estado">
          @for (accion of acciones(); track accion) {
            @if (bloqueo(accion); as motivo) {
              <!--
                Cerrado: Carmen ya sabe que falta mientras los novios no
                activen. Que esté, pero sin ocupar la pantalla de cada boda.
              -->
              <details class="veta-boda__bloqueo">
                <summary>
                  <np-icon name="warning" weight="fill" />
                  <span>{{ t('bloqueo.' + motivo + '.titulo') }}</span>
                  <np-icon class="veta-flecha" name="caret-down" />
                </summary>
                <p>{{ t('bloqueo.' + motivo + '.texto') }}</p>
                @if (seccion() !== 'formulario') {
                  <a [routerLink]="[]" [queryParams]="{ seccion: 'formulario' }">
                    <np-icon name="arrow-right" />
                    {{ t('bloqueo.' + motivo + '.ir') }}
                  </a>
                }
              </details>
            }
          }
        </div>

        <nav class="veta-boda__secciones" [attr.aria-label]="t('secciones')">
          @for (s of secciones; track s) {
            <a
              class="veta-boda__seccion"
              [class.veta-boda__seccion--activa]="seccion() === s"
              [attr.aria-current]="seccion() === s ? 'page' : null"
              [routerLink]="[]"
              [queryParams]="{ seccion: s }"
            >
              <np-icon [name]="iconos[s]" [weight]="seccion() === s ? 'fill' : 'regular'" />
              {{ t('seccion.' + s) }}
            </a>
          }
        </nav>

        <div class="veta-boda__contenido">
          @switch (seccion()) {
            @case ('datos') {
              <np-datos-boda />
            }
            @case ('web') {
              <veta-web-de-la-boda />
            }
            @case ('diseno') {
              <np-selector-plantilla />
              <veta-diseno-boda />
            }
            @case ('formulario') {
              <veta-activacion-qr
                [weddingId]="boda.boda()?.weddingId ?? ''"
                [slug]="boda.boda()?.slug ?? ''"
                [activada]="paraPublicar().respuestasActivadas"
                (reiniciada)="bodas.cargar()"
              />
              <np-preguntas-rsvp />
              <veta-formulario-previa />
            }
            @case ('comoLlegar') {
              <veta-como-llegar-boda />
            }
            @case ('regalos') {
              <np-panel-regalos />
            }
            @case ('autobuses') {
              <np-panel-autobuses />
            }
            @case ('programa') {
              <veta-programa-boda />
            }
            @case ('preguntas') {
              <np-panel-faqs />
            }
            @case ('portada') {
              <veta-portada-boda />
            }
            @case ('acuarelas') {
              <veta-acuarelas-boda />
            }
          }
        </div>
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--np-space-4);
    }
    .veta-boda__volver {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
      justify-self: start;
      color: var(--np-surface-text-muted);
      font-size: var(--np-text-sm);
    }
    .veta-boda__cabecera {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--np-space-3);
    }
    h1 {
      margin: 0;
      font-size: var(--np-text-xl);
    }
    .veta-boda__meta {
      margin: var(--np-space-1) 0 0;
      color: var(--np-surface-text-muted);
    }
    .veta-boda__estado {
      display: flex;
      flex-wrap: wrap;
      gap: var(--np-space-2);
    }
    .veta-boda__derecha {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--np-space-2);
    }
    .veta-boda__bloqueo {
      flex-basis: 100%;
      padding: var(--np-space-2) var(--np-space-3);
      border: 1px solid var(--np-surface-border);
      border-radius: var(--np-radius-md);
      background: var(--np-surface-surface);
      font-size: var(--np-text-sm);
    }
    .veta-boda__bloqueo summary {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      min-block-size: var(--np-tap-target);
      font-weight: var(--np-weight-medium);
      cursor: pointer;
      list-style: none;
    }
    .veta-boda__bloqueo summary::-webkit-details-marker {
      display: none;
    }
    .veta-boda__bloqueo summary np-icon:first-child {
      color: var(--np-pending-fg, var(--np-attention-fg, currentColor));
    }
    .veta-boda__bloqueo a {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
      min-block-size: var(--np-tap-target);
      font-weight: var(--np-weight-medium);
    }
    /* La flecha de los desplegables: a la derecha, y se da la vuelta al abrir. */
    .veta-flecha {
      margin-inline-start: auto;
      transition: transform 0.15s;
    }
    details[open] > summary .veta-flecha {
      transform: rotate(180deg);
    }
    .veta-boda__bloqueo p {
      margin: var(--np-space-1) 0 var(--np-space-2);
    }
    .veta-boda__estado np-alert {
      flex-basis: 100%;
    }
    .veta-boda__secciones {
      display: flex;
      gap: var(--np-space-2);
      overflow-x: auto;
      padding-block-end: var(--np-space-2);
      border-block-end: 1px solid var(--np-surface-border);
    }
    .veta-boda__seccion {
      display: inline-flex;
      align-items: center;
      gap: var(--np-space-1);
      flex-shrink: 0;
      min-block-size: 2.5rem;
      padding-inline: var(--np-space-3);
      border-radius: var(--np-radius-md);
      color: var(--np-surface-text);
      text-decoration: none;
      font-size: var(--np-text-sm);
    }
    .veta-boda__ver-web {
      border-color: var(--np-confirmed-fg);
      background: var(--np-confirmed-bg);
      color: var(--np-confirmed-fg);
    }
    .veta-boda__seccion--activa {
      background: var(--np-surface-alt);
      font-weight: var(--np-weight-bold);
      box-shadow: inset 0 -3px 0 var(--np-cat-rosa);
    }
  `,
})
export class BodaAbierta {
  protected readonly boda = inject(BodaStore);
  protected readonly bodas = inject(BodasStore);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly secciones = SECCIONES_DETALLE;
  private readonly router = inject(Router);
  /** Abierta desde el listado de bodas con `?previa=1`, para revisar cómo se ve. */
  protected readonly previa = signal(this.ruta.snapshot.queryParamMap.has('previa'));
  protected readonly iconos = ICONOS;
  protected readonly cambiando = signal(false);

  protected readonly seccion = toSignal(
    this.ruta.queryParamMap.pipe(map((q) => comoSeccion(q.get('seccion')))),
    { initialValue: comoSeccion(this.ruta.snapshot.queryParamMap.get('seccion')) },
  );

  /** Al cerrar se queda en la boda, por si hay algo que arreglar; sin `?previa`. */
  protected cerrarPrevia(): void {
    this.previa.set(false);
    if (!this.ruta.snapshot.queryParamMap.has('previa')) return;
    void this.router.navigate([], {
      relativeTo: this.ruta,
      queryParams: { previa: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected readonly pareja = computed(
    () => this.boda.boda()?.pareja ?? { partnerA: '', partnerB: '' },
  );
  protected readonly status = computed(() => this.boda.boda()?.status ?? 'draft');
  protected readonly fecha = computed(() => {
    const d = this.boda.boda()?.weddingDate;
    return d ? fechaLarga(d.toISOString().slice(0, 10)) : null;
  });
  protected readonly chipEstado = computed(() =>
    this.status() === 'active' ? 'confirmed' : this.status() === 'archived' ? 'info' : 'pending',
  );
  protected readonly acciones = computed(() => accionesDeEstado(this.status()));
  private readonly ubicacion = inject(DOCUMENT).location;
  /** La dirección de la web publicada, para abrirla en otra pestaña. */
  protected readonly webPublicada = computed(() => {
    const slug = this.boda.boda()?.slug;
    return slug ? webDeLaBoda(this.ubicacion.protocol, this.ubicacion.host, slug) : null;
  });

  /** Lo que la regla de publicación necesita saber de esta boda. */
  protected readonly paraPublicar = computed(() => {
    const b = this.boda.boda();
    const id = b?.weddingId ?? '';
    return {
      status: this.status(),
      confirmacionVisible: b ? confirmacionVisible(b.secciones, b.modulos) : true,
      respuestasActivadas: this.bodas.guardada(id)?.respuestasActivadas === true,
    };
  });

  protected bloqueo(accion: AccionEstado) {
    return bloqueoDe(accion, this.paraPublicar());
  }

  protected readonly preguntandoInfo = signal(false);
  protected readonly falloMarcar = signal(false);

  protected async cambiar(accion: AccionEstado, sinPreguntar = false): Promise<void> {
    const id = this.boda.boda()?.weddingId;
    if (!id || this.bloqueo(accion)) return;
    if (accion === 'publicar' && !sinPreguntar && this.bodas.guardada(id)?.infoCompleta !== true) {
      this.falloMarcar.set(false);
      this.preguntandoInfo.set(true);
      return;
    }
    this.cambiando.set(true);
    const resultado = await this.bodas.cambiarEstado(id, estadoTrasAccion(accion));
    if (resultado.ok) await this.boda.recargar();
    this.cambiando.set(false);
  }

  protected async publicarIgualmente(): Promise<void> {
    this.preguntandoInfo.set(false);
    await this.cambiar('publicar', true);
  }

  /** Marca «Tenemos toda la información» y publica. */
  protected async marcarYPublicar(): Promise<void> {
    const id = this.boda.boda()?.weddingId;
    const guardada = id ? this.bodas.guardada(id) : undefined;
    if (!id || !guardada) return;
    this.cambiando.set(true);
    const marcada = await this.bodas.actualizar(id, { ...datosDe(guardada), infoCompleta: true });
    this.cambiando.set(false);
    if (!marcada.ok) {
      this.falloMarcar.set(true);
      return;
    }
    this.preguntandoInfo.set(false);
    await this.cambiar('publicar', true);
  }
}

function datosDe(b: BodaGuardada): DatosAlta {
  return {
    novio: b.novio,
    novia: b.novia,
    fecha: b.fecha,
    lanzamiento: b.lanzamiento,
    haciendaId: b.haciendaId,
    iglesiaId: b.iglesiaId,
    infoCompleta: b.infoCompleta,
    slug: b.slug,
  };
}

function comoSeccion(valor: string | null): SeccionDetalle {
  return (SECCIONES_DETALLE as readonly string[]).includes(valor ?? '')
    ? (valor as SeccionDetalle)
    : 'datos';
}
