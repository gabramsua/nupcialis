import { describe, expect, it } from 'vitest';

import {
  MAX_BYTES_ORIGINAL,
  idDeRutaOriginal,
  leerVariantes,
  lista,
  nombreDeCarpeta,
  nombreDeFichero,
  repartirUsos,
  rutaOriginal,
  rutaVariante,
  srcset,
  urlPublica,
  validarFichero,
  varianteParaAncho,
} from './galeria';

describe('la galería', () => {
  it('solo PNG o JPG de hasta 25 MB', () => {
    expect(validarFichero('image/png', 1000)).toBeNull();
    expect(validarFichero('image/jpeg', MAX_BYTES_ORIGINAL)).toBeNull();
    expect(validarFichero('image/gif', 1000)).toBe('tipo');
    expect(validarFichero('image/png', MAX_BYTES_ORIGINAL + 1)).toBe('grande');
    expect(validarFichero('image/png', 0)).toBe('vacio');
  });

  it('el id viaja en la ruta del original, y de vuelta', () => {
    expect(rutaOriginal('abc', 'image/png')).toBe('galeria/originales/abc.png');
    expect(rutaOriginal('abc', 'image/jpeg')).toBe('galeria/originales/abc.jpg');
    expect(idDeRutaOriginal('galeria/originales/abc.jpg')).toBe('abc');
    expect(idDeRutaOriginal('galeria/variantes/abc/480.webp')).toBeNull();
    expect(idDeRutaOriginal('galeria/originales/../x.png')).toBeNull();
    expect(rutaVariante('abc', 960)).toBe('galeria/variantes/abc/960.webp');
  });

  it('la URL pública codifica la ruta', () => {
    expect(urlPublica('b.appspot.com', 'galeria/variantes/a/480.webp')).toBe(
      'https://firebasestorage.googleapis.com/v0/b/b.appspot.com/o/galeria%2Fvariantes%2Fa%2F480.webp?alt=media',
    );
  });

  it('srcset y la variante para un ancho', () => {
    const v = leerVariantes({
      480: 'https://x/480',
      960: 'https://x/960',
      1600: 'mala',
      7: 'https://x/7',
    });
    expect(v).toEqual({ 480: 'https://x/480', 960: 'https://x/960' });
    expect(lista({ variantes: v })).toBe(false);
    expect(srcset(v)).toBe('https://x/480 480w, https://x/960 960w');
    expect(varianteParaAncho(v, 700)).toBe('https://x/960');
    expect(varianteParaAncho(v, 2000)).toBe('https://x/960');
    expect(varianteParaAncho({}, 100)).toBeNull();
  });

  it('nombres', () => {
    expect(nombreDeCarpeta('  Iglesias   de Sevilla ')).toBe('Iglesias de Sevilla');
    expect(nombreDeCarpeta('   ')).toBeNull();
    expect(nombreDeFichero('San Telmo.PNG')).toBe('San Telmo');
  });

  it('reparte los usos entre archivadas y en uso', () => {
    const r = repartirUsos([
      { weddingId: 'a', nombres: 'A', fecha: null, status: 'active' },
      { weddingId: 'b', nombres: 'B', fecha: null, status: 'archived' },
      { weddingId: 'c', nombres: 'C', fecha: null, status: 'draft' },
    ]);
    expect(r.enUso.map((u) => u.weddingId)).toEqual(['a', 'c']);
    expect(r.archivadas.map((u) => u.weddingId)).toEqual(['b']);
  });
});
