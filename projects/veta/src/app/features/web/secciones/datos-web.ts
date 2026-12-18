import type { Signal } from '@angular/core';

import type { UbicacionPublica } from '@nupcialis/features/public-site/mapa/ubicaciones';

import type { FuentePublica } from '../../../dominio/fuentes';
import type { TextosPublicos } from '../../../dominio/textos-boda';
import type {
  ComoLlegarPublico,
  FondoPublico,
  InvitacionPublica,
  ProgramaPublico,
} from '../../../dominio/web-veta';

/**
 * De dónde sacan sus datos las secciones propias de Veta (programa, «Cómo
 * llegar», texto de portada). Dos fuentes:
 *
 * - **La web pública** (`DatosWebVeta`): la proyección `public/veta`.
 * - **La vista previa del panel** (`DatosDeLaPrevia`): lo que Carmen tiene en
 *   pantalla, sin esperar a que se publique ni a que corra la proyección.
 *
 * Las secciones inyectan esta clase y no saben cuál de las dos les ha tocado.
 */
export abstract class DatosWeb {
  abstract readonly cargado: Signal<boolean>;
  /** La portada tipo invitación; `null`, la de la plantilla. */
  abstract readonly invitacion: Signal<InvitacionPublica | null>;
  /** La imagen detrás de toda la web; `null`, el color de la paleta. */
  abstract readonly fondo: Signal<FondoPublico | null>;
  abstract readonly programa: Signal<ProgramaPublico | null>;
  abstract readonly comoLlegar: Signal<ComoLlegarPublico | null>;
  abstract readonly fuentes: Signal<{
    titulos: FuentePublica | null;
    texto: FuentePublica | null;
  }>;
  abstract readonly textos: Signal<TextosPublicos>;
  /** Para los botones de Google Maps. */
  abstract readonly ubicaciones: Signal<readonly UbicacionPublica[]>;
  /** El id de la sección de autobuses si está a la vista, para el enlace. */
  abstract readonly seccionBuses: Signal<string | null>;
}
