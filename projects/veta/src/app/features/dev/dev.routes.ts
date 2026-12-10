import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

/**
 * Las páginas de desarrollo de Veta. Solo existen fuera de producción
 * (`isDevMode()` en `app.routes.ts`), en su propio trozo.
 */
export const devRoutes: Routes = [
  {
    // La web de una boda con todo relleno, sin Firebase (ver web-de-muestra.ts).
    path: 'web',
    providers: [provideTranslocoScope('veta'), provideIconSprite('public')],
    loadComponent: () => import('./web-de-muestra').then((m) => m.WebDeMuestra),
  },
  {
    // El explorador de respuestas de los novios, con respuestas inventadas.
    path: 'respuestas',
    providers: [provideTranslocoScope('veta'), provideIconSprite('panel')],
    loadComponent: () => import('./respuestas-de-muestra').then((m) => m.RespuestasDeMuestra),
  },
  {
    // La galería de Carmen con su buscador, con carpetas y acuarelas inventadas.
    path: 'galeria',
    providers: [provideTranslocoScope('veta'), provideIconSprite('panel')],
    loadComponent: () => import('./galeria-de-muestra').then((m) => m.GaleriaDeMuestra),
  },
  {
    // El panel del superadmin con actividad, accesos y bodas inventados.
    path: 'superadmin',
    providers: [provideTranslocoScope('veta'), provideIconSprite('panel')],
    loadComponent: () => import('./superadmin-de-muestra').then((m) => m.SuperadminDeMuestra),
  },
];
