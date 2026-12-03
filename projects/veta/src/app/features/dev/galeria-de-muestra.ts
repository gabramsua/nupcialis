import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

import { PUERTA_GALERIA, PuertaGaleriaEnMemoria } from '../../core/galeria/galeria-gateway';
import type { BodaDelListado } from '../../dominio/bodas';
import type { Imagen } from '../../dominio/galeria';
import { BodasStore } from '../panel/bodas/bodas.store';
import { GaleriaStore } from '../../core/galeria/galeria.store';
import { CampoImagen } from '../panel/galeria/campo-imagen';
import { PantallaGaleria } from '../panel/galeria/galeria';

/**
 * `/dev/galeria`: la galería de Carmen con carpetas de boda y acuarelas
 * inventadas (SVG), para ver el buscador sin Firebase. Solo en desarrollo.
 */

function svg(color: string, texto: string): string {
  const s =
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360">` +
    `<rect width="100%" height="100%" fill="${color}"/>` +
    `<text x="50%" y="55%" font-size="40" text-anchor="middle" fill="#fff" font-family="serif">${texto}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(s)}`;
}

let n = 0;
function imagen(nombre: string, carpetaId: string, color: string): Imagen {
  const url = svg(color, nombre.split(' ')[0] ?? '');
  return {
    id: `i${++n}`,
    carpetaId,
    nombre,
    ancho: 3000,
    alto: 2250,
    bytes: 4_200_000,
    tipo: 'image/png',
    variantes: { 480: url, 960: url, 1600: url, 2400: url },
    fallida: false,
    creadaEn: null,
  };
}

function boda(
  id: string,
  novio: string,
  novia: string,
  fecha: string,
  h: [string, string] | null,
  i: [string, string] | null,
): BodaDelListado {
  return {
    id,
    slug: id,
    novio,
    novia,
    fecha,
    lanzamiento: null,
    haciendaId: h?.[0] ?? null,
    haciendaNombre: h?.[1] ?? null,
    iglesiaId: i?.[0] ?? null,
    iglesiaNombre: i?.[1] ?? null,
    status: 'draft',
    infoCompleta: true,
  };
}

const OLIVOS: [string, string] = ['olivos', 'Hacienda Los Olivos'];
const QUINTO: [string, string] = ['quinto', 'Hacienda El Quinto'];
const SAN_ANDRES: [string, string] = ['andres', 'Parroquia de San Andrés'];
const MACARENA: [string, string] = ['macarena', 'Basílica de la Macarena'];

const BODAS = [
  boda('a', 'Pablo', 'Ana', '2026-09-12', OLIVOS, SAN_ANDRES),
  boda('b', 'José', 'Lucía', '2027-05-01', OLIVOS, MACARENA),
  boda('c', 'Javier', 'Marta', '2027-06-20', QUINTO, SAN_ANDRES),
  boda('d', 'Hugo', 'Alba', '2027-09-04', QUINTO, null),
];

const PUERTA = new PuertaGaleriaEnMemoria({
  carpetas: [
    { id: 'boda-a', nombre: 'Pablo & Ana', orden: 1 },
    { id: 'boda-b', nombre: 'José & Lucía', orden: 2 },
    { id: 'boda-c', nombre: 'Javier & Marta', orden: 3 },
    { id: 'boda-d', nombre: 'Hugo & Alba', orden: 4 },
    { id: 'varios', nombre: 'Flores sueltas', orden: 5 },
  ],
  imagenes: [
    imagen('Portada olivos', 'boda-a', '#7d8f69'),
    imagen('San Andrés fachada', 'boda-a', '#a3876a'),
    imagen('Mapa', 'boda-a', '#9aa5b1'),
    imagen('Patio de los olivos', 'boda-b', '#6f8a5e'),
    imagen('Macarena', 'boda-b', '#b07a8c'),
    imagen('Portada quinto', 'boda-c', '#c49a6c'),
    imagen('San Andrés lateral', 'boda-c', '#a3876a'),
    imagen('Quinto jardín', 'boda-d', '#8fa37a'),
    imagen('Rosas', 'varios', '#c98b8b'),
    imagen('Lavanda', 'varios', '#8b84b5'),
  ],
});

@Component({
  selector: 'veta-galeria-de-muestra',
  imports: [PantallaGaleria, CampoImagen],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: PUERTA_GALERIA, useValue: PUERTA },
    {
      provide: BodasStore,
      useValue: {
        bodas: signal(BODAS),
        // San Andrés tiene su acuarela guardada (V-20); El Quinto, no.
        lugares: signal([
          { id: 'andres', tipo: 'iglesia', nombre: SAN_ANDRES[1], imagenId: 'i2' },
          { id: 'olivos', tipo: 'hacienda', nombre: OLIVOS[1], imagenId: 'i1' },
          { id: 'quinto', tipo: 'hacienda', nombre: QUINTO[1] },
          { id: 'macarena', tipo: 'iglesia', nombre: MACARENA[1] },
        ]),
      },
    },
    GaleriaStore,
  ],
  template: `
    <main style="max-inline-size: 72rem; margin: auto; padding: 1.5rem">
      <veta-galeria />
      <hr />
      <!-- El selector de una boda en Hacienda El Quinto y San Andrés (la de Marta y Javier). -->
      <veta-campo-imagen etiqueta="Portada" weddingId="c" nombreBoda="Javier & Marta" />
    </main>
  `,
})
export class GaleriaDeMuestra {}
