import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';
import { sanearUbicaciones } from '@nupcialis/features/public-site/mapa/ubicaciones';

import type { TextoPublico, TextosPublicos } from '../../../dominio/textos-boda';
import type { ComoLlegarPublico } from '../../../dominio/web-veta';
import { ComoLlegarVeta } from './como-llegar-veta';
import { DatosWeb } from './datos-web';

/**
 * Los botones «Cómo llegar» de Veta: debajo del texto de la iglesia y del de
 * la hacienda; debajo de su imagen solo si ese sitio no tiene texto. Y en
 * todos, solo «Cómo llegar» junto al icono.
 */

const ES = { veta: JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) };

const IMAGEN = { src: 'https://x/a.webp', srcset: '', ancho: 800, alto: 600 };

function texto(html: string): TextoPublico {
  return { html, fuente: null, tamano: 'normal' };
}

function montar(textos: Partial<TextosPublicos>, comoLlegar: ComoLlegarPublico) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: ES },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [
      provideIconSprite('public'),
      {
        provide: DatosWeb,
        useValue: {
          cargado: signal(true),
          programa: signal(null),
          comoLlegar: signal(comoLlegar),
          fuentes: signal({ titulos: null, texto: null }),
          textos: signal({
            portada: null,
            comoLlegar: null,
            iglesia: null,
            hacienda: null,
            ...textos,
          }),
          ubicaciones: signal(
            sanearUbicaciones([
              {
                id: 'c',
                type: 'ceremonia',
                name: 'San Andrés',
                coords: { lat: 37.4, lng: -6 },
                order: 1,
              },
              {
                id: 'b',
                type: 'banquete',
                name: 'Los Olivos',
                coords: { lat: 37.3, lng: -5.9 },
                order: 2,
              },
            ]),
          ),
          seccionBuses: signal(null),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(ComoLlegarVeta);
  fixture.detectChanges();
  const raiz = fixture.nativeElement as HTMLElement;
  return {
    raiz,
    bajoImagenes: () => [...raiz.querySelectorAll('figure a, .cl__botones a')],
    bajoTextos: () => [...raiz.querySelectorAll('a.cl__boton--texto')],
  };
}

const COMPOSICION: ComoLlegarPublico = {
  modo: 'plantilla',
  plantilla: 1,
  imagenes: { a: IMAGEN, b: IMAGEN },
  autobus: { mostrar: false, etiqueta: '' },
};

describe('«Cómo llegar» de Veta', () => {
  it('el botón va debajo del texto de su sitio, y bajo la imagen solo si no tiene texto', () => {
    const p = montar({ iglesia: texto('<p>Iglesia de San Andrés</p>') }, COMPOSICION);
    const [iglesia] = p.bajoTextos();
    expect(p.bajoTextos()).toHaveLength(1);
    expect(iglesia?.getAttribute('aria-label')).toContain('San Andrés');
    // La hacienda no tiene texto: su botón sigue bajo la segunda imagen.
    expect(p.bajoImagenes()).toHaveLength(1);
    expect(p.bajoImagenes()[0]?.getAttribute('aria-label')).toContain('Los Olivos');
  });

  it('los botones dicen solo «Cómo llegar» junto al icono', () => {
    const p = montar(
      { iglesia: texto('<p>San Andrés</p>'), hacienda: texto('<p>Los Olivos</p>') },
      { ...COMPOSICION, modo: 'imagen', imagenes: { unica: IMAGEN } },
    );
    expect(p.bajoImagenes()).toHaveLength(0);
    expect(p.bajoTextos().map((a) => a.textContent?.trim())).toEqual([
      'Cómo llegar',
      'Cómo llegar',
    ]);
    expect(p.bajoTextos()[1]?.getAttribute('href')).toContain('destination=37.3,-5.9');
  });
});
