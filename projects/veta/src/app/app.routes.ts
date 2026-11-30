import { isDevMode } from '@angular/core';
import { Routes } from '@angular/router';

/**
 * Solo `loadChildren`, igual que en Nupcialis: este fichero no puede importar
 * nada de Firebase, o la web de los novios arrastraría el SDK entero.
 *
 * - `/webs`: el panel de Carmen.
 * - `/`: la web pública de cada boda, resuelta por subdominio (V3).
 */
export const routes: Routes = [
  // Páginas de desarrollo (`/dev/web`): fuera de producción ni se registran.
  ...(isDevMode()
    ? [
        {
          path: 'dev',
          loadChildren: () => import('./features/dev/dev.routes').then((m) => m.devRoutes),
        },
      ]
    : []),
  {
    path: 'webs',
    loadChildren: () => import('./features/panel/panel.routes').then((m) => m.panelRoutes),
  },
  {
    path: '',
    loadChildren: () => import('./features/web/web.routes').then((m) => m.webRoutes),
  },
];
