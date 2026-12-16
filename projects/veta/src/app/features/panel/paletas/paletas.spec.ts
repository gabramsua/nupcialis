import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import {
  PUERTA_PALETAS,
  crearPuertaPaletasEnMemoria,
  type PuertaPaletas,
} from '../../../core/paletas/paletas-gateway';
import type { PaletaDelEstudio } from '../../../dominio/paletas';
import { PantallaPaletas } from './paletas';

/**
 * La pantalla de paletas, que tiene que ser «extraordinariamente sencilla».
 *
 * Lo que se vigila es el camino de Carmen: pegar colores y verlos al instante,
 * añadir sin más pasos, encontrarlas por tonalidad, editar en el mismo
 * formulario y borrar con un segundo toque.
 */

const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

function esperar(): Promise<void> {
  return new Promise((listo) => setTimeout(listo, 0));
}

async function montar(
  paletas: readonly PaletaDelEstudio[] = [],
  puerta: PuertaPaletas = crearPuertaPaletasEnMemoria(paletas),
) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { veta: VETA } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [provideIconSprite('panel'), { provide: PUERTA_PALETAS, useValue: puerta }],
  });

  const fixture = TestBed.createComponent(PantallaPaletas);
  fixture.detectChanges();
  await esperar();
  fixture.detectChanges();
  const raiz = fixture.nativeElement as HTMLElement;

  const refrescar = async () => {
    await esperar();
    fixture.detectChanges();
    await esperar();
    fixture.detectChanges();
  };

  return {
    raiz,
    texto: () => raiz.textContent?.replace(/\s+/g, ' ') ?? '',
    nombres: () =>
      [...raiz.querySelectorAll('.veta-paletas__nombre')].map((n) => n.textContent?.trim()),
    muestras: () =>
      [...raiz.querySelectorAll('.veta-paletas__muestra code')].map((c) => c.textContent),
    async escribir(selector: 'input' | 'textarea', valor: string) {
      const campo = raiz.querySelector<HTMLInputElement>(`form ${selector}`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
      await refrescar();
    },
    async pulsar(texto: string, dentro: ParentNode = raiz) {
      const boton = [...dentro.querySelectorAll('button')].find((b) =>
        b.textContent?.includes(texto),
      )!;
      boton.click();
      await refrescar();
    },
    async enviar() {
      raiz.querySelector('form')!.dispatchEvent(new Event('submit'));
      await refrescar();
    },
  };
}

const p = (id: string, nombre: string, colores: string[], orden: number): PaletaDelEstudio => ({
  id,
  nombre,
  colores,
  orden,
});

describe('la pantalla de paletas', () => {
  it('pegar colores los enseña al instante, y señala lo que no es un color', async () => {
    const pantalla = await montar();
    await pantalla.escribir('textarea', '#A3B18A, 588157 azulito 3a5a40');

    expect(pantalla.muestras()).toEqual(['#a3b18a', '#588157', '#3a5a40']);
    expect(pantalla.texto()).toContain('azulito');
  });

  it('añadir en un paso y queda en la lista', async () => {
    const pantalla = await montar();
    await pantalla.escribir('input', 'Olivo');
    await pantalla.escribir('textarea', '#588157 #dad7cd #344e41');
    await pantalla.enviar();

    expect(pantalla.nombres()).toEqual(['Olivo']);
    // El formulario queda limpio para la siguiente.
    expect(pantalla.muestras()).toEqual([]);
  });

  it('sin nombre o con menos de tres colores no se añade', async () => {
    const pantalla = await montar();
    await pantalla.escribir('textarea', '#588157 #dad7cd #344e41');
    await pantalla.enviar();
    await pantalla.escribir('input', 'Olivo');
    await pantalla.escribir('textarea', '#588157 #dad7cd');
    await pantalla.enviar();

    expect(pantalla.nombres()).toEqual([]);
    // Y dice por qué, en vez de apagar el botón sin más.
    expect(pantalla.texto()).toContain('Hacen falta al menos 3 colores.');
  });

  it('si guardar falla lo dice, y deja el formulario como estaba', async () => {
    const memoria = crearPuertaPaletasEnMemoria([]);
    const pantalla = await montar([], {
      ...memoria,
      guardar: async () => ({ ok: false, fallo: 'sin-permiso' }),
    });
    await pantalla.escribir('input', 'Olivo');
    await pantalla.escribir('textarea', '#588157 #dad7cd #344e41');
    await pantalla.enviar();

    expect(pantalla.texto()).toContain('No se ha podido guardar');
    expect(pantalla.texto()).toContain('no tiene permiso');
    expect(pantalla.muestras()).toEqual(['#588157', '#dad7cd', '#344e41']);
  });

  it('al guardar confirma cuál, porque por tonalidad puede quedar en medio de la lista', async () => {
    const pantalla = await montar();
    await pantalla.escribir('input', 'Olivo');
    await pantalla.escribir('textarea', '#588157 #dad7cd #344e41');
    await pantalla.enviar();

    expect(pantalla.texto()).toContain('Paleta «Olivo» guardada.');
  });

  it('por defecto se ven por tonalidad; a mano, por su orden', async () => {
    const pantalla = await montar([
      p('azul', 'Azulejo', ['#2f5d8a', '#f4f7f9', '#1c2b3a'], 1),
      p('gris', 'Cal', ['#a39e93', '#faf9f6', '#2e2c28'], 2),
      p('verde', 'Olivo', ['#588157', '#dad7cd', '#344e41'], 3),
    ]);

    expect(pantalla.nombres()).toEqual(['Olivo', 'Azulejo', 'Cal']);
    await pantalla.pulsar('A mano');
    expect(pantalla.nombres()).toEqual(['Azulejo', 'Cal', 'Olivo']);
  });

  it('avisa del poco contraste, sin impedir guardar', async () => {
    const pantalla = await montar();
    await pantalla.escribir('input', 'Niebla');
    await pantalla.escribir('textarea', '#e8e0d8 #f0ebe5 #d8cfc4');
    expect(pantalla.texto()).toContain('El texto puede leerse mal');

    await pantalla.enviar();
    expect(pantalla.nombres()).toEqual(['Niebla']);
    expect(pantalla.texto()).toContain('Poco contraste');
  });

  it('editar usa el mismo formulario y conserva el sitio', async () => {
    const pantalla = await montar([p('verde', 'Olivo', ['#588157', '#dad7cd', '#344e41'], 1)]);
    await pantalla.pulsar('Editar');
    expect(pantalla.muestras()).toEqual(['#588157', '#dad7cd', '#344e41']);

    await pantalla.escribir('input', 'Olivo viejo');
    await pantalla.enviar();
    expect(pantalla.nombres()).toEqual(['Olivo viejo']);
  });

  it('borrar pide un segundo toque', async () => {
    const pantalla = await montar([p('verde', 'Olivo', ['#588157', '#dad7cd', '#344e41'], 1)]);
    await pantalla.pulsar('Borrar');
    expect(pantalla.nombres()).toEqual(['Olivo']);

    await pantalla.pulsar('Sí, borrar');
    expect(pantalla.nombres()).toEqual([]);
  });
});
