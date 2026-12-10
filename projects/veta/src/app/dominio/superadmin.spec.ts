import { describe, expect, it } from 'vitest';

import type { BodaGuardada } from '../core/bodas/bodas-gateway';
import { dispositivoDe, porSemana } from './accesos';
import { motivosDe, necesitanAtencion, porMes, recuento, tamano } from './superadmin';

const HOY = new Date(2026, 11, 10);

function boda(id: string, fecha: string, extra: Partial<BodaGuardada> = {}): BodaGuardada {
  return {
    id,
    slug: id,
    novio: 'Juan',
    novia: 'María',
    fecha,
    lanzamiento: null,
    haciendaId: null,
    iglesiaId: null,
    status: 'active',
    infoCompleta: true,
    confirmacionVisible: true,
    respuestasActivadas: true,
    ...extra,
  };
}

describe('las bodas que necesitan atención', () => {
  it('cada motivo, con su umbral', () => {
    expect(motivosDe(boda('a', '2026-12-01'), HOY)).toEqual(['celebradaSinArchivar']);
    expect(motivosDe(boda('a', '2026-12-01', { status: 'archived' }), HOY)).toEqual([]);
    expect(motivosDe(boda('a', '2026-12-20', { status: 'draft' }), HOY)).toEqual(['borradorCerca']);
    expect(motivosDe(boda('a', '2027-02-01', { respuestasActivadas: false }), HOY)).toEqual([
      'sinActivar',
    ]);
    expect(motivosDe(boda('a', '2027-03-01', { respuestasActivadas: false }), HOY)).toEqual([]);
    expect(motivosDe(boda('a', '2026-12-30', { infoCompleta: false }), HOY)).toEqual(['sinInfo']);
    expect(
      motivosDe(boda('a', '2027-06-01', { infoCompleta: false, status: 'draft' }), HOY),
    ).toEqual([]);
  });

  it('de la más cercana a la más lejana', () => {
    const lista = necesitanAtencion(
      [
        boda('lejos', '2027-01-30', { respuestasActivadas: false }),
        boda('cerca', '2026-12-12', { status: 'draft' }),
      ],
      HOY,
    );
    expect(lista.map((b) => b.boda.id)).toEqual(['cerca', 'lejos']);
  });
});

describe('recuento y por mes', () => {
  const bodas = [
    boda('a', '2026-12-20'),
    boda('b', '2027-01-15', { status: 'draft' }),
    boda('c', '2026-01-01', { status: 'archived' }),
  ];

  it('por estado y próximas', () => {
    expect(recuento(bodas, HOY)).toEqual({
      total: 3,
      porEstado: { draft: 1, active: 1, archived: 1 },
      en30: 1,
      en60: 2,
    });
  });

  it('por mes, sin las archivadas', () => {
    const meses = porMes(bodas, HOY, 3);
    expect(meses).toEqual([
      { mes: '2026-12', n: 1 },
      { mes: '2027-01', n: 1 },
      { mes: '2027-02', n: 0 },
    ]);
  });
});

describe('accesos', () => {
  it('el dispositivo por el User-Agent', () => {
    expect(
      dispositivoDe('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148'),
    ).toBe('movil');
    expect(dispositivoDe('Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36')).toBe(
      'movil',
    );
    expect(dispositivoDe('Mozilla/5.0 (Linux; Android 14; SM-X710) Safari/537.36')).toBe('tablet');
    expect(dispositivoDe('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0')).toBe(
      'ordenador',
    );
  });

  it('por semana, de lunes a domingo', () => {
    const accesos = [
      {
        id: '1',
        cuando: new Date(Date.UTC(2026, 11, 8, 9)),
        uid: 'c',
        email: 'c',
        rol: 'estudio' as const,
        dispositivo: 'movil' as const,
      },
      {
        id: '2',
        cuando: new Date(Date.UTC(2026, 11, 10, 9)),
        uid: 'c',
        email: 'c',
        rol: 'estudio' as const,
        dispositivo: 'movil' as const,
      },
      {
        id: '3',
        cuando: new Date(Date.UTC(2026, 11, 2, 9)),
        uid: 'c',
        email: 'c',
        rol: 'estudio' as const,
        dispositivo: 'movil' as const,
      },
    ];
    expect(porSemana(accesos, 2, new Date(Date.UTC(2026, 11, 10)))).toEqual([
      { semana: '2026-11-30', n: 1 },
      { semana: '2026-12-07', n: 2 },
    ]);
  });

  it('tamaños legibles', () => {
    expect(tamano(512)).toBe('512 B');
    expect(tamano(5 * 1024 * 1024)).toBe('5 MB');
  });
});
