import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';

import { provideFirebaseApp } from '@nupcialis/core/firebase/firebase.providers';
import { provideI18n } from '@nupcialis/core/i18n/i18n.providers';
import { environment } from '../../../../src/environments/environment';
import { routes } from './app.routes';

/**
 * Igual que la de Nupcialis: zoneless, router y la app de Firebase.
 *
 * El `environment` que se importa es el de Nupcialis **en el código**, pero al
 * compilar la app de Veta `angular.json` lo sustituye por
 * `projects/veta/src/environments/environment.ts`. Lo mismo le pasa a todo el
 * código compartido, que es justo lo que se busca.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
    ),
    provideHttpClient(withFetch()),
    provideFirebaseApp(environment),
    provideI18n(),
  ],
};
