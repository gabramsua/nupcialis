/**
 * Quién responde de los datos de los invitados: Veta (REQUISITOS de Veta §9).
 * Sale en la página de privacidad de cada web de boda (`/privacidad`).
 *
 * **Vacío a propósito** hasta que Carmen conteste el `DATOS-LEGALES.md` de su
 * web: con algún dato vacío, ni el enlace del pie ni la página salen. Una
 * política con huecos es peor que ninguna. Rellenarlo es lo único que hace
 * falta para que aparezca.
 */
export interface DatosLegales {
  /** Nombre o razón social del titular. */
  readonly titular: string;
  readonly nif: string;
  /** Domicilio fiscal completo. */
  readonly domicilio: string;
  /** El correo para ejercer los derechos. */
  readonly correo: string;
  /** Cuánto se guardan las respuestas, en palabras: «hasta un año después de la boda». */
  readonly conservacion: string;
}

export const DATOS_LEGALES: DatosLegales = {
  titular: '',
  nif: '',
  domicilio: '',
  correo: '',
  conservacion: '',
};

/** Solo si están todos: una política a medias no se publica. */
export function legalesCompletos(d: DatosLegales = DATOS_LEGALES): boolean {
  return Object.values(d).every((v) => v.trim() !== '');
}
