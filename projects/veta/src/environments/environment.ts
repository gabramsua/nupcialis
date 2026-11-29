import type { AppEnvironment } from '../../../../src/environments/environment.model';

/**
 * La app de Veta en local, contra **su** proyecto de Firebase.
 *
 * Este fichero sustituye a `src/environments/environment.ts` al compilar la app
 * de Veta (`fileReplacements` en `angular.json`), así que todo el código
 * compartido con Nupcialis que importa `environments/environment` lee esto sin
 * saber para quién compila.
 *
 * Proyecto `veta-webs` (alias `veta` en `.firebaserc`). La configuración web
 * no es un secreto: viaja en el bundle de cualquier invitado. La clave de App
 * Check es la de reCAPTCHA Enterprise de tipo puntuación.
 */
export const environment: AppEnvironment = {
  name: 'dev',
  production: false,
  // Las webs de los novios en local: `<slug>.localhost:4300`.
  rootDomain: 'localhost',
  firebase: {
    apiKey: 'AIzaSyBQiEIUT99P2M8i1Ldf-xj-ODgyqTZ30_0',
    authDomain: 'veta-webs.firebaseapp.com',
    projectId: 'veta-webs',
    storageBucket: 'veta-webs.firebasestorage.app',
    messagingSenderId: '126449646013',
    appId: '1:126449646013:web:ca97591d3ae9d51a1a7ad4',
  },
  appCheckSiteKey: '6LdVqTguAAAAAFb7ZL-4QPWHWPv5yO3UMBNkaZuQ',
};
