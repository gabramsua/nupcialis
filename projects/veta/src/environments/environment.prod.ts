import type { AppEnvironment } from '../../../../src/environments/environment.model';

/**
 * La app de Veta en producción.
 *
 * Este fichero sustituye a `src/environments/environment.ts` al compilar la app
 * de Veta (`fileReplacements` en `angular.json`), así que todo el código
 * compartido con Nupcialis que importa `environments/environment` lee esto sin
 * saber para quién compila.
 *
 * **El proyecto de Firebase de Veta aún no existe** (`docs/veta/PARA-GABRIEL.md`,
 * paso 1). Hasta que Gabriel lo cree y pegue aquí su configuración web, la app
 * compila y arranca pero no puede hablar con Firebase. La configuración web no
 * es un secreto: viaja en el bundle de cualquier invitado.
 */
export const environment: AppEnvironment = {
  name: 'prod',
  production: true,
  // El dominio definitivo está por decidir (V-02).
  rootDomain: 'dominio-veta-pendiente.com',
  firebase: {
    apiKey: 'PENDIENTE',
    authDomain: 'veta-webs-pendiente.firebaseapp.com',
    projectId: 'veta-webs-pendiente',
    storageBucket: 'veta-webs-pendiente.firebasestorage.app',
    messagingSenderId: 'PENDIENTE',
    appId: 'PENDIENTE',
  },
  appCheckSiteKey: null,
};
