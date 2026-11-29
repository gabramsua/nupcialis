import { HttpClient } from '@angular/common/http';
import {
  EnvironmentProviders,
  Injectable,
  inject,
  isDevMode,
  makeEnvironmentProviders,
} from '@angular/core';
import { Translation, TranslocoLoader, provideTransloco } from '@jsverse/transloco';
import { Observable, forkJoin, map } from 'rxjs';

import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from '@nupcialis/core/i18n/i18n.providers';

/**
 * Los textos de Nupcialis con los cambios de Veta encima.
 *
 * La web pública es la de Nupcialis, y casi todo lo que dice vale tal cual.
 * Lo poco que no —«Esta boda ya se celebró» en vez de «ya pasó», un formulario
 * que no se puede cambiar después— va en `/i18n/sobre/<idioma>.json`, que
 * pisa solo esas claves. Así no hay que copiar ni mantener el fichero entero.
 *
 * Los *scopes* (`veta/es`, el del panel) se cargan sin mezclar nada.
 */
@Injectable({ providedIn: 'root' })
export class CargadorVeta implements TranslocoLoader {
  private readonly http = inject(HttpClient);

  getTranslation(idioma: string): Observable<Translation> {
    if (idioma.includes('/')) return this.http.get<Translation>(`/i18n/${idioma}.json`);
    return forkJoin([
      this.http.get<Translation>(`/i18n/${idioma}.json`),
      this.http.get<Translation>(`/i18n/sobre/${idioma}.json`),
    ]).pipe(map(([base, sobre]) => mezclar(base, sobre)));
  }
}

/** `sobre` pisa a `base` hoja a hoja. Ninguno de los dos se toca. */
export function mezclar(base: Translation, sobre: Translation): Translation {
  const salida: Translation = { ...base };
  for (const [clave, valor] of Object.entries(sobre)) {
    const previo: unknown = salida[clave];
    salida[clave] =
      esObjeto(valor) && esObjeto(previo) ? mezclar(previo as Translation, valor) : valor;
  }
  return salida;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

/** Igual que `provideI18n` de Nupcialis, con el cargador de arriba. */
export function provideI18nVeta(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideTransloco({
      config: {
        availableLangs: [...SUPPORTED_LANGUAGES],
        defaultLang: DEFAULT_LANGUAGE,
        fallbackLang: DEFAULT_LANGUAGE,
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
        missingHandler: { logMissingKey: isDevMode(), useFallbackTranslation: true },
      },
      loader: CargadorVeta,
    }),
  ]);
}
