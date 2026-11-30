import { describe, expect, it } from 'vitest';

import {
  huecosDe,
  imagenesUsadas,
  leerWebVeta,
  leerWebVetaPublica,
  proyectarWebVeta,
  webVetaVacia,
  type ImagenParaProyectar,
} from './web-veta';

const lista = (id: string): ImagenParaProyectar => ({
  variantes: {
    480: `https://x/${id}/480`,
    960: `https://x/${id}/960`,
    1600: `https://x/${id}/1600`,
    2400: `https://x/${id}/2400`,
  },
  ancho: 3000,
  alto: 2000,
});
const imagenes = new Map([
  ['p', lista('p')],
  ['a', lista('a')],
  ['b', lista('b')],
  ['f', lista('f')],
  ['proc', { variantes: {}, ancho: null, alto: null }],
]);
const sanear = (html: string) => html.replace(/<script.*?<\/script>/g, '');

describe('lo propio de Veta en la web', () => {
  it('los huecos de cada composición', () => {
    expect(huecosDe('imagen', 3)).toEqual(['unica']);
    expect(huecosDe('plantilla', 1)).toEqual(['a', 'b']);
    expect(huecosDe('plantilla', 2)).toEqual(['a', 'b', 'fondo']);
    expect(huecosDe('plantilla', 3)).toEqual(['a', 'b', 'c']);
    expect(huecosDe('plantilla', 4)).toEqual(['a', 'b', 'c', 'fondo']);
  });

  it('lee lo guardado con valores por defecto y sin aceptar basura', () => {
    expect(leerWebVeta(undefined)).toEqual(webVetaVacia());
    const w = leerWebVeta({
      portadaId: 'p',
      programa: { modo: 'timeline', imagenId: '../x' },
      comoLlegar: {
        modo: 'plantilla',
        plantilla: 9,
        imagenes: { a: 'a', z: 'z', b: 7 },
        texto: '<p>Hola</p>',
        autobus: { mostrar: true, etiqueta: '  ' },
      },
    });
    expect(w.programa).toEqual({ modo: 'timeline', imagenId: null });
    expect(w.comoLlegar.plantilla).toBe(1);
    expect(w.comoLlegar.imagenes).toEqual({ a: 'a' });
    expect(w.comoLlegar.autobus).toEqual({ mostrar: true, etiqueta: 'Autobuses' });
  });

  it('solo cuentan las imágenes que se ven', () => {
    const w = leerWebVeta({
      portadaId: 'p',
      programa: { modo: 'timeline', imagenId: 'oculta' },
      comoLlegar: {
        modo: 'plantilla',
        plantilla: 1,
        imagenes: { a: 'a', b: 'b', c: 'c', unica: 'u' },
      },
    });
    expect(imagenesUsadas(w)).toEqual(['a', 'b', 'p']);
  });

  it('proyecta srcset, sanea el texto y no publica a medias', () => {
    const w = leerWebVeta({
      programa: { modo: 'imagen', imagenId: 'p' },
      comoLlegar: {
        modo: 'plantilla',
        plantilla: 2,
        imagenes: { a: 'a', b: 'b' },
        texto: '<p>Aquí</p><script>x</script>',
      },
    });
    const pub = proyectarWebVeta(w, imagenes, sanear);
    expect(pub.programa).toEqual({
      modo: 'imagen',
      imagen: {
        src: 'https://x/p/960',
        srcset:
          'https://x/p/480 480w, https://x/p/960 960w, https://x/p/1600 1600w, https://x/p/2400 2400w',
        ancho: 3000,
        alto: 2000,
      },
    });
    // Sin fondo vale: es opcional.
    expect(pub.comoLlegar?.imagenes.fondo).toBeUndefined();
    expect(pub.comoLlegar?.texto).toBe('<p>Aquí</p>');

    // Falta una imagen obligatoria, o aún se está procesando: no se publica.
    const coja = leerWebVeta({
      programa: { modo: 'imagen', imagenId: 'proc' },
      comoLlegar: { modo: 'plantilla', plantilla: 3, imagenes: { a: 'a', b: 'b' } },
    });
    expect(proyectarWebVeta(coja, imagenes, sanear)).toEqual({
      programa: { modo: 'pendiente' },
      comoLlegar: null,
      fuentes: { titulos: null, texto: null },
      textos: { portada: null, hacienda: null, iglesia: null },
    });
  });

  it('la web lee la proyección y tira lo que no sea https', () => {
    const w = leerWebVeta({
      programa: { modo: 'imagen', imagenId: 'p' },
      comoLlegar: { modo: 'imagen', imagenes: { unica: 'a' } },
    });
    const ida = JSON.parse(JSON.stringify(proyectarWebVeta(w, imagenes, sanear))) as unknown;
    expect(leerWebVetaPublica(ida)).toEqual(proyectarWebVeta(w, imagenes, sanear));
    expect(
      leerWebVetaPublica({
        programa: { modo: 'imagen', imagen: { src: 'javascript:alert(1)' } },
        comoLlegar: {
          modo: 'imagen',
          imagenes: {
            unica: { src: 'https://x/1', srcset: 'https://x/1 480w, javascript:y 960w' },
          },
        },
      }),
    ).toMatchObject({
      programa: null,
      comoLlegar: { imagenes: { unica: { srcset: 'https://x/1 480w' } } },
    });
  });
});
