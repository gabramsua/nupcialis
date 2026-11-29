import type { PaletaDelEstudio } from '../../../dominio/paletas';

/**
 * Unas paletas de ejemplo para la pantalla en memoria, mientras no hay
 * Firestore. Se borran en cuanto la biblioteca lea de verdad (V2.4).
 */
export const PALETAS_DE_MUESTRA: readonly PaletaDelEstudio[] = [
  {
    id: 'olivo',
    nombre: 'Olivo',
    colores: ['#588157', '#dad7cd', '#a3b18a', '#3a5a40', '#344e41'],
    orden: 1,
  },
  {
    id: 'albero',
    nombre: 'Albero',
    colores: ['#c9922e', '#fbf6ec', '#e8c98a', '#5b3d1a'],
    orden: 2,
  },
  {
    id: 'azulejo',
    nombre: 'Azulejo',
    colores: ['#2f5d8a', '#f4f7f9', '#9cb8d1', '#1c2b3a'],
    orden: 3,
  },
  {
    id: 'buganvilla',
    nombre: 'Buganvilla',
    colores: ['#b23a6b', '#fdf3f6', '#e7a3bd', '#3d1526'],
    orden: 4,
  },
  {
    id: 'cal',
    nombre: 'Cal y piedra',
    colores: ['#a39e93', '#faf9f6', '#d9d4ca', '#2e2c28'],
    orden: 5,
  },
];
