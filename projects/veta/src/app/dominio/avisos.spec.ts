import { describe, expect, it } from 'vitest';

import {
  UMBRALES_POR_DEFECTO,
  avisosDeBoda,
  avisosOrdenados,
  bodasConAviso,
  diaDeCalendario,
  diasHastaBoda,
  hoyEn,
  leerUmbrales,
  validarUmbral,
  type BodaParaAvisos,
} from './avisos';

/**
 * Los avisos del panel.
 *
 * Lo que se vigila: que salten en el día justo —ni uno antes ni uno después—,
 * que una boda archivada no avise nunca, y que el badge cuente bodas y no
 * avisos.
 */

const U = { acuarelasDias: 60, webDias: 30, archivarDias: 30 };

function boda(parcial: Partial<BodaParaAvisos>): BodaParaAvisos {
  return { id: 'b', fecha: '2027-04-17', status: 'draft', tieneAcuarelas: false, ...parcial };
}

describe('fechas', () => {
  it('cuenta días de calendario', () => {
    expect(diasHastaBoda('2027-04-17', '2027-04-17')).toBe(0);
    expect(diasHastaBoda('2027-04-17', '2027-04-16')).toBe(1);
    expect(diasHastaBoda('2027-04-17', '2027-04-18')).toBe(-1);
    // Cruza el cambio de hora de marzo sin perder un día.
    expect(diasHastaBoda('2027-04-17', '2027-03-17')).toBe(31);
  });

  it('una fecha imposible no es una fecha', () => {
    expect(diaDeCalendario('2027-02-31')).toBeNull();
    expect(diaDeCalendario('17/04/2027')).toBeNull();
    expect(diasHastaBoda('nada', '2027-01-01')).toBeNull();
  });

  it('el hoy es el de la zona de Carmen, no el de UTC', () => {
    // 23:30 UTC del 31 de diciembre es ya 1 de enero en Madrid.
    expect(hoyEn('Europe/Madrid', new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01');
    expect(hoyEn('UTC', new Date('2026-12-31T23:30:00Z'))).toBe('2026-12-31');
  });
});

describe('avisosDeBoda', () => {
  it('acuarelas: salta el día del umbral y no el anterior', () => {
    expect(avisosDeBoda(boda({}), U, '2027-02-15').map((a) => a.tipo)).toEqual([]); // 61 días
    expect(avisosDeBoda(boda({}), U, '2027-02-16').map((a) => a.tipo)).toEqual(['acuarelas']); // 60
  });

  it('acuarelas: no salta si ya las tiene o si ya está publicada', () => {
    expect(avisosDeBoda(boda({ tieneAcuarelas: true }), U, '2027-03-01')).toEqual([]);
    expect(avisosDeBoda(boda({ status: 'active' }), U, '2027-03-01')).toEqual([]);
  });

  it('web: salta si a 30 días no está publicada, con o sin acuarelas', () => {
    const avisos = avisosDeBoda(boda({ tieneAcuarelas: true }), U, '2027-03-18');
    expect(avisos).toEqual([{ bodaId: 'b', tipo: 'web', dias: 30 }]);
    expect(avisosDeBoda(boda({ status: 'active' }), U, '2027-03-18')).toEqual([]);
  });

  it('el mismo día de la boda todavía avisa de la web', () => {
    expect(avisosDeBoda(boda({}), U, '2027-04-17').map((a) => a.tipo)).toEqual([
      'acuarelas',
      'web',
    ]);
  });

  it('archivar: publicada y 30 días después', () => {
    const publicada = boda({ status: 'active' });
    expect(avisosDeBoda(publicada, U, '2027-05-16')).toEqual([]); // 29 después
    expect(avisosDeBoda(publicada, U, '2027-05-17')).toEqual([
      { bodaId: 'b', tipo: 'archivar', dias: -30 },
    ]);
  });

  it('pasada y en borrador no avisa de nada: ya no hay web que preparar', () => {
    expect(avisosDeBoda(boda({}), U, '2027-06-01')).toEqual([]);
  });

  it('confirmaciones sin activar: con el mismo margen que la web', () => {
    const sinActivar = boda({ tieneAcuarelas: true, faltaActivar: true });
    expect(avisosDeBoda(sinActivar, U, '2027-03-17').map((a) => a.tipo)).toEqual([]); // 31
    expect(avisosDeBoda(sinActivar, U, '2027-03-18').map((a) => a.tipo)).toEqual([
      'web',
      'activar',
    ]);
  });

  it('una archivada no avisa nunca', () => {
    expect(avisosDeBoda(boda({ status: 'archived' }), U, '2027-04-10')).toEqual([]);
    expect(avisosDeBoda(boda({ status: 'archived' }), U, '2028-01-01')).toEqual([]);
  });
});

describe('avisosOrdenados y bodasConAviso', () => {
  const bodas = [
    boda({ id: 'lejos', fecha: '2027-04-17' }),
    boda({ id: 'cerca', fecha: '2027-03-01' }),
    boda({ id: 'pasada', fecha: '2026-12-01', status: 'active' }),
  ];

  it('primero lo que llega antes, archivar al final', () => {
    const avisos = avisosOrdenados(bodas, U, '2027-02-20');
    expect(avisos.map((a) => `${a.bodaId}:${a.tipo}`)).toEqual([
      'cerca:web',
      'cerca:acuarelas',
      'lejos:acuarelas',
      'pasada:archivar',
    ]);
  });

  it('el badge cuenta bodas, no avisos', () => {
    expect(bodasConAviso(avisosOrdenados(bodas, U, '2027-02-20'))).toBe(3);
  });
});

describe('umbrales', () => {
  it('días enteros entre 0 y 365', () => {
    expect(validarUmbral(30)).toBeNull();
    expect(validarUmbral(0)).toBeNull();
    expect(validarUmbral(-1)).toBe('negativo');
    expect(validarUmbral(400)).toBe('demasiado-grande');
    expect(validarUmbral(2.5)).toBe('no-es-numero');
    expect(validarUmbral('30')).toBe('no-es-numero');
  });

  it('lo que falte o sobre en Firestore cae al valor por defecto', () => {
    expect(leerUmbrales(undefined)).toEqual(UMBRALES_POR_DEFECTO);
    expect(leerUmbrales({ webDias: 15, archivarDias: -3 })).toEqual({
      ...UMBRALES_POR_DEFECTO,
      webDias: 15,
    });
  });
});
