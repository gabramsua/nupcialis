import { Timestamp } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';

import { aBoda, aFecha } from './bodas.firestore';
import { aPaleta } from './paletas.firestore';

/**
 * La frontera de confianza: lo que vuelve de Firestore se comprueba antes de
 * llegar a la pantalla. Un documento a medias se descarta o se completa, pero
 * no rompe el listado.
 */

describe('aBoda', () => {
  const doc = {
    slug: 'pabloyana',
    status: 'active',
    couple: { partnerA: 'Pablo', partnerB: 'Ana' },
    weddingDate: Timestamp.fromDate(new Date('2027-04-17T00:00:00Z')),
    veta: { launchDate: '2027-01-15', venueId: 'h1', churchId: null, infoCompleta: true },
  };

  it('lee una boda completa', () => {
    expect(aBoda('b1', doc)).toEqual({
      id: 'b1',
      slug: 'pabloyana',
      novio: 'Pablo',
      novia: 'Ana',
      fecha: '2027-04-17',
      lanzamiento: '2027-01-15',
      haciendaId: 'h1',
      iglesiaId: null,
      status: 'active',
      infoCompleta: true,
      confirmacionVisible: false,
      respuestasActivadas: false,
    });
  });

  it('sin fecha o sin slug no es una boda del listado', () => {
    expect(aBoda('b1', { ...doc, weddingDate: '2027-04-17' })).toBeNull();
    expect(aBoda('b1', { ...doc, slug: '' })).toBeNull();
  });

  it('un estado desconocido cae a borrador y lo que falta, a vacío', () => {
    const boda = aBoda('b1', { slug: 's', weddingDate: doc.weddingDate, status: 'raro' });
    expect(boda?.status).toBe('draft');
    expect(boda?.novio).toBe('');
    expect(boda?.infoCompleta).toBe(false);
  });

  it('la fecha no se mueve un día por la zona horaria', () => {
    expect(aFecha(Timestamp.fromDate(new Date('2027-01-01T00:00:00Z')))).toBe('2027-01-01');
  });
});

describe('aPaleta', () => {
  it('normaliza los colores y descarta los que no lo son', () => {
    expect(
      aPaleta('p', { nombre: 'Olivo', colores: ['#ABC', 'rojo', 7, '#112233'], orden: 2 }),
    ).toEqual({
      id: 'p',
      nombre: 'Olivo',
      colores: ['#aabbcc', '#112233'],
      orden: 2,
    });
  });

  it('sin nombre o sin colores no es una paleta', () => {
    expect(aPaleta('p', { nombre: '', colores: ['#fff'] })).toBeNull();
    expect(aPaleta('p', { nombre: 'X', colores: 'no' })).toBeNull();
  });
});

describe('aBoda: confirmaciones', () => {
  const base = {
    slug: 's',
    weddingDate: Timestamp.fromDate(new Date('2027-04-17T00:00:00Z')),
  };

  it('pide confirmación si la sección y el módulo están encendidos', () => {
    const boda = aBoda('b', {
      ...base,
      content: { sections: [{ type: 'rsvp', enabled: true }] },
      modules: { rsvp: { enabled: true } },
    });
    expect(boda?.confirmacionVisible).toBe(true);
  });

  it('activada solo si la función ha dejado la fecha', () => {
    expect(
      aBoda('b', { ...base, veta: { respuestasActivadasEn: Timestamp.now() } })
        ?.respuestasActivadas,
    ).toBe(true);
    expect(
      aBoda('b', { ...base, veta: { respuestasActivadasEn: true } })?.respuestasActivadas,
    ).toBe(false);
  });
});
