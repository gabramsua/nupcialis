import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { provideIconSprite } from '../../../design-system/icons/icon-sprite.providers';
import { SUSTITUTOS_DE_SECCION } from '../secciones/sustitutos';
import { NpRsvpLlamada } from './rsvp-llamada';

@Component({ selector: 'np-otro-formulario', template: 'El formulario de otro producto' })
class OtroFormulario {}

const ES = JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>;

describe('el cartel de confirmar asistencia', () => {
  it('lleva al formulario y lo dice', () => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es: ES },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        }),
      ],
      providers: [provideIconSprite('public'), provideRouter([])],
    });
    const fixture = TestBed.createComponent(NpRsvpLlamada);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    expect(raiz.querySelector('a')?.getAttribute('href')).toBe('/confirmar');
    expect(raiz.textContent).toContain('Confirmar asistencia');
  });

  it('si otro producto lo sustituye, pinta lo suyo y no el enlace', () => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es: ES },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        }),
      ],
      providers: [
        provideIconSprite('public'),
        provideRouter([]),
        {
          provide: SUSTITUTOS_DE_SECCION,
          useValue: (tipo: string) => (tipo === 'rsvp' ? OtroFormulario : null),
        },
      ],
    });
    const fixture = TestBed.createComponent(NpRsvpLlamada);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    expect(raiz.querySelector('a')).toBeNull();
    expect(raiz.textContent).toContain('El formulario de otro producto');
  });
});
