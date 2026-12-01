/**
 * El código del QR de activación, guardado mientras dura la pestaña.
 *
 * `ActivarVeta` quita el código de la barra en cuanto lo lee, para que no se
 * quede en el historial. Pero si la activación falla y la página dice
 * «Recarga» (App Check, la red), al recargar el código ya no está y se acaba
 * en «Este código ya no vale» sin que lo sea. Así que se guarda en
 * `sessionStorage`: es de este subdominio y de esta pestaña, y se borra solo
 * al cerrarla. Se olvida en cuanto la activación sale bien o el servidor dice
 * que el código no vale.
 *
 * Todo con `try`: sin almacenamiento, se comporta como antes.
 */

const clave = (slug: string) => `veta.activar.${slug}`;

export function guardarCodigo(slug: string, codigo: string): void {
  try {
    sessionStorage.setItem(clave(slug), codigo);
  } catch {
    // Sin almacenamiento: no se guarda.
  }
}

export function codigoGuardado(slug: string): string | null {
  try {
    return sessionStorage.getItem(clave(slug));
  } catch {
    return null;
  }
}

export function olvidarCodigo(slug: string): void {
  try {
    sessionStorage.removeItem(clave(slug));
  } catch {
    // Nada que olvidar.
  }
}
