import { computed, inject, type Provider, type Signal } from '@angular/core';

import { PUERTA_REGALOS_ABIERTOS } from '@nupcialis/core/regalos/regalos-abiertos-gateway';
import { variablesDeMarca } from '@nupcialis/core/tenant/marca';
import { BodaStore } from '@nupcialis/features/panel/boda.store';
import { OPCIONES_WEB } from '@nupcialis/features/public-site/secciones/opciones-web';
import { SUSTITUTOS_DE_SECCION } from '@nupcialis/features/public-site/secciones/sustitutos';

import { PUERTA_CONFIRMACION_PUBLICA } from '../../../core/confirmaciones/confirmacion-publica-gateway';
import { variablesDeFondo } from '../../web/compartidos/fondo-web';
import { DatosWeb } from '../../web/secciones/datos-web';
import { FuentesWeb } from '../../web/secciones/fuentes-web';
import { OPCIONES_WEB_VETA, sustitutosVeta } from '../../web/secciones/sustitutos-veta';
import { DatosDeLaPrevia, formularioDeLaPrevia, regalosDeLaPrevia } from './datos-de-la-previa';

/**
 * Lo que hace falta para que una plantilla de Nupcialis se pinte **como la web
 * de Veta** dentro del panel: sus secciones propias (programa, «Cómo llegar»,
 * texto de portada, formulario), sus opciones (una página, autobuses en fila,
 * preguntas sin grupos) y los datos del panel en lugar de los publicados.
 *
 * Lo usan la «Vista previa» de la cabecera y el visor de «La web», para que
 * enseñen lo mismo que verán los invitados.
 */
export const PROVEEDORES_DE_LA_PREVIA: Provider[] = [
  { provide: DatosWeb, useFactory: () => new DatosDeLaPrevia() },
  FuentesWeb,
  { provide: SUSTITUTOS_DE_SECCION, useFactory: sustitutosVeta },
  { provide: OPCIONES_WEB, useValue: OPCIONES_WEB_VETA },
  { provide: PUERTA_REGALOS_ABIERTOS, useFactory: regalosDeLaPrevia },
  { provide: PUERTA_CONFIRMACION_PUBLICA, useFactory: formularioDeLaPrevia },
];

/**
 * La paleta y las fuentes de Carmen, como variables CSS para el marco de la
 * previa. Con `conFondo`, también el fondo de imagen: solo donde se pinta
 * `veta-fondo-web`, porque deja transparente la plantilla.
 */
export function usarEstiloDeLaPrevia(conFondo = false): Signal<Record<string, string>> {
  const boda = inject(BodaStore);
  const datos = inject(DatosWeb);
  const fuentes = inject(FuentesWeb);
  return computed(() => ({
    ...variablesDeMarca(boda.boda()?.palette ?? null),
    ...(conFondo ? variablesDeFondo(datos.fondo()) : {}),
    ...fuentes.aplicar(
      datos.fuentes(),
      Object.values(datos.textos()).map((t) => t?.fuente ?? null),
    ),
  }));
}
