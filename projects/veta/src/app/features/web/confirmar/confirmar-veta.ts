import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
  type OnInit,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { validarRespuestas, type Pregunta as PreguntaDominio } from '@funciones/dominio/formulario';
import type { ResultadoTenant } from '@nupcialis/core/tenant/tenant-loader';
import type { FalloPregunta, Pregunta, Respuestas } from '@nupcialis/core/rsvp/rsvp-gateway';
import { visibles } from '@nupcialis/core/rsvp/visibilidad';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import {
  NpCamposFormulario,
  aplicarCambio,
  type CambioDeRespuesta,
} from '@nupcialis/features/public-site/rsvp/campos-formulario';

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
 * El formulario de confirmación de una boda de Veta (REQUISITOS de Veta §7.1),
 * **dentro de la web**, en su sección: la web es una sola página y no se sale
 * de ella para contestar.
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
  imports: [TranslocoDirective, NpIcon, NpCamposFormulario],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (tenant()?.tipo === 'ok') {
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
            <button type="button" class="vh__boton vh__boton--suave" (click)="otra()">
              {{ t('veta.confirmar.otra') }}
            </button>
          }
          @case ('listo') {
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
              @if (probado()) {
                <div class="vh__aviso vh__aviso--si" role="status">
                  <np-icon name="check-circle" weight="fill" />
                  <p>{{ t('veta.confirmar.probado') }}</p>
                </div>
              }
              <button type="submit" class="vh__boton" [disabled]="enviando()">
                {{ enviando() ? t('publico.confirmar.enviando') : t('publico.confirmar.enviar') }}
              </button>
            </form>
          }
        }
      }
    </ng-container>
  `,
  styles: [
    HOJA,
    `
      /* Una sección más de la página: ni pantalla entera ni fondo propio. */
      :host {
        min-block-size: 0;
        background: none;
        color: inherit;
      }
      form {
        display: flex;
        flex-direction: column;
        gap: var(--np-space-5);
      }
    `,
  ],
})
export class ConfirmarVeta implements OnInit {
  private readonly puerta = inject(PUERTA_CONFIRMACION_PUBLICA);

  /** El de la web: si no está publicada, no hay formulario. */
  readonly tenant = input<ResultadoTenant | null>(null);
  /**
   * Vista previa del panel: se rellena y se comprueba como el de verdad, pero
   * no se cifra ni se manda nada.
   */
  readonly soloVer = input(false);
  protected readonly probado = signal(false);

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

  /**
   * Las preguntas a la vista. En la vista previa, **todas**, también las que
   * dependen de otra respuesta: Carmen quiere ver el formulario completo, y la
   * vista previa de la web no deja pulsar.
   */
  protected readonly aLaVista = computed(() => {
    const preguntas = (this.formulario()?.preguntas ?? []).map(sinAyudaVieja);
    return this.soloVer() ? preguntas : visibles(preguntas, this.respuestas());
  });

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
      this.probado.set(false);
      return;
    }
    // En la vista previa se llega hasta aquí: está bien rellenado, y no se manda.
    if (this.soloVer()) {
      this.probado.set(true);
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

/**
 * La ayuda que traía la pregunta del nombre al principio («Si venís varios…»):
 * cada persona contesta su formulario, así que ya no vale. Las bodas y las
 * plantillas creadas antes la llevan guardada; aquí se deja de enseñar.
 */
const AYUDA_VIEJA_DEL_NOMBRE = 'Si venís varios, escribid los nombres de todos.';

function sinAyudaVieja(p: Pregunta): Pregunta {
  return p.helpText === AYUDA_VIEJA_DEL_NOMBRE ? { ...p, helpText: '' } : p;
}
