import { resolverTenant } from '@nupcialis/core/tenant/tenant-resolution';

import { environment } from '../../../../../../../src/environments/environment';

/**
 * El slug de la boda por el subdominio, o `null` en el dominio raíz.
 *
 * Igual que lo resuelve la web de Nupcialis: el `environment` se sustituye por
 * el de Veta al compilar, así que `rootDomain` es el de Veta.
 */
export function slugDelHost(hostname: string): string | null {
  const destino = resolverTenant(hostname, environment.rootDomain);
  return destino.superficie === 'boda' ? destino.slug : null;
}
