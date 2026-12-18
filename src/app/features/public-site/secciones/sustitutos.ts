import { InjectionToken, type Type } from '@angular/core';

/**
 * Secciones de la web que otro producto puede pintar a su manera.
 *
 * Nupcialis no lo usa: nadie provee el token y todo se pinta como siempre.
 * Veta (`projects/veta`) reutiliza esta web y tiene su propio «Programa» en
 * imagen y su «Cómo llegar» con las acuarelas de Carmen; los pone aquí en vez
 * de copiar las doce plantillas para cambiar dos `@case`.
 *
 * Es una función y no un mapa fijo para que el otro producto decida **por
 * boda**, leyendo sus señales: si una boda de Veta tiene el programa en modo
 * timeline, devuelve `null` y sale la cronología de Nupcialis.
 */
export type SeccionSustituible = 'cronologia' | 'mapa' | 'portada' | 'portadaEntera' | 'rsvp';
// 'rsvp' es el cartel que lleva al formulario: Veta pone el formulario mismo.
// 'portada' no sustituye nada: es lo que va **debajo** de la cuenta atrás en la
// portada (`portada-extra.ts`). En Nupcialis, nada.
// 'portadaEntera' sí: la portada de la plantilla entera, cambiada por otra que
// recibe los mismos `datos` (`portada-entera.ts`). Veta pone ahí su portada
// tipo invitación; el resto de la página sigue siendo de la plantilla.

export type Sustitutos = (tipo: SeccionSustituible) => Type<unknown> | null;

export const SUSTITUTOS_DE_SECCION = new InjectionToken<Sustitutos>('SUSTITUTOS_DE_SECCION');
