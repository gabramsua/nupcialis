import { InjectionToken, inject, type Signal } from '@angular/core';

import { SessionStore } from '../auth/session.store';

/**
 * La boda sobre la que trabaja el panel.
 *
 * En Nupcialis es siempre la de la sesión: el `weddingId` sale del claim del
 * token (regla 1) y nadie provee este token, así que `injectBodaActiva()` cae
 * al `SessionStore` y todo sigue exactamente como estaba.
 *
 * En Veta no hay pareja con sesión: la persona del estudio abre una boda de su
 * lista y edita esa. La app de Veta provee este token en la ruta del detalle de
 * la boda, con el id de la ruta. Eso **no** es saltarse la regla 1: el permiso
 * no sale de la URL sino del claim de estudio, y son las reglas de Firestore
 * del proyecto de Veta las que deciden si ese claim puede tocar esa boda. La
 * URL solo dice cuál de las suyas quiere ver.
 *
 * Se provee por ruta y nunca en la raíz, como todo lo que depende de la sesión.
 */
export const BODA_ACTIVA = new InjectionToken<Signal<string | null>>('BODA_ACTIVA');

/**
 * El `weddingId` con el que trabajan los stores del panel.
 *
 * Primero el token, si alguien lo provee; si no, el de la sesión. El orden
 * importa: en Veta no existe `SessionStore` de pareja, y pedirlo daría un
 * NG0201.
 */
export function injectBodaActiva(): Signal<string | null> {
  return inject(BODA_ACTIVA, { optional: true }) ?? inject(SessionStore).weddingId;
}
