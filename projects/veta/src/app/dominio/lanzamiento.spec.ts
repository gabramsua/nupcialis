import { describe, expect, it } from 'vitest';

import { lanzamientoPorDefecto, restarMeses } from './lanzamiento';

describe('la fecha de lanzamiento propuesta', () => {
  it('cuatro meses antes de la boda', () => {
    expect(lanzamientoPorDefecto('2027-04-17', '2026-11-29')).toBe('2026-12-17');
  });

  it('si cuatro meses antes ya pasó, tres; luego dos; luego uno', () => {
    expect(lanzamientoPorDefecto('2027-03-10', '2026-11-29')).toBe('2026-12-10'); // 3
    expect(lanzamientoPorDefecto('2027-02-10', '2026-11-29')).toBe('2026-12-10'); // 2
    expect(lanzamientoPorDefecto('2027-01-10', '2026-11-29')).toBe('2026-12-10'); // 1
  });

  it('el mismo día cuenta como a tiempo', () => {
    expect(lanzamientoPorDefecto('2027-03-29', '2026-11-29')).toBe('2026-11-29');
  });

  it('a menos de un mes, hoy; y si la boda ya pasó, nada', () => {
    expect(lanzamientoPorDefecto('2026-12-15', '2026-11-29')).toBe('2026-11-29');
    expect(lanzamientoPorDefecto('2026-11-01', '2026-11-29')).toBeNull();
    expect(lanzamientoPorDefecto('', '2026-11-29')).toBeNull();
  });

  it('restar meses ajusta el día al final del mes y cruza años', () => {
    expect(restarMeses('2027-07-31', 4)).toBe('2027-03-31');
    expect(restarMeses('2027-06-30', 4)).toBe('2027-02-28');
    expect(restarMeses('2028-06-30', 4)).toBe('2028-02-29');
    expect(restarMeses('2027-02-15', 4)).toBe('2026-10-15');
  });
});
