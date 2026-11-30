import { describe, expect, it } from 'vitest';

import {
  PRECARGADAS,
  adivinarPesoYEstilo,
  cssDeFuenteSubida,
  fuentePublica,
  idsDeRutaOriginalFuente,
  leerFuentePublica,
  nombreDeFuente,
  pilaSubida,
  rutaOriginalFuente,
  urlMuestraGoogle,
  validarFuente,
} from './fuentes';

describe('las fuentes', () => {
  it('las precargadas son las de las plantillas, sin repetir y con su pila', () => {
    const lora = PRECARGADAS.find((f) => f.nombre === 'Lora');
    expect(lora).toMatchObject({ id: 'g-lora', origen: 'precargada' });
    expect(lora?.pila.startsWith("'Lora'")).toBe(true);
    expect(new Set(PRECARGADAS.map((f) => f.id)).size).toBe(PRECARGADAS.length);
    expect(PRECARGADAS.length).toBeGreaterThanOrEqual(8);
  });

  it('la muestra pide a Google solo las letras del nombre', () => {
    expect(urlMuestraGoogle({ google: 'Great+Vibes', nombre: 'Great Vibes' })).toBe(
      'https://fonts.googleapis.com/css2?family=Great+Vibes&text=Great%20Vibes&display=swap',
    );
  });

  it('acepta cualquier formato de fuente hasta 10 MB', () => {
    for (const f of ['a.ttf', 'a.OTF', 'a.woff', 'a.woff2'])
      expect(validarFuente(f, 10)).toBeNull();
    expect(validarFuente('a.zip', 10)).toBe('tipo');
    expect(validarFuente('a.ttf', 11 * 1024 * 1024)).toBe('grande');
  });

  it('adivina el peso, el estilo y el nombre por el fichero', () => {
    expect(adivinarPesoYEstilo('Lora-SemiBoldItalic.ttf')).toEqual({ peso: 600, estilo: 'italic' });
    expect(adivinarPesoYEstilo('Lora-Bold.otf')).toEqual({ peso: 700, estilo: 'normal' });
    expect(adivinarPesoYEstilo('Lora-ExtraBold.otf').peso).toBe(800);
    expect(adivinarPesoYEstilo('MiLetra.ttf')).toEqual({ peso: 400, estilo: 'normal' });
    expect(nombreDeFuente('Mi_Letra-BoldItalic.ttf')).toBe('Mi Letra');
  });

  it('la ruta del original lleva los dos ids', () => {
    const ruta = rutaOriginalFuente('f1', 'a2', 'otf');
    expect(ruta).toBe('fuentes/originales/f1__a2.otf');
    expect(idsDeRutaOriginalFuente(ruta)).toEqual({ fuenteId: 'f1', archivoId: 'a2' });
    expect(idsDeRutaOriginalFuente('fuentes/web/f1/a2.woff2')).toBeNull();
  });

  it('@font-face solo con URLs https limpias', () => {
    const css = cssDeFuenteSubida('veta-f1', [
      { peso: 400, estilo: 'normal', url: 'https://x/a.woff2' },
      { peso: 700, estilo: 'normal', url: "https://x/b.woff2');}body{" },
      { peso: 400, estilo: 'italic', url: null },
    ]);
    expect(css).toBe(
      "@font-face{font-family:'veta-f1';src:url('https://x/a.woff2') format('woff2');font-weight:400;font-style:normal;font-display:swap}",
    );
  });

  it('proyecta y lee: una subida sin ficheros listos no se publica', () => {
    const subida = {
      id: 'f1',
      nombre: 'Mía',
      origen: 'subida' as const,
      pila: pilaSubida('f1'),
      google: null,
      ficheros: [
        {
          archivoId: 'a',
          peso: 400,
          estilo: 'normal' as const,
          url: 'https://x/a.woff2',
          fallido: false,
        },
      ],
    };
    const p = fuentePublica(subida);
    expect(leerFuentePublica(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(fuentePublica({ ...subida, ficheros: [] })).toBeNull();
    const g = fuentePublica(PRECARGADAS[0]!);
    expect(leerFuentePublica(g)).toEqual(g);
    expect(
      leerFuentePublica({ tipo: 'subida', familia: 'otra', pila: 'x', ficheros: [] }),
    ).toBeNull();
    expect(leerFuentePublica({ tipo: 'google', pila: "'X'</style>", spec: 'X' })).toBeNull();
  });
});
