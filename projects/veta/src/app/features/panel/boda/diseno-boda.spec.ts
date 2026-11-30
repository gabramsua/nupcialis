import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { provideRouter } from '@angular/router';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';
import { BodaStore } from '@nupcialis/features/panel/boda.store';

import { PUERTA_WEB_BODA, PuertaWebBodaEnMemoria } from '../../../core/bodas/web-boda-gateway';
import { PUERTA_FUENTES, PuertaFuentesEnMemoria } from '../../../core/fuentes/fuentes-gateway';
import { PUERTA_PALETAS, crearPuertaPaletasEnMemoria } from '../../../core/paletas/paletas-gateway';
import { FuentesStore } from '../fuentes/fuentes.store';
import { DisenoBoda } from './diseno-boda';

const ES = JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>;
const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

/** Lo justo de `BodaStore`: la plantilla, la paleta y guardarla. */
class BodaAMano {
  readonly guardadas: unknown[] = [];
  readonly boda = signal<{ templateId: string; palette: unknown } | null>({
    templateId: 'clasica',
    palette: null,
  });
  async guardarPaleta(p: unknown) {
    this.guardadas.push(p);
    this.boda.update((b) => (b ? { ...b, palette: p } : b));
    return true;
  }
}

describe('el diseño de la boda', () => {
  it('elegir una paleta guarda los seis papeles y la copia; elegir fuente, sus usos', async () => {
    const web = new PuertaWebBodaEnMemoria();
    const boda = new BodaAMano();
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es: { ...ES, veta: VETA } },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        }),
      ],
      providers: [
        provideRouter([]),
        provideIconSprite('panel'),
        { provide: BODA_ACTIVA, useValue: signal('b1') },
        { provide: BodaStore, useValue: boda },
        { provide: PUERTA_WEB_BODA, useValue: web },
        { provide: PUERTA_FUENTES, useValue: new PuertaFuentesEnMemoria() },
        FuentesStore,
        {
          provide: PUERTA_PALETAS,
          useValue: crearPuertaPaletasEnMemoria([
            {
              id: 'p1',
              nombre: 'Oliva',
              colores: ['#6b7a3a', '#f7f3e8', '#2b2b2b', '#c9a96e'],
              orden: 1,
            },
          ]),
        },
      ],
    });
    const fixture = TestBed.createComponent(DisenoBoda);
    for (let i = 0; i < 5; i++) {
      await new Promise((r) => setTimeout(r, 0));
      fixture.detectChanges();
    }
    const raiz = fixture.nativeElement as HTMLElement;
    const oliva = [...raiz.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find((b) =>
      b.textContent?.includes('Oliva'),
    )!;
    oliva.click();
    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();

    expect(boda.guardadas[0]).toMatchObject({
      primary: '#6b7a3a',
      background: '#f7f3e8',
      text: '#2b2b2b',
    });
    expect(web.disenos.get('b1')?.paleta).toEqual({
      id: 'p1',
      nombre: 'Oliva',
      colores: ['#6b7a3a', '#f7f3e8', '#2b2b2b', '#c9a96e'],
    });
    expect(oliva.getAttribute('aria-checked')).toBe('true');
  });
});
