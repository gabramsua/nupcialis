import { DOCUMENT, inject } from '@angular/core';
import type { CanMatchFn, Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

import { Indexacion } from '@nupcialis/core/seo/indexacion';
import { provideAppCheck } from '@nupcialis/core/firebase/appcheck.providers';
import { provideFirestore } from '@nupcialis/core/firebase/firestore.providers';
import { provideFirebaseFunctions } from '@nupcialis/core/firebase/functions.providers';
import { crearPuertaRegalosAbiertosFirebase } from '@nupcialis/core/firebase/regalos-abiertos-gateway.firebase';
import { SesionInvitado } from '@nupcialis/core/firebase/sesion-invitado';
import { CONTAR_VISITAS } from '@nupcialis/core/firebase/visita-web';
import { PUERTA_REGALOS_ABIERTOS } from '@nupcialis/core/regalos/regalos-abiertos-gateway';
import { tenantResolver } from '@nupcialis/core/tenant/tenant.resolver';
import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { PUERTA_CONFIRMACION_PUBLICA } from '../../core/confirmaciones/confirmacion-publica-gateway';
import { crearPuertaConfirmacionPublicaFirebase } from '../../core/firebase/confirmacion-publica.firebase';
import { slugDelHost } from './compartidos/slug';

/**
 * La web pública de cada boda de Veta, en `<slug>.<dominio>` (V3).
 *
 * Es la de Nupcialis: el mismo `PublicShell`, las mismas plantillas, la misma
 * proyección pública y el mismo `tenantResolver`. Lo que cambia:
 *
 * - **El dominio raíz no es la HOME de Nupcialis.** Sin subdominio no hay boda,
 *   y sale la página de Veta. Por eso las rutas de la boda van detrás de un
 *   `canMatch` y no se dejan al `tenantResolver`, que pintaría la landing.
 * - **Una sola página**: el formulario (abierto y cifrado) va dentro, en su
 *   sección, y no hay mapa aparte. `/confirmar` y `/mapa`, de enlaces viejos,
 *   llevan a la web. Aparte solo quedan las páginas de los novios: la
 *   activación (`/activar`) y sus respuestas (`/respuestas`).
 * - Sin contador de visitas ni sesión de invitado: la web es abierta.
 *
 * Los `providers` se repiten en cada ruta por lo mismo que en Nupcialis (D-18):
 * cada página carga Firebase en su propio trozo.
 */
const esBoda: CanMatchFn = () => slugDelHost(inject(DOCUMENT).location.hostname) !== null;

function deLaWeb() {
  return [
    provideTranslocoScope('veta'),
    provideIconSprite('public'),
    provideFirestore(),
    provideFirebaseFunctions(),
    provideAppCheck(),
    { provide: CONTAR_VISITAS, useValue: false },
    // Las webs de Veta no salen nunca en Google (Gabriel, 2026-12-03): pueden
    // llevar cuentas o fechas en que la casa está vacía, y se reparten por
    // WhatsApp. El `noindex` del HTML no se quita, diga lo que diga la boda.
    { provide: Indexacion, useValue: { aplicar: () => undefined } },
  ];
}

/** Las páginas de los novios: sin Firestore, solo invocables. Iconos del panel. */
function deLosNovios() {
  return [
    provideTranslocoScope('veta'),
    provideIconSprite('panel'),
    provideFirebaseFunctions(),
    provideAppCheck(),
    { provide: PUERTA_CONFIRMACION_PUBLICA, useFactory: crearPuertaConfirmacionPublicaFirebase },
  ];
}

export const webRoutes: Routes = [
  {
    path: '',
    canMatch: [esBoda],
    children: [
      {
        path: '',
        pathMatch: 'full',
        providers: [
          ...deLaWeb(),
          SesionInvitado,
          // El formulario va dentro de la web, en su sección.
          {
            provide: PUERTA_CONFIRMACION_PUBLICA,
            useFactory: crearPuertaConfirmacionPublicaFirebase,
          },
          {
            provide: PUERTA_REGALOS_ABIERTOS,
            useFactory: () => crearPuertaRegalosAbiertosFirebase('vetaRegalosAbiertos'),
          },
        ],
        resolve: { tenant: tenantResolver },
        loadComponent: () => import('./web-veta').then((m) => m.WebVeta),
      },
      {
        // Funciona en borrador: activar es lo que deja publicar.
        path: 'activar',
        providers: deLosNovios(),
        loadComponent: () => import('./activar/activar-veta').then((m) => m.ActivarVeta),
      },
      {
        path: 'respuestas',
        providers: deLosNovios(),
        loadComponent: () => import('./respuestas/respuestas-veta').then((m) => m.RespuestasVeta),
      },
      {
        // Desde el pie de la web. Sin Firebase: el texto es el mismo en todas.
        path: 'privacidad',
        providers: [provideTranslocoScope('veta')],
        loadComponent: () => import('./privacidad/privacidad-veta').then((m) => m.PrivacidadVeta),
      },
      { path: '**', redirectTo: '' },
    ],
  },
  {
    path: '',
    providers: [provideTranslocoScope('veta')],
    loadComponent: () => import('./proximamente').then((m) => m.Proximamente),
  },
];
