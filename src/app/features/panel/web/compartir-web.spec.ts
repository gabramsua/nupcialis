import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { provideIconSprite } from '../../../design-system/icons/icon-sprite.providers';
import { BodaStore } from '../boda.store';
import { VARIANTE_NUPCIALIS, VARIANTE_PANEL, type VariantePanel } from '../variante';
import { NpCompartirWeb } from './compartir-web';

/**
 * «Mandar vuestra web»: en Nupcialis, abierto y con el enlace de donde se mira
 * el panel; en otra app (Veta), lo que diga su variante.
 */

const ES = JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>;

function montar(variante?: VariantePanel) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: ES },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [
      provideIconSprite('panel'),
      {
        provide: BodaStore,
        useValue: {
          boda: signal({
            slug: 'juanymaria',
            pareja: { partnerA: 'Juan', partnerB: 'María' },
            weddingDate: null,
          }),
        },
      },
      ...(variante ? [{ provide: VARIANTE_PANEL, useValue: variante }] : []),
    ],
  });
  const fixture = TestBed.createComponent(NpCompartirWeb);
  fixture.detectChanges();
  const raiz = fixture.nativeElement as HTMLElement;
  return { raiz, mensaje: () => raiz.querySelector('textarea')?.value ?? '' };
}

describe('mandar la web', () => {
  it('en Nupcialis está a la vista, con el enlace de donde se mira el panel', () => {
    const p = montar();
    expect(p.raiz.querySelector('details')).toBeNull();
    expect(p.mensaje()).toContain(location.origin);
  });

  it('con la variante de otra app: plegado, con su mensaje y el enlace de la boda', () => {
    const p = montar({
      ...VARIANTE_NUPCIALIS,
      compartirWeb: {
        plegado: true,
        plantilla: 'Hola, {novios}: {enlace}',
        enlace: (slug) => `https://${slug}.ejemplo.com`,
      },
    });
    const plegado = p.raiz.querySelector('details');
    expect(plegado).not.toBeNull();
    expect(plegado?.open).toBe(false);
    expect(plegado?.querySelector('summary .cw__flecha')).not.toBeNull();
    expect(p.mensaje()).toBe('Hola, Juan y María: https://juanymaria.ejemplo.com');
  });
});
