import { describe, expect, it } from 'vitest';

import { SIN_SESION, puedeEntrar, sesionVetaDesdeClaims } from './acceso';

/**
 * Lo que se vigila: que solo entren los dos claims de Veta, y que ni una cuenta
 * recién creada ni un claim que se parezca sirvan.
 */
describe('sesionVetaDesdeClaims', () => {
  it('estudio y superadmin entran', () => {
    expect(puedeEntrar(sesionVetaDesdeClaims('c', 'carmen@veta.es', { estudio: true }))).toBe(true);
    expect(puedeEntrar(sesionVetaDesdeClaims('g', null, { superadmin: true }))).toBe(true);
  });

  it('el superadmin manda si trae los dos', () => {
    expect(sesionVetaDesdeClaims('g', null, { estudio: true, superadmin: true }).rol).toBe(
      'superadmin',
    );
  });

  it('una cuenta sin claims no entra', () => {
    expect(puedeEntrar(sesionVetaDesdeClaims('x', 'alguien@correo.es', {}))).toBe(false);
  });

  it('un claim que se parece no vale', () => {
    for (const claims of [
      { estudio: 'true' },
      { estudio: 1 },
      { role: 'owner', weddingId: 'b1' },
      { superadmin: 'si' },
    ]) {
      expect(puedeEntrar(sesionVetaDesdeClaims('x', null, claims))).toBe(false);
    }
  });

  it('sin uid no hay sesión', () => {
    expect(sesionVetaDesdeClaims('', null, { estudio: true })).toEqual(SIN_SESION);
  });
});
