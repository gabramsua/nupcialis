import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { BODA_DE_MUESTRA } from '@nupcialis/features/dev/muestras';
import type { DatosPortada } from '@nupcialis/features/public-site/plantillas/portada';

import type { Disposicion, InvitacionPublica } from '../../../dominio/web-veta';
import { DatosWeb } from '../secciones/datos-web';
import { PortadaInvitacion } from './portada-invitacion';

/**
 * La portada tipo invitación: cada disposición pone las mismas piezas en su
 * orden. Lo que se mira es el orden en la página, que es lo que Carmen elige.
 */

const ES = {
  ...(JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>),
  veta: JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')),
};

const MINI = { src: 'https://x/mini.webp', srcset: '', ancho: 600, alto: 400 };

const DATOS: DatosPortada = {
  ...BODA_DE_MUESTRA,
  nombres: { partnerA: 'Nuria', partnerB: 'Juan' },
  weddingDate: new Date(Date.UTC(2027, 1, 16)),
};

function montar(invitacion: InvitacionPublica) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: ES },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [
      {
        provide: DatosWeb,
        useValue: {
          invitacion: signal(invitacion),
          textos: signal({
            portada: { html: '<p>¡Os esperamos!</p>', fuente: null, tamano: 'normal' },
          }),
        },
      },
    ],
  });
  const f = TestBed.createComponent(PortadaInvitacion);
  f.componentRef.setInput('datos', DATOS);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

/** Las piezas, de arriba abajo. */
function orden(raiz: HTMLElement): string[] {
  return [...raiz.querySelectorAll('.vi__hoja > *')].map((e) => {
    if (e.matches('.vi__mini')) return 'mini';
    if (e.matches('.vi__nombres')) return 'nombres';
    if (e.matches('.vi__fecha')) return 'fecha';
    if (e.matches('.vi__fecha-grande')) return 'fecha-grande';
    if (e.matches('veta-portada-texto')) return 'texto';
    if (e.matches('.vi__cuenta')) return 'cuenta';
    return e.tagName;
  });
}

function con(disposicion: Disposicion, extra: Partial<InvitacionPublica> = {}) {
  return montar({ disposicion, tamano: 'mediana', cuentaAtras: false, mini: MINI, ...extra });
}

describe('la portada tipo invitación', () => {
  it('la 1: acuarela arriba, nombres, fecha y texto', () => {
    const raiz = con(1);
    expect(orden(raiz)).toEqual(['mini', 'nombres', 'fecha', 'texto']);
    expect(raiz.querySelector('.vi__nombres')?.textContent).toContain('Nuria');
    expect(raiz.querySelector('.vi__fecha')?.textContent).toContain('16 de febrero de 2027');
    expect(raiz.textContent).toContain('¡Os esperamos!');
  });

  it('la 2: nombres y fecha arriba, acuarela debajo', () => {
    expect(orden(con(2))).toEqual(['nombres', 'fecha', 'mini', 'texto']);
  });

  it('la 3: la fecha primero, en números', () => {
    const raiz = con(3);
    expect(orden(raiz)).toEqual(['fecha-grande', 'nombres', 'mini', 'texto']);
    expect(raiz.querySelector('.vi__fecha-grande')?.textContent).toContain('16 · 02 · 2027');
  });

  it('la 4 va en tarjeta; sin acuarela, solo letra', () => {
    const raiz = con(4, { mini: null });
    expect(raiz.querySelector('.vi--4')).not.toBeNull();
    expect(orden(raiz)).toEqual(['nombres', 'fecha', 'texto']);
  });

  it('el tamaño de la acuarela y la cuenta atrás, si se piden', () => {
    const raiz = con(1, { tamano: 'grande', cuentaAtras: true });
    expect(raiz.querySelector('.vi--grande')).not.toBeNull();
    expect(orden(raiz)).toContain('cuenta');
  });
});
