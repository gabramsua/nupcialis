import type { BodaGuardada, Lugar } from '../../../core/bodas/bodas-gateway';
import { hoyEn } from '../../../dominio/avisos';

/** Una fecha a N días de hoy, para que las muestras sigan saltando avisos. */
function enDias(n: number): string {
  const [a, m, d] = hoyEn('Europe/Madrid').split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/**
 * Bodas y lugares de ejemplo para el panel en memoria, mientras no hay
 * Firestore. Se borran en cuanto el listado lea de verdad (V1.4).
 */
export const LUGARES_DE_MUESTRA: readonly Lugar[] = [
  { id: 'h-esparragal', tipo: 'hacienda', nombre: 'Cortijo El Esparragal' },
  { id: 'h-sanrafael', tipo: 'hacienda', nombre: 'Hacienda San Rafael' },
  { id: 'i-salvador', tipo: 'iglesia', nombre: 'Iglesia del Salvador' },
  { id: 'i-santaana', tipo: 'iglesia', nombre: 'Parroquia de Santa Ana' },
];

export const BODAS_DE_MUESTRA: readonly BodaGuardada[] = [
  {
    // A tres semanas y en borrador: salta «web sin publicar» y «acuarelas».
    id: 'muestra-cerca',
    slug: 'manuelyrocio',
    novio: 'Manuel',
    novia: 'Rocío',
    fecha: enDias(21),
    lanzamiento: enDias(-5),
    haciendaId: 'h-sanrafael',
    iglesiaId: 'i-santaana',
    status: 'draft',
    infoCompleta: true,
  },
  {
    // Celebrada hace dos meses y aún publicada: salta «archivar».
    id: 'muestra-pasada',
    slug: 'javieryelena',
    novio: 'Javier',
    novia: 'Elena',
    fecha: enDias(-60),
    lanzamiento: null,
    haciendaId: 'h-esparragal',
    iglesiaId: 'i-salvador',
    status: 'active',
    infoCompleta: true,
  },
  {
    id: 'muestra-1',
    slug: 'pabloyana',
    novio: 'Pablo',
    novia: 'Ana',
    fecha: '2027-04-17',
    lanzamiento: '2027-01-15',
    haciendaId: 'h-esparragal',
    iglesiaId: 'i-salvador',
    status: 'draft',
    infoCompleta: false,
  },
  {
    id: 'muestra-2',
    slug: 'alvaroylucia',
    novio: 'Álvaro',
    novia: 'Lucía',
    fecha: '2027-05-08',
    lanzamiento: '2027-02-01',
    haciendaId: 'h-sanrafael',
    iglesiaId: 'i-santaana',
    status: 'draft',
    infoCompleta: true,
  },
  {
    id: 'muestra-3',
    slug: 'luisycarmen',
    novio: 'Luis',
    novia: 'Carmen',
    fecha: '2027-09-25',
    lanzamiento: null,
    haciendaId: 'h-esparragal',
    iglesiaId: null,
    status: 'draft',
    infoCompleta: false,
  },
];
