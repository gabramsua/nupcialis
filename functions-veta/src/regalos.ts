/**
 * Los regalos de la web, sin sesión: `getOpenGifts` de Nupcialis tal cual, con
 * el prefijo de Veta. Mismas condiciones (plan básico, publicada, módulo
 * encendido) y mismas respuestas genéricas.
 */

import { onCall } from 'firebase-functions/v2/https';

import { regalosAbiertos } from '../../functions/src/gifts-abiertos';
import { EXIGIR_APP_CHECK } from '../../functions/src/firebase';
import { REGION } from './region';

export const vetaRegalosAbiertos = onCall<{ slug?: unknown }>(
  { region: REGION, enforceAppCheck: EXIGIR_APP_CHECK },
  (peticion) => regalosAbiertos(peticion.data?.slug),
);
