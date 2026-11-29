import { describe, expect, it } from 'vitest';

import { traducirPublico } from './confirmacion-publica.firebase';

describe('traducirPublico', () => {
  it('distingue el límite por IP de la boda llena', () => {
    const e = (code: string, message = '') => ({ code: `functions/${code}`, message });
    expect(traducirPublico(e('resource-exhausted', 'Demasiadas peticiones.'))).toBe('demasiadas');
    expect(traducirPublico(e('resource-exhausted', 'Esta boda no admite más respuestas.'))).toBe(
      'lleno',
    );
    expect(traducirPublico(e('permission-denied'))).toBe('no-vale');
    expect(traducirPublico(e('unauthenticated'))).toBe('sin-verificar');
    expect(traducirPublico(e('unavailable'))).toBe('red');
    expect(traducirPublico(new Error('x'))).toBe('error');
    expect(traducirPublico(null)).toBe('error');
  });
});
