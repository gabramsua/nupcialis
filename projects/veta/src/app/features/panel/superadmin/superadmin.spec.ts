import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { PUERTA_BODAS, crearPuertaBodasEnMemoria } from '../../../core/bodas/bodas-gateway';
import { PUERTA_GALERIA, PuertaGaleriaEnMemoria } from '../../../core/galeria/galeria-gateway';
import {
  PUERTA_SUPERADMIN,
  crearPuertaSuperadminEnMemoria,
} from '../../../core/superadmin/superadmin-gateway';
import type { EntradaDeActividad } from '../../../dominio/actividad';
import { BodasStore } from '../bodas/bodas.store';
import { PantallaSuperadmin } from './superadmin';

/** El panel del superadmin cuenta en palabras lo que ha pasado. */

const ES = JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>;
const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

const CARMEN = { uid: 'carmen', email: 'carmen@veta.es' };
const ACTIVIDAD: EntradaDeActividad[] = [
  {
    id: '2',
    cuando: new Date(Date.UTC(2026, 11, 10, 10, 30)),
    ...CARMEN,
    tipo: 'plantilla',
    detalle: { antes: 'clasica', despues: 'acuarela' },
    boda: { id: 'b1', nombre: 'Juan y María' },
    objeto: null,
  },
  {
    id: '1',
    cuando: new Date(Date.UTC(2026, 11, 10, 10, 0)),
    ...CARMEN,
    tipo: 'catalogo',
    detalle: {},
    boda: null,
    objeto: { coleccion: 'galeria', id: 'i1', nombre: 'Portada olivos', accion: 'creado' },
  },
];

async function montar() {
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
      { provide: PUERTA_BODAS, useFactory: () => crearPuertaBodasEnMemoria([]) },
      BodasStore,
      {
        provide: PUERTA_GALERIA,
        useValue: new PuertaGaleriaEnMemoria({ carpetas: [], imagenes: [] }),
      },
      {
        provide: PUERTA_SUPERADMIN,
        useValue: crearPuertaSuperadminEnMemoria({ actividad: ACTIVIDAD }),
      },
    ],
  });
  const f = TestBed.createComponent(PantallaSuperadmin);
  for (let i = 0; i < 4; i++) {
    await new Promise((r) => setTimeout(r, 0));
    f.detectChanges();
  }
  return f.nativeElement as HTMLElement;
}

describe('PantallaSuperadmin', () => {
  it('la actividad, en palabras y con el nombre de la plantilla', async () => {
    const raiz = await montar();
    const texto = raiz.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(texto).toContain('carmen cambió la plantilla de Clásica a Acuarela');
    expect(texto).toContain('añadió la imagen «Portada olivos»');
    expect(texto).toContain('2 de 2 operaciones');
  });
});
