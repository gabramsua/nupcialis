import { computed, inject, signal, type Signal } from '@angular/core';

import type { PuertaRegalosAbiertos } from '@nupcialis/core/regalos/regalos-abiertos-gateway';
import type { ResultadoTenant } from '@nupcialis/core/tenant/tenant-loader';
import { BodaStore } from '@nupcialis/features/panel/boda.store';
import { PreguntasStore } from '@nupcialis/features/panel/rsvp/preguntas.store';
import { seccionesDeLaBoda, usarDatosPrevia } from '@nupcialis/features/panel/web/datos-previa';
import type { DatosPortada } from '@nupcialis/features/public-site/plantillas/portada';

import { PUERTA_WEB_BODA } from '../../../core/bodas/web-boda-gateway';
import { GaleriaStore } from '../../../core/galeria/galeria.store';
import { fuentePublica, type FuentesDeBoda } from '../../../dominio/fuentes';
import { proyectarTextos } from '../../../dominio/textos-boda';
import { proyectarWebVeta, type ImagenParaProyectar } from '../../../dominio/web-veta';
import type { PuertaConfirmacionPublica } from '../../../core/confirmaciones/confirmacion-publica-gateway';
import { DatosWeb } from '../../web/secciones/datos-web';
import { FuentesStore } from '../fuentes/fuentes.store';
import { TextosBodaStore } from './textos-boda.store';
import { WebBodaStore } from './web-boda.store';

/**
 * Los datos de la vista previa: **lo que Carmen tiene en pantalla**, no lo
 * publicado. Hace en el navegador lo mismo que la proyección del servidor
 * (`proyectarWebVeta`, `proyectarTextos`, `fuentePublica`) con los stores de
 * la boda abierta, así que cada cambio se ve al momento.
 *
 * El HTML de los textos no se sanea aquí: lo sanea Angular al pintarlo, y es
 * Carmen viendo lo que ella misma acaba de escribir.
 */
export class DatosDeLaPrevia extends DatosWeb {
  private readonly web = inject(WebBodaStore);
  private readonly galeria = inject(GaleriaStore);
  private readonly textosBoda = inject(TextosBodaStore);
  private readonly fuentesStore = inject(FuentesStore);
  private readonly puerta = inject(PUERTA_WEB_BODA);
  private readonly boda = inject(BodaStore);

  private readonly base = usarDatosPrevia(() => seccionesDeLaBoda(this.boda));

  /**
   * Lo que pinta la plantilla de Nupcialis: igual que su propia vista previa,
   * más el slug y la web de una página, que es lo que hace que los regalos se
   * pinten dentro y no como un cartel que lleva a otra pantalla.
   */
  readonly portada: Signal<DatosPortada> = computed(() => ({
    ...this.base(),
    slug: this.boda.boda()?.slug || 'previa',
    layout: 'onepage',
  }));

  private readonly elegidas = signal<FuentesDeBoda>({ titulos: null, texto: null });

  readonly cargado = signal(true);

  private readonly publica = computed(() => {
    const imagenes = new Map<string, ImagenParaProyectar>(
      this.galeria.imagenes().map((i) => [i.id, i]),
    );
    return proyectarWebVeta(this.web.web(), imagenes);
  });

  readonly invitacion = computed(() => this.publica().invitacion);
  readonly fondo = computed(() => this.publica().fondo);
  readonly programa = computed(() => this.publica().programa);
  readonly comoLlegar = computed(() => this.publica().comoLlegar);

  private fuente(id: string | null) {
    return fuentePublica(this.fuentesStore.fuente(id));
  }

  readonly fuentes = computed(() => ({
    titulos: this.fuente(this.elegidas().titulos),
    texto: this.fuente(this.elegidas().texto),
  }));

  readonly textos = computed(() =>
    proyectarTextos(
      this.textosBoda.textos(),
      (html) => html,
      (id) => this.fuente(id),
    ),
  );

  readonly ubicaciones = computed(() => this.portada().ubicaciones);
  readonly seccionBuses = computed(
    () => this.portada().secciones.find((s) => s.type === 'buses' && s.enabled)?.id ?? null,
  );

  constructor() {
    super();
    // Las fuentes elegidas viven en «Diseño»; aquí se leen al abrir.
    const id = this.boda.boda()?.weddingId;
    if (id) {
      void this.puerta.leerDiseno(id).then((d) => {
        if (d) this.elegidas.set(d.fuentes);
      });
    }
  }
}

/**
 * Los regalos en la vista previa: la cuenta que Carmen tiene en «Regalos», sin
 * esperar a publicar. La web de verdad los pide a `vetaRegalosAbiertos`.
 */
export function regalosDeLaPrevia(): PuertaRegalosAbiertos {
  const boda = inject(BodaStore);
  return {
    async listar() {
      const aportacion = boda.boda()?.aportacion ?? {
        iban: null,
        titular: '',
        bizum: null,
        mensaje: '',
      };
      return { ok: true, aportacion, regalos: [] };
    },
  };
}

/** Un tenant que solo dice «publicada»: el formulario de la previa no pide más. */
export const TENANT_DE_LA_PREVIA = {
  tipo: 'ok',
  slug: 'previa',
} as unknown as ResultadoTenant;

/**
 * El formulario en la vista previa: las preguntas que hay ahora en el panel,
 * abierto y sin clave de verdad. Se rellena y se comprueba, y nada sale de aquí
 * (`ConfirmarVeta` con `soloVer`).
 */
export function formularioDeLaPrevia(): PuertaConfirmacionPublica {
  const preguntas = inject(PreguntasStore);
  const no = async () => ({ ok: false as const, fallo: 'error' as const });
  return {
    async formulario() {
      if (preguntas.preguntas().length === 0) await preguntas.cargar();
      return {
        ok: true,
        valor: {
          abierto: true,
          clavePublica: {} as JsonWebKey,
          preguntas: [...preguntas.preguntas()],
        },
      };
    },
    enviar: no,
    activar: no,
    leer: no,
    regenerar: no,
  };
}
