import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { PUERTA_PALETAS, crearPuertaPaletasEnMemoria } from '../../core/paletas/paletas-gateway';
import { AvisosDelPanel } from './avisos/avisos.store';
import { PALETAS_DE_MUESTRA } from './paletas/muestras';
import type { ClaveMenu } from './menu';

/**
 * El panel de Carmen en `<dominio>/webs`.
 *
 * Los servicios de Firebase se proveerán aquí, por ruta, igual que en
 * Nupcialis (D-18), cuando exista el proyecto de Firebase de Veta (V0.5). La
 * guarda de acceso con los claims `estudio` y `superadmin` llega en V0.8: hasta
 * entonces el panel no habla con Firebase y no hay nada que proteger.
 */
function enCamino(clave: ClaveMenu, fase: string) {
  return {
    path: clave,
    data: { clave, fase },
    loadComponent: () => import('./en-camino/en-camino').then((m) => m.EnCamino),
  };
}

export const panelRoutes: Routes = [
  {
    path: '',
    providers: [provideIconSprite('panel'), provideTranslocoScope('veta'), AvisosDelPanel],
    loadComponent: () => import('./veta-shell').then((m) => m.VetaShell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'bodas' },
      enCamino('bodas', 'V1'),
      enCamino('avisos', 'V4'),
      {
        path: 'paletas',
        // En memoria hasta que exista Firestore de Veta (V0.5): se puede probar
        // cómo se trabaja con la pantalla, pero no guarda nada al recargar.
        providers: [
          {
            provide: PUERTA_PALETAS,
            useFactory: () => crearPuertaPaletasEnMemoria(PALETAS_DE_MUESTRA),
          },
        ],
        loadComponent: () => import('./paletas/paletas').then((m) => m.PantallaPaletas),
      },
      enCamino('fuentes', 'V2'),
      enCamino('formulario', 'V4'),
      enCamino('preguntas', 'V4'),
      enCamino('galeria', 'V2'),
    ],
  },
];
