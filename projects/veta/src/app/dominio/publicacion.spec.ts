import { describe, expect, it } from 'vitest';

import {
  accionesDeEstado,
  bloqueoDe,
  confirmacionVisible,
  estadoTrasAccion,
  faltaActivar,
} from './publicacion';

/**
 * Lo que se vigila es la regla de Gabriel: con confirmación visible y sin
 * activar no se publica; sin confirmación, sí.
 */
describe('publicar una boda', () => {
  const base = { status: 'draft' as const, confirmacionVisible: true, respuestasActivadas: false };

  it('con confirmación visible y sin activar, no se publica', () => {
    expect(bloqueoDe('publicar', base)).toBe('confirmaciones-sin-activar');
    expect(faltaActivar(base)).toBe(true);
  });

  it('activada, se publica', () => {
    expect(bloqueoDe('publicar', { ...base, respuestasActivadas: true })).toBeNull();
  });

  it('sin sección de confirmación, se publica sin activar (V-14)', () => {
    expect(bloqueoDe('publicar', { ...base, confirmacionVisible: false })).toBeNull();
    expect(faltaActivar({ ...base, confirmacionVisible: false })).toBe(false);
  });

  it('reactivar mira lo mismo; volver a borrador o archivar, nunca se bloquea', () => {
    const archivada = { ...base, status: 'archived' as const };
    expect(bloqueoDe('reactivar', archivada)).toBe('confirmaciones-sin-activar');
    expect(bloqueoDe('borrador', base)).toBeNull();
    expect(bloqueoDe('archivar', base)).toBeNull();
  });

  it('cada estado ofrece lo suyo', () => {
    expect(accionesDeEstado('draft')).toEqual(['publicar']);
    expect(accionesDeEstado('active')).toEqual(['borrador', 'archivar']);
    expect(accionesDeEstado('archived')).toEqual(['reactivar']);
    expect(estadoTrasAccion('reactivar')).toBe('active');
    expect(estadoTrasAccion('archivar')).toBe('archived');
  });

  it('la confirmación cuenta si están encendidos la sección y el módulo', () => {
    const rsvp = [{ type: 'rsvp', enabled: true }];
    expect(confirmacionVisible(rsvp, { rsvp: { enabled: true } })).toBe(true);
    expect(confirmacionVisible(rsvp, { rsvp: { enabled: false } })).toBe(false);
    expect(
      confirmacionVisible([{ type: 'rsvp', enabled: false }], { rsvp: { enabled: true } }),
    ).toBe(false);
  });
});
