import { describe, expect, it } from 'vitest';

import {
  aclarar,
  hsl,
  leerColores,
  normalizarHex,
  ordenarPorTonalidad,
  repartirPapeles,
  textoLegible,
  validarPaleta,
} from './paletas';

/**
 * Las paletas de Carmen.
 *
 * Lo que se vigila es que pegar colores sea a prueba de cualquier herramienta
 * de diseño, que el orden por tonalidad agrupe lo que un ojo agrupa, y que el
 * paso a los seis papeles de la plantilla no deje nunca el texto ilegible por
 * un despiste del orden.
 */

describe('leerColores', () => {
  it('acepta lo que sale de cualquier herramienta, de una vez', () => {
    const lectura = leerColores('#A3B18A, 588157;3a5a40\n#DAD7CD  fff');
    expect(lectura.colores).toEqual(['#a3b18a', '#588157', '#3a5a40', '#dad7cd', '#ffffff']);
    expect(lectura.invalidos).toEqual([]);
  });

  it('señala lo que no es un color sin perder el resto', () => {
    const lectura = leerColores('#112233 azul #12345 #445566');
    expect(lectura.colores).toEqual(['#112233', '#445566']);
    expect(lectura.invalidos).toEqual(['azul', '#12345']);
  });

  it('un color repetido se queda una vez', () => {
    expect(leerColores('#abc #AABBCC aabbcc').colores).toEqual(['#aabbcc']);
  });

  it('el texto vacío no es un fallo', () => {
    expect(leerColores('  \n ')).toEqual({ colores: [], invalidos: [] });
  });
});

describe('normalizarHex', () => {
  it('normaliza a #rrggbb en minúsculas', () => {
    expect(normalizarHex('ABC')).toBe('#aabbcc');
    expect(normalizarHex('#0A0b0C')).toBe('#0a0b0c');
    expect(normalizarHex('#ggg')).toBeNull();
  });
});

describe('validarPaleta', () => {
  it('pide nombre y entre 3 y 6 colores', () => {
    expect(validarPaleta('', leerColores('#111 #222 #333'))).toEqual(['sin-nombre']);
    expect(validarPaleta('Olivo', leerColores('#111 #222'))).toEqual(['pocos-colores']);
    expect(validarPaleta('Olivo', leerColores('#111 #222 #333 #444 #555 #666 #777'))).toEqual([
      'demasiados-colores',
    ]);
    expect(validarPaleta('Olivo', leerColores('#111 #222 #333 nada'))).toEqual([
      'colores-invalidos',
    ]);
    expect(validarPaleta('Olivo', leerColores('#111 #222 #333'))).toEqual([]);
  });
});

describe('hsl', () => {
  it('da el tono de los primarios', () => {
    expect(hsl('#ff0000')?.h).toBe(0);
    expect(hsl('#00ff00')?.h).toBe(120);
    expect(hsl('#0000ff')?.h).toBe(240);
    expect(hsl('#808080')?.s).toBe(0);
  });
});

describe('ordenarPorTonalidad', () => {
  const p = (nombre: string, principal: string) => ({
    nombre,
    colores: [principal, '#ffffff', '#000000'],
  });

  it('va por el círculo de color y deja los neutros al final', () => {
    const ordenadas = ordenarPorTonalidad([
      p('Gris', '#9a9a9a'),
      p('Azul', '#2f5d8a'),
      p('Rojo', '#b03030'),
      p('Verde', '#4a7a3a'),
      p('Amarillo', '#d4b000'),
      p('Rosa casi rojo', '#c0406a'),
    ]).map((x) => x.nombre);

    expect(ordenadas).toEqual(['Rojo', 'Amarillo', 'Verde', 'Azul', 'Rosa casi rojo', 'Gris']);
  });

  it('los rosas de más de 345° van con los rojos', () => {
    const ordenadas = ordenarPorTonalidad([p('Naranja', '#e07020'), p('Frambuesa', '#d01040')]).map(
      (x) => x.nombre,
    );
    expect(ordenadas).toEqual(['Frambuesa', 'Naranja']);
  });

  it('dentro del mismo tono, de claro a oscuro', () => {
    const ordenadas = ordenarPorTonalidad([
      p('Verde oscuro', '#1f3d1a'),
      p('Verde claro', '#a8d49a'),
    ]).map((x) => x.nombre);
    expect(ordenadas).toEqual(['Verde claro', 'Verde oscuro']);
  });

  it('los neutros, de claro a oscuro', () => {
    const ordenadas = ordenarPorTonalidad([p('Carbón', '#2a2a2a'), p('Hueso', '#f2efe8')]).map(
      (x) => x.nombre,
    );
    expect(ordenadas).toEqual(['Hueso', 'Carbón']);
  });
});

describe('repartirPapeles', () => {
  it('principal el primero, fondo el más claro y texto el más oscuro', () => {
    const papeles = repartirPapeles(['#588157', '#dad7cd', '#344e41', '#a3b18a', '#3a5a40']);
    expect(papeles).toEqual({
      primary: '#588157',
      secondary: '#a3b18a',
      background: '#dad7cd',
      surface: aclarar('#dad7cd', 0.5),
      text: '#344e41',
      accent: '#3a5a40',
    });
  });

  it('con tres colores repite el principal en vez de inventar', () => {
    const papeles = repartirPapeles(['#8f4655', '#fbf5f2', '#2e2226']);
    expect(papeles?.secondary).toBe('#8f4655');
    expect(papeles?.accent).toBe('#8f4655');
  });

  it('el orden en que se escriben no deja el texto ilegible', () => {
    // Escrita al revés: el claro primero. El texto sigue siendo el oscuro.
    const papeles = repartirPapeles(['#fbf5f2', '#8f4655', '#2e2226']);
    expect(papeles && textoLegible(papeles)).toBe(true);
  });

  it('avisa cuando no hay contraste suficiente', () => {
    const papeles = repartirPapeles(['#e8e0d8', '#f0ebe5', '#d8cfc4']);
    expect(papeles && textoLegible(papeles)).toBe(false);
  });

  it('con menos de tres colores no hay paleta', () => {
    expect(repartirPapeles(['#000000', '#ffffff'])).toBeNull();
  });
});
