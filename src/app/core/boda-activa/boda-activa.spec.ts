import { Injector, runInInjectionContext, signal } from '@angular/core';
import { describe, expect, it } from 'vitest';

import { SessionStore } from '../auth/session.store';
import { BODA_ACTIVA, injectBodaActiva } from './boda-activa';

/**
 * De dónde saca el panel la boda con la que trabaja.
 *
 * Lo que se vigila es que Nupcialis no note nada: sin nadie que provea
 * `BODA_ACTIVA`, la boda es la del claim de la sesión, como siempre (regla 1).
 * Y que, cuando la app de Veta lo provee, no se llegue a pedir `SessionStore`,
 * que allí no existe.
 */

describe('injectBodaActiva', () => {
  it('sin BODA_ACTIVA, es la boda de la sesión', () => {
    const deLaSesion = signal<string | null>('boda-del-claim');
    const injector = Injector.create({
      providers: [{ provide: SessionStore, useValue: { weddingId: deLaSesion } }],
    });

    const boda = runInInjectionContext(injector, () => injectBodaActiva());

    expect(boda()).toBe('boda-del-claim');
  });

  it('con BODA_ACTIVA, es esa y no se pide la sesión', () => {
    const abierta = signal<string | null>('boda-abierta');
    const injector = Injector.create({
      providers: [{ provide: BODA_ACTIVA, useValue: abierta }],
    });

    // Sin SessionStore en el inyector: si se pidiera, esto lanzaría NG0201.
    const boda = runInInjectionContext(injector, () => injectBodaActiva());

    expect(boda()).toBe('boda-abierta');
    abierta.set('otra');
    expect(boda()).toBe('otra');
  });
});
