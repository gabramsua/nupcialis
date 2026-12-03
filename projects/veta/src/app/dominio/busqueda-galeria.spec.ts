import { describe, expect, it } from 'vitest';

import type { BodaDelListado } from './bodas';
import {
  SIN_FILTRO_GALERIA,
  acuarelasDeLosLugares,
  bodasDeCarpetas,
  buscarEnGaleria,
  lugaresConImagenes,
} from './busqueda-galeria';
import type { Carpeta, Imagen } from './galeria';

/** Encontrar una acuarela para reutilizarla, por el lugar de la boda o por texto. */

function boda(id: string, extra: Partial<BodaDelListado>): BodaDelListado {
  return {
    id,
    slug: id,
    novio: 'Pablo',
    novia: 'Ana',
    fecha: '2027-04-18',
    lanzamiento: null,
    haciendaId: null,
    haciendaNombre: null,
    iglesiaId: null,
    iglesiaNombre: null,
    status: 'draft',
    infoCompleta: true,
    ...extra,
  };
}

function imagen(id: string, carpetaId: string): Imagen {
  return {
    id,
    carpetaId,
    nombre: id,
    ancho: null,
    alto: null,
    bytes: 1,
    tipo: 'image/png',
    variantes: {},
    fallida: false,
    creadaEn: null,
  };
}

const CARPETAS: Carpeta[] = [
  { id: 'iglesias', nombre: 'Iglesias', orden: 1 },
  { id: 'boda-a', nombre: 'Ana & Pablo', orden: 2 },
  { id: 'boda-b', nombre: 'Lucía & José', orden: 3 },
];
const IMAGENES = [
  imagen('San Telmo', 'iglesias'),
  imagen('Portada olivos', 'boda-a'),
  imagen('Capilla', 'boda-a'),
  imagen('Patio', 'boda-b'),
  imagen('Perdida', 'ya-no-existe'),
];
const BODAS = bodasDeCarpetas([
  boda('a', {
    fecha: '2026-09-12',
    haciendaId: 'h1',
    haciendaNombre: 'Hacienda Los Olivos',
    iglesiaId: 'i1',
    iglesiaNombre: 'San Andrés',
  }),
  boda('b', {
    novio: 'José',
    novia: 'Lucía',
    fecha: '2027-05-01',
    haciendaId: 'h1',
    haciendaNombre: 'Hacienda Los Olivos',
  }),
]);

const nombres = (f: Parameters<typeof buscarEnGaleria>[3]) =>
  buscarEnGaleria(CARPETAS, IMAGENES, BODAS, f, 'Sin carpeta').map((g) => [
    g.carpeta.nombre,
    g.imagenes.map((i) => i.nombre),
  ]);

describe('buscarEnGaleria', () => {
  it('por hacienda: las carpetas de sus bodas, la más reciente primero', () => {
    expect(nombres({ ...SIN_FILTRO_GALERIA, haciendaId: 'h1' })).toEqual([
      ['Lucía & José', ['Patio']],
      ['Ana & Pablo', ['Portada olivos', 'Capilla']],
    ]);
  });

  it('por iglesia', () => {
    expect(nombres({ ...SIN_FILTRO_GALERIA, iglesiaId: 'i1' })).toEqual([
      ['Ana & Pablo', ['Portada olivos', 'Capilla']],
    ]);
  });

  it('el texto mira la carpeta, los novios, los lugares y el nombre, sin tildes', () => {
    expect(nombres({ ...SIN_FILTRO_GALERIA, texto: 'lucia' })).toEqual([
      ['Lucía & José', ['Patio']],
    ]);
    expect(nombres({ ...SIN_FILTRO_GALERIA, texto: 'san andres capilla' })).toEqual([
      ['Ana & Pablo', ['Capilla']],
    ]);
    expect(nombres({ ...SIN_FILTRO_GALERIA, texto: 'telmo' })).toEqual([
      ['Iglesias', ['San Telmo']],
    ]);
    expect(nombres({ ...SIN_FILTRO_GALERIA, texto: 'perdida' })).toEqual([
      ['Sin carpeta', ['Perdida']],
    ]);
  });
});

describe('lugaresConImagenes', () => {
  it('cada lugar con cuántas imágenes tiene en las carpetas de sus bodas', () => {
    expect(lugaresConImagenes(CARPETAS, IMAGENES, BODAS, 'hacienda')).toEqual([
      { id: 'h1', nombre: 'Hacienda Los Olivos', n: 3 },
    ]);
    expect(lugaresConImagenes(CARPETAS, IMAGENES, BODAS, 'iglesia')).toEqual([
      { id: 'i1', nombre: 'San Andrés', n: 2 },
    ]);
  });
});

describe('la acuarela de cada sitio (V-20, opción C)', () => {
  const CATALOGO = [
    { id: 'i1', tipo: 'iglesia' as const, nombre: 'San Andrés', imagenId: 'San Telmo' },
    { id: 'h1', tipo: 'hacienda' as const, nombre: 'Hacienda Los Olivos', imagenId: 'borrada' },
    { id: 'h2', tipo: 'hacienda' as const, nombre: 'Hacienda El Quinto', imagenId: 'Rosas' },
  ];

  it('al filtrar por un sitio, su acuarela; si se borró de la galería, ninguna', () => {
    const r = acuarelasDeLosLugares(
      { ...SIN_FILTRO_GALERIA, iglesiaId: 'i1', haciendaId: 'h1' },
      CATALOGO,
      IMAGENES,
    );
    expect(r.map((a) => [a.lugar.nombre, a.imagen?.nombre ?? null])).toEqual([
      ['San Andrés', 'San Telmo'],
      ['Hacienda Los Olivos', null],
    ]);
  });

  it('un sitio con acuarela se ofrece en el filtro aunque no tenga bodas con imágenes', () => {
    const conRosas = [...IMAGENES, imagen('Rosas', 'iglesias')];
    expect(
      lugaresConImagenes(CARPETAS, conRosas, BODAS, 'hacienda', CATALOGO).map((l) => l.nombre),
    ).toEqual(['Hacienda El Quinto', 'Hacienda Los Olivos']);
  });
});
