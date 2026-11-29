import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
  type OnInit,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { validarRespuestas, type Pregunta as PreguntaDominio } from '@funciones/dominio/formulario';
import type { ResultadoTenant } from '@nupcialis/core/tenant/tenant-loader';
import type { FalloPregunta, Pregunta, Respuestas } from '@nupcialis/core/rsvp/rsvp-gateway';
import { visibles } from '@nupcialis/core/rsvp/visibilidad';
import { NpEmptyState } from '@nupcialis/design-system/components/empty-state/empty-state';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import {
  NpCamposFormulario,
  aplicarCambio,
  type CambioDeRespuesta,
} from '@nupcialis/features/public-site/rsvp/campos-formulario';
import { usarTemaDeLaBoda } from '@nupcialis/features/public-site/tema';

import {
  PUERTA_CONFIRMACION_PUBLICA,
  type FalloPublico,
  type FormularioAbierto,
} from '../../../core/confirmaciones/confirmacion-publica-gateway';
import { sellar } from '../../../dominio/cifrado';
import { contenidoNuevo } from '../../../dominio/respuestas';
import { HOJA } from '../compartidos/hoja';

type Estado = 'cargando' | 'cerrado' | 'listo' | 'enviado' | 'error';

/**
 * El formulario de confirmación de una boda de Veta (REQUISITOS de Veta §7.1).
 *
 * Abierto: sin nombre ni código, cualquiera con la web puede contestar, y cada
 * envío es una respuesta nueva (no se puede cambiar después; no hay a quién
 * apuntarla). Las preguntas se pintan con el componente de Nupcialis.
 *
 * **Lo que lo hace distinto**: la respuesta se valida y se **cifra aquí**, con
 * la clave pública de la boda, antes de salir del móvil del invitado. Al
 * servidor llega un sobre cerrado que solo abre el enlace de los novios. Por
 * eso la validación es del navegador: el servidor no puede leer lo que valida.
 */
@Component({
  selector: 'veta-confirmar',
  imports: [RouterLink, TranslocoDirective, NpIcon, NpEmptyState, NpCamposFormulario],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style]': 'colores()' },
  template: `
    <ng-container *transloco="let t">
      @switch (tenant()?.tipo) {
        @case ('ok') {
          <main class="vh">
            <a class="vf__volver" routerLink="/">
              <np-icon name="arrow-left" />
              {{ t('veta.confirmar.volver') }}
            </a>
            <p class="vh__antetitulo">{{ nombres() }}</p>
            <h1>{{ t('publico.confirmar.titulo') }}</h1>

            @switch (estado()) {
              @case ('cargando') {
                <p class="vh__ayuda">{{ t('publico.confirmar.cargando') }}</p>
              }
              @case ('cerrado') {
                <div class="vh__aviso" role="status">
                  <np-icon name="clock-countdown" weight="fill" />
                  <p>{{ t('veta.confirmar.cerrado') }}</p>
                </div>
              }
              @case ('error') {
                <div class="vh__aviso vh__aviso--mal" role="alert">
                  <np-icon name="warning" weight="fill" />
                  <p>{{ textoDelFallo(t) }}</p>
                </div>
                <button type="button" class="vh__boton" (click)="cargar()">
                  {{ t('publico.confirmar.reintentar') }}
                </button>
              }
              @case ('enviado') {
                <div class="vh__aviso vh__aviso--si" role="status">
                  <np-icon name="check-circle" weight="fill" />
                  <p>{{ t('veta.confirmar.enviado') }}</p>
                </div>
                <p class="vh__ayuda">{{ t('veta.confirmar.otraVez') }}</p>
                <div class="vh__acciones">
                  <button type="button" class="vh__boton vh__boton--suave" (click)="otra()">
                    {{ t('veta.confirmar.otra') }}
                  </button>
                  <a class="vh__boton" routerLink="/">{{ t('veta.confirmar.volver') }}</a>
                </div>
              }
              @case ('listo') {
                <p class="vf__privado">
                  <np-icon name="lock-simple" />
                  {{ t('veta.confirmar.privado') }}
                </p>
                <!-- submit y no ngSubmit: aquí no hay módulo de formularios (ver Confirmar). -->
                <form (submit)="enviar($event)" novalidate>
                  <np-campos-formulario
                    [preguntas]="aLaVista()"
                    [respuestas]="respuestas()"
                    [fallos]="fallos()"
                    (poner)="aplicar($event)"
                  />
                  @if (fallo(); as f) {
                    <div class="vh__aviso vh__aviso--mal" role="alert">
                      <np-icon name="warning" weight="fill" />
                      <p>{{ textoDelFallo(t) }}</p>
                    </div>
                  }
                  <button type="submit" class="vh__boton" [disabled]="enviando()">
                    {{
                      enviando() ? t('publico.confirmar.enviando') : t('publico.confirmar.enviar')
                    }}
                  </button>
                </form>
              }
            }
          </main>
        }
        @case ('no-publicada') {
          <np-empty-state
            icon="eye-slash"
            [title]="t('publico.noPublicada.titulo')"
            [description]="t('publico.noPublicada.descripcion')"
          />
        }
        @case ('archivada') {
          <np-empty-state
            icon="clock-countdown"
            [title]="t('publico.archivada.titulo')"
            [description]="t('publico.archivada.descripcion')"
          />
        }
        @case ('error') {
          <np-empty-state
            icon="warning"
            [title]="t('publico.error.titulo')"
            [description]="t('publico.error.descripcion')"
          />
        }
        @default {
          <np-empty-state
            icon="magnifying-glass"
            [title]="t('publico.noEncontrada.titulo')"
            [description]="t('publico.noEncontrada.descripcion')"
          />
        }
      }
    </ng-container>
  `,
  styles: [
    HOJA,
    `
      form {
        display: flex;
        flex-direction: column;
        gap: var(--np-space-5);
      }
      .vf__volver {
        display: inline-flex;
        align-items: center;
        gap: var(--np-space-1);
        min-block-size: var(--np-tap-target);
        margin-block-end: var(--np-space-3);
        color: inherit;
        font-size: var(--np-text-sm);
      }
      .vf__privado {
        display: flex;
        align-items: center;
        gap: var(--np-space-2);
        font-size: var(--np-text-sm);
        opacity: 0.8;
      }
    `,
  ],
})
export class ConfirmarVeta implements OnInit {
  private readonly puerta = inject(PUERTA_CONFIRMACION_PUBLICA);

  /** Lo resuelve `tenantResolver`: si no está publicada, no hay formulario. */
  readonly tenant = input<ResultadoTenant | null>(null);

  protected readonly colores = usarTemaDeLaBoda(this.tenant);

  protected readonly estado = signal<Estado>('cargando');
  protected readonly formulario = signal<FormularioAbierto | null>(null);
  protected readonly respuestas = signal<Respuestas>({});
  protected readonly fallo = signal<FalloPublico | 'respuestas' | null>(null);
  private readonly fallosDePregunta = signal<readonly FalloPregunta[]>([]);
  protected readonly enviando = signal(false);

  private readonly slug = computed(() => {
    const t = this.tenant();
    return t?.tipo === 'ok' ? t.slug : '';
  });

  protected readonly nombres = computed(() => {
    const t = this.tenant();
    if (t?.tipo !== 'ok') return '';
    const { partnerA, partnerB } = t.sitio.coupleNames;
    return [partnerA, partnerB].filter(Boolean).join(' & ');
  });

  protected readonly aLaVista = computed(() =>
    visibles(this.formulario()?.preguntas ?? [], this.respuestas()),
  );

  protected readonly fallos = computed(
    () => new Map(this.fallosDePregunta().map((f) => [f.questionId, f.motivo] as const)),
  );

  private iniciado = false;

  ngOnInit(): void {
    if (this.iniciado || this.tenant()?.tipo !== 'ok') return;
    this.iniciado = true;
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this.estado.set('cargando');
    this.fallo.set(null);
    const r = await this.puerta.formulario(this.slug());
    if (!r.ok) {
      this.fallo.set(r.fallo);
      this.estado.set('error');
      return;
    }
    this.formulario.set(r.valor);
    // Publicada sin activar no debería pasar (el panel no deja), pero si pasa
    // se dice que aún no se puede, no se rompe.
    this.estado.set(r.valor.abierto && r.valor.clavePublica ? 'listo' : 'cerrado');
  }

  protected aplicar(cambio: CambioDeRespuesta): void {
    this.respuestas.update((r) => aplicarCambio(r, cambio));
    this.fallosDePregunta.update((fs) => fs.filter((f) => f.questionId !== cambio.questionId));
    if (this.fallo() === 'respuestas' && this.fallosDePregunta().length === 0) this.fallo.set(null);
  }

  protected async enviar(evento: Event): Promise<void> {
    evento.preventDefault();
    const f = this.formulario();
    if (!f?.clavePublica || this.enviando()) return;

    const validacion = validarRespuestas(f.preguntas.map(aDominio), this.respuestas());
    if (!validacion.ok) {
      this.fallosDePregunta.set(validacion.fallos);
      this.fallo.set('respuestas');
      return;
    }

    this.enviando.set(true);
    this.fallo.set(null);
    try {
      const sobre = await sellar(f.clavePublica, contenidoNuevo(validacion.respuestas, new Date()));
      const r = await this.puerta.enviar(this.slug(), sobre);
      if (r.ok) {
        this.estado.set('enviado');
      } else {
        this.fallo.set(r.fallo);
      }
    } catch {
      this.fallo.set('error');
    } finally {
      this.enviando.set(false);
    }
  }

  /** Otra respuesta desde el mismo móvil: la de otra familia, por ejemplo. */
  protected otra(): void {
    this.respuestas.set({});
    this.fallosDePregunta.set([]);
    this.fallo.set(null);
    this.estado.set('listo');
  }

  protected textoDelFallo(t: (clave: string) => string): string {
    switch (this.fallo()) {
      case 'respuestas':
        return t('publico.confirmar.fallo.respuestas');
      case 'red':
        return t('publico.confirmar.fallo.red');
      case 'sin-verificar':
        return t('publico.confirmar.fallo.sin-verificar');
      case 'demasiadas':
        return t('veta.confirmar.fallo.demasiadas');
      case 'lleno':
        return t('veta.confirmar.fallo.lleno');
      case 'no-vale':
        return t('publico.confirmar.fallo.no-disponible');
      default:
        return t('publico.confirmar.fallo.desconocido');
    }
  }
}

/** La pregunta como la valida el dominio de las funciones, que es quien sabe. */
function aDominio(p: Pregunta): PreguntaDominio {
  return {
    ...p,
    target: 'guest',
    mapsTo: null,
    enabled: true,
    isSystem: false,
  };
}
