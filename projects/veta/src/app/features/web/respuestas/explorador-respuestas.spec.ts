import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';
import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import type { RespuestaAbierta } from '../../../dominio/respuestas';
import { ExploradorRespuestas } from './explorador-respuestas';

/**
 * Lo que pidió Gabriel al ver la primera versión: «de qué me sirve ver que
 * vienen 42 si no sé sus nombres». Cada cifra lleva a los nombres.
 */

const ES = { veta: JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) };

function p(
  id: string,
  type: Pregunta['type'],
  label: string,
  order: number,
  mapsTo?: string,
): Pregunta {
  return {
    id,
    label,
    helpText: '',
    type,
    options: [],
    required: false,
    visibleIf: null,
    order,
    mapsTo,
  };
}

const PREGUNTAS = [
  p('n', 'text', 'Nombre y apellidos', 1),
  p('a', 'boolean', '¿Vendrás a la boda?', 2, 'rsvpStatus'),
  p('b', 'boolean', '¿Necesitas autobús?', 3, 'needsTransport'),
];

const ABIERTAS: RespuestaAbierta[] = [
  { id: '1', recibida: null, respuestas: { n: 'Lucía Gómez', a: true, b: true } },
  { id: '2', recibida: null, respuestas: { n: 'José Pérez', a: true, b: false } },
  { id: '3', recibida: null, respuestas: { n: 'Marta Ruiz', a: false } },
];

function montar() {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: ES },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [provideIconSprite('panel')],
  });
  const f = TestBed.createComponent(ExploradorRespuestas);
  f.componentRef.setInput('preguntas', PREGUNTAS);
  f.componentRef.setInput('abiertas', ABIERTAS);
  f.detectChanges();
  return f;
}

const nombres = (raiz: HTMLElement) =>
  [...raiz.querySelectorAll('.ex__nombre')].map((e) => e.textContent?.trim());

describe('ExploradorRespuestas', () => {
  it('enseña los nombres, por orden alfabético', () => {
    const f = montar();
    expect(nombres(f.nativeElement)).toEqual(['José Pérez', 'Lucía Gómez', 'Marta Ruiz']);
  });

  it('pulsar «Vienen» deja solo a quienes vienen', () => {
    const f = montar();
    const raiz = f.nativeElement as HTMLElement;
    const vienen = [...raiz.querySelectorAll<HTMLButtonElement>('.ex__cifra')].find((b) =>
      b.textContent?.includes('Vienen'),
    );
    vienen?.click();
    f.detectChanges();
    expect(nombres(raiz)).toEqual(['José Pérez', 'Lucía Gómez']);
    expect(vienen?.getAttribute('aria-pressed')).toBe('true');
  });

  it('el buscador encuentra sin tildes', () => {
    const f = montar();
    const raiz = f.nativeElement as HTMLElement;
    const caja = raiz.querySelector<HTMLInputElement>('input[type=search]');
    if (!caja) throw new Error('sin buscador');
    caja.value = 'lucia';
    caja.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(nombres(raiz)).toEqual(['Lucía Gómez']);
  });

  it('un botón cada vez: elegir otro quita el anterior', () => {
    const f = montar();
    const raiz = f.nativeElement as HTMLElement;
    const boton = (texto: string) =>
      [...raiz.querySelectorAll<HTMLButtonElement>('.ex__cifra')].find((b) =>
        b.textContent?.includes(texto),
      )!;
    boton('No vienen').click();
    f.detectChanges();
    boton('Necesitan autobús').click();
    f.detectChanges();
    expect(nombres(raiz)).toEqual(['Lucía Gómez']);
    expect(boton('No vienen').getAttribute('aria-pressed')).toBe('false');
  });

  it('tocar un nombre abre todas sus respuestas', () => {
    const f = montar();
    const raiz = f.nativeElement as HTMLElement;
    const lucia = [...raiz.querySelectorAll<HTMLButtonElement>('.ex__persona')].find((b) =>
      b.textContent?.includes('Lucía'),
    )!;
    lucia.click();
    f.detectChanges();
    const popup = raiz.querySelector('np-modal');
    expect(popup?.textContent).toContain('¿Necesitas autobús?');
    expect(popup?.textContent).toContain('Viene');
  });
});
