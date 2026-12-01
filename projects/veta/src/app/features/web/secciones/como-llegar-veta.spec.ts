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
 * La ceremonia y la celebración de Veta, cada una en su ficha (como las del
 * mapa de Nupcialis): el texto de Carmen o, si no hay, el nombre y la dirección
 * del mapa; y su «Cómo llegar», que dice solo eso junto al icono.
 */

const ES = {
  ...(JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>),
  veta: JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')),
};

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
    bajoImagenes: () => [...raiz.querySelectorAll('figure a')],
    fichas: () => [...raiz.querySelectorAll('.cl__sitio')],
  };
}

const COMPOSICION: ComoLlegarPublico = {
  modo: 'plantilla',
  plantilla: 1,
  imagenes: { a: IMAGEN, b: IMAGEN },
  autobus: { mostrar: false, etiqueta: '' },
};

describe('«Cómo llegar» de Veta', () => {
  it('una ficha por sitio: con el texto de Carmen, o con el nombre del mapa si no hay', () => {
    const p = montar({ iglesia: texto('<p>Iglesia de San Andrés</p>') }, COMPOSICION);
    const [ceremonia, celebracion] = p.fichas();
    expect(p.fichas()).toHaveLength(2);
    expect(ceremonia?.textContent).toContain('Ceremonia');
    expect(ceremonia?.querySelector('.cl__lugar')?.textContent).toContain('Iglesia de San Andrés');
    expect(ceremonia?.querySelector('a')?.getAttribute('aria-label')).toContain('San Andrés');
    expect(celebracion?.querySelector('.cl__nombre')?.textContent).toContain('Los Olivos');
    // Debajo de las imágenes ya no hay botones: todos van en su ficha.
    expect(p.bajoImagenes()).toHaveLength(0);
  });

  it('los botones dicen solo «Cómo llegar» y llevan a la ruta', () => {
    const p = montar(
      { iglesia: texto('<p>San Andrés</p>'), hacienda: texto('<p>Los Olivos</p>') },
      { ...COMPOSICION, modo: 'imagen', imagenes: { unica: IMAGEN } },
    );
    const botones = p.fichas().map((f) => f.querySelector('a.cl__boton'));
    expect(botones.map((a) => a?.textContent?.trim())).toEqual(['Cómo llegar', 'Cómo llegar']);
    expect(botones[1]?.getAttribute('href')).toContain('destination=37.3,-5.9');
  });
});
