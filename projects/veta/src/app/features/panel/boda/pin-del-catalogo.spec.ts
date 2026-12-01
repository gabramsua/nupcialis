import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';
import type { PinEnEdicion } from '@nupcialis/features/panel/mapa/extra-del-pin';

import {
  PUERTA_BODAS,
  crearPuertaBodasEnMemoria,
  type BodaGuardada,
  type Lugar,
} from '../../../core/bodas/bodas-gateway';
import { BodasStore } from '../bodas/bodas.store';
import { PinDelCatalogo } from './pin-del-catalogo';

/**
 * Debajo del pin, en el popup de la ubicación: guardar la chincheta de la
 * iglesia o la hacienda en el catálogo, o traerla de él.
 */

const ES = { veta: JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) };

const BODA: BodaGuardada = {
  id: 'b1',
  slug: 'b1',
  novio: 'Juan',
  novia: 'María',
  fecha: '2027-06-12',
  lanzamiento: null,
  haciendaId: 'h1',
  iglesiaId: 'i1',
  status: 'draft',
  infoCompleta: false,
  confirmacionVisible: true,
  respuestasActivadas: false,
};

async function montar(pin: PinEnEdicion, lugares: readonly Lugar[]) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: ES },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [
      provideIconSprite('panel'),
      { provide: BODA_ACTIVA, useValue: signal('b1') },
      { provide: PUERTA_BODAS, useValue: crearPuertaBodasEnMemoria([BODA], lugares) },
      BodasStore,
    ],
  });
  await TestBed.inject(BodasStore).cargar();
  const colocar = vi.fn();
  const fixture = TestBed.createComponent(PinDelCatalogo);
  fixture.componentRef.setInput('pin', pin);
  fixture.componentRef.setInput('colocar', colocar);
  fixture.detectChanges();
  const raiz = fixture.nativeElement as HTMLElement;
  return {
    raiz,
    colocar,
    botones: () => [...raiz.querySelectorAll('button')].map((b) => b.textContent?.trim()),
    async pulsar(texto: string) {
      [...raiz.querySelectorAll('button')].find((b) => b.textContent?.includes(texto))!.click();
      for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 0));
      TestBed.inject(ApplicationRef).tick();
    },
  };
}

const HACIENDA: Lugar = { id: 'h1', tipo: 'hacienda', nombre: 'Hacienda Los Olivos' };

describe('el pin en el catálogo', () => {
  it('con el pin puesto en la celebración, se guarda en su hacienda', async () => {
    const p = await montar({ tipo: 'banquete', lat: 37.3, lng: -5.9, direccion: 'Ctra. Utrera' }, [
      HACIENDA,
    ]);
    expect(p.botones()).toEqual([
      'Guardar esta ubicación en Hacienda Los Olivos para las próximas bodas',
    ]);
    await p.pulsar('Guardar esta ubicación');
    expect(TestBed.inject(BodasStore).lugar('h1')?.ubicacion).toEqual({
      lat: 37.3,
      lng: -5.9,
      direccion: 'Ctra. Utrera',
    });
    expect(p.botones()).toEqual([]);
    expect(p.raiz.textContent).toContain('Guardada en Hacienda Los Olivos');
  });

  it('sin pin y con uno guardado, lo trae al formulario', async () => {
    const p = await montar({ tipo: 'banquete', lat: null, lng: null, direccion: '' }, [
      { ...HACIENDA, ubicacion: { lat: 1, lng: 2, direccion: 'Allí' } },
    ]);
    await p.pulsar('Usar la ubicación guardada de Hacienda Los Olivos');
    expect(p.colocar).toHaveBeenCalledWith({ lat: 1, lng: 2, direccion: 'Allí' });
  });

  it('un parking no es ni la iglesia ni la hacienda: no sale nada', async () => {
    const p = await montar({ tipo: 'parking', lat: 1, lng: 2, direccion: '' }, [HACIENDA]);
    expect(p.raiz.textContent?.trim()).toBe('');
  });
});
