/**
 * Las direcciones que se dan a los novios (REQUISITOS de Veta §7.2).
 *
 * El panel vive en `<dominio>/webs` y cada boda en `<slug>.<dominio>`, así que
 * la web de una boda es el host del panel con el slug delante. Sale del host de
 * verdad y no de la configuración para que funcione igual en local
 * (`localhost:4300` → `juanymaria.localhost:4300`) que en producción.
 *
 * El código va **detrás del `#`**: el navegador no lo manda al servidor, ni a
 * los logs de Vercel.
 */
export function webDeLaBoda(protocolo: string, hostDelPanel: string, slug: string): string {
  return `${protocolo}//${slug}.${hostDelPanel}`;
}

export function enlaceDeActivacion(
  protocolo: string,
  hostDelPanel: string,
  slug: string,
  codigo: string,
): string {
  return `${webDeLaBoda(protocolo, hostDelPanel, slug)}/activar#${codigo}`;
}
