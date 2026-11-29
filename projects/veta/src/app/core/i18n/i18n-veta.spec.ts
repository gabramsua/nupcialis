import { describe, expect, it } from 'vitest';

import { mezclar } from './i18n-veta';

describe('mezclar', () => {
  it('pisa solo las hojas que trae Veta y deja el resto', () => {
    const base = { publico: { archivada: { titulo: 'ya pasó', descripcion: 'd' }, otra: 'x' } };
    const sobre = { publico: { archivada: { titulo: 'ya se celebró' } } };
    expect(mezclar(base, sobre)).toEqual({
      publico: { archivada: { titulo: 'ya se celebró', descripcion: 'd' }, otra: 'x' },
    });
    expect(base.publico.archivada.titulo).toBe('ya pasó');
  });

  it('una clave nueva se añade', () => {
    expect(mezclar({ a: 'a' }, { b: 'b' })).toEqual({ a: 'a', b: 'b' });
  });
});
