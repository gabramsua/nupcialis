import { describe, expect, it } from 'vitest';

import { crearLlavesDeBoda, enlaceATexto, sellar } from './cifrado';
import { leerJwkPublica, leerLlaves, leerSobre, leerToken } from './forma-cifrado';

/**
 * Lo que el servidor comprueba antes de guardar: lo que de verdad genera el
 * navegador pasa, y lo que no tiene la forma justa se rechaza sin abrirlo.
 */
describe('la forma de lo que viaja', () => {
  it('las llaves recién creadas pasan, y una con la privada en claro no', async () => {
    const { llaves } = await crearLlavesDeBoda();
    expect(leerLlaves(JSON.parse(JSON.stringify(llaves)))).toEqual(llaves);
    expect(
      leerLlaves({ ...llaves, clavePublica: { ...llaves.clavePublica, d: 'secreto' } }),
    ).toBeNull();
    expect(leerLlaves({ ...llaves, idHash: 'no-es-un-hash' })).toBeNull();
  });

  it('un sobre de verdad pasa', async () => {
    const { llaves } = await crearLlavesDeBoda();
    const sobre = await sellar(llaves.clavePublica, { nombre: 'Rocío' });
    expect(leerSobre(JSON.parse(JSON.stringify(sobre)))).toEqual(sobre);
  });

  it('el id, el secreto y el código del QR miden 43 caracteres base64url', async () => {
    const { enlace } = await crearLlavesDeBoda();
    expect(leerToken(enlace.id)).toBe(enlace.id);
    expect(leerToken(enlace.secreto)).toBe(enlace.secreto);
    expect(leerToken(enlaceATexto(enlace))).toBeNull();
    expect(leerToken('corto')).toBeNull();
  });

  it('solo P-256', () => {
    expect(
      leerJwkPublica({ kty: 'EC', crv: 'P-384', x: 'a'.repeat(43), y: 'b'.repeat(43) }),
    ).toBeNull();
    expect(
      leerJwkPublica({ kty: 'EC', crv: 'P-256', x: 'a'.repeat(43), y: 'b'.repeat(43) }),
    ).not.toBeNull();
  });
});
