import { describe, expect, it } from 'vitest';

import { afectaAWebsVivas, agruparUsos, cuentaPorEstado, type UsoEnBoda } from './usos';

const uso = (weddingId: string, status: UsoEnBoda['status'], fecha: string | null = null) => ({
  weddingId,
  nombres: weddingId,
  fecha,
  status,
});

describe('los usos en bodas', () => {
  it('cuenta por estado, de lo publicado a lo archivado', () => {
    const usos = [
      uso('a', 'archived'),
      uso('b', 'active'),
      uso('c', 'archived'),
      uso('d', 'draft'),
    ];
    expect(cuentaPorEstado(usos)).toEqual([
      { status: 'active', n: 1 },
      { status: 'draft', n: 1 },
      { status: 'archived', n: 2 },
    ]);
  });

  it('siete bodas archivadas no afectan a ninguna web viva', () => {
    const usos = Array.from({ length: 7 }, (_, i) => uso(`b${i}`, 'archived'));
    expect(afectaAWebsVivas(usos)).toBe(false);
    expect(cuentaPorEstado(usos)).toEqual([{ status: 'archived', n: 7 }]);
    expect(afectaAWebsVivas([...usos, uso('x', 'draft')])).toBe(true);
  });

  it('agrupa por estado y ordena por fecha', () => {
    const g = agruparUsos([uso('a', 'active', '2027-05-01'), uso('b', 'active', '2027-04-01')]);
    expect(g[0]!.bodas.map((u) => u.weddingId)).toEqual(['b', 'a']);
  });
});
