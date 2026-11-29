import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { AvisosDelPanel } from './avisos/avisos.store';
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
      enCamino('paletas', 'V2'),
      enCamino('fuentes', 'V2'),
      enCamino('formulario', 'V4'),
      enCamino('preguntas', 'V4'),
      enCamino('galeria', 'V2'),
    ],
  },
];
