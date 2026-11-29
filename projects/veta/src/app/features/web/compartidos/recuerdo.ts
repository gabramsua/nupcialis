/**
 * El enlace de los novios, recordado en su propio móvil.
 *
 * Así, un mes después, basta con entrar en la web de la boda para volver a sus
 * respuestas, sin buscar el WhatsApp donde lo guardaron. Se guarda en el
 * almacenamiento del navegador, que es de cada subdominio: no sale del móvil y
 * ninguna otra web lo ve. El riesgo es el mismo que el de su WhatsApp abierto:
 * quien tenga su móvil desbloqueado.
 *
 * Todo con `try`: en modo privado, o con el almacenamiento bloqueado, no se
 * recuerda y ya está; el enlace sigue funcionando.
 */

const clave = (slug: string) => `veta.respuestas.${slug}`;

export function recordar(slug: string, fragmento: string): void {
  try {
    localStorage.setItem(clave(slug), fragmento);
  } catch {
    // Sin almacenamiento: no se recuerda.
  }
}

export function recordado(slug: string): string | null {
  try {
    return localStorage.getItem(clave(slug));
  } catch {
    return null;
  }
}

export function olvidar(slug: string): void {
  try {
    localStorage.removeItem(clave(slug));
  } catch {
    // Nada que olvidar.
  }
}
