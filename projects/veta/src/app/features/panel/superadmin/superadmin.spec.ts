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
        useValue: crearPuertaSuperadminEnMemoria({
          actividad: ACTIVIDAD,
          // Carmen tiene acceso, pero no ha entrado desde que se apuntan los accesos.
          accesos: [
            {
              id: 'x',
              cuando: new Date(),
              uid: 'g',
              email: 'gabriel@veta.es',
              rol: 'superadmin',
              dispositivo: 'ordenador',
            },
          ],
          estadisticas: {
            respuestas: {},
            usuarios: [
              { email: 'carmen@veta.es', rol: 'estudio', ultimoAcceso: null, creado: null },
              {
                email: 'gabriel@veta.es',
                rol: 'superadmin',
                ultimoAcceso: new Date(),
                creado: null,
              },
            ],
          },
        }),
      },
    ],
  });
  const f = TestBed.createComponent(PantallaSuperadmin);
  const asentar = async () => {
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => setTimeout(r, 0));
      f.detectChanges();
      await f.whenStable();
    }
  };
  await asentar();
  const raiz = f.nativeElement as HTMLElement;
  const pestana = async (nombre: string) => {
    [...raiz.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      .find((b) => b.textContent?.includes(nombre))
      ?.click();
    await asentar();
  };
  return { raiz, pestana };
}

describe('PantallaSuperadmin', () => {
  it('abre en Accesos, y el desplegable trae a todos, también a quien no ha entrado aún', async () => {
    const { raiz } = await montar();
    expect(raiz.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain(
      'Accesos',
    );
    const opciones = [...raiz.querySelectorAll('select option')].map((o) => o.textContent?.trim());
    expect(opciones).toEqual(['Todas las personas', 'carmen@veta.es', 'gabriel@veta.es']);
    // Por defecto, Carmen: la del estudio.
    expect(raiz.querySelector<HTMLSelectElement>('select')?.value).toBe('carmen@veta.es');
  });

  it('la actividad, en palabras y con el nombre de la plantilla', async () => {
    const { raiz, pestana } = await montar();
    await pestana('Actividad');
    const texto = raiz.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(texto).toContain('carmen cambió la plantilla de Clásica a Acuarela');
    expect(texto).toContain('añadió la imagen «Portada olivos»');
    expect(texto).toContain('2 de 2 operaciones');
  });
});
