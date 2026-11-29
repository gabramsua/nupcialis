import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

/**
 * La web pública de cada boda de Veta, en `<slug>.<dominio>` (V3).
 *
 * Hasta V3 solo hay una página que dice qué es esto: el dominio raíz sin
 * subdominio no es ninguna boda. Cuando llegue, resolverá el tenant por
 * subdominio igual que Nupcialis y pintará las secciones de Veta.
 */
export const webRoutes: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('veta')],
    loadComponent: () => import('./proximamente').then((m) => m.Proximamente),
  },
];
