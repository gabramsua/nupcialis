import { describe, expect, it } from 'vitest';

import {
  ErrorDeCifrado,
  aBase64url,
  deBase64url,
  abrirLlaves,
  abrirSobre,
  crearLlavesDeBoda,
  enlaceATexto,
  hashDeId,
  leerSobre,
  regenerarEnlace,
  sellar,
  textoAEnlace,
  type Sobre,
} from './cifrado';

/**
 * El cifrado de las confirmaciones.
 *
 * Lo que se vigila es lo que se prometió:
 *
 * 1. **Lo que se guarda no se lee sin el enlace.** Ni las llaves ni los sobres
 *    llevan nada en claro: ni la respuesta, ni la clave privada, ni el `id`.
 * 2. **Regenerar no pierde respuestas**, y el enlace viejo deja de valer.
 * 3. **Un sobre manipulado no se abre**, en vez de abrirse con basura.
 * 4. **Lo que viaja tiene la forma justa**: el servidor rechaza un sobre raro
 *    sin abrirlo.
 */

const RESPUESTA = {
  nombre: 'Rocío Domínguez',
  asistencia: 'si',
  alergias: 'Frutos secos',
  mensaje: '¡Qué ganas! 💐',
};

describe('cifrado de las confirmaciones', () => {
  it('lo que sella el invitado lo abren los novios con su enlace', async () => {
    const { llaves, enlace } = await crearLlavesDeBoda();

    const sobre = await sellar(llaves.clavePublica, RESPUESTA);
    const privada = await abrirLlaves(llaves.clavePrivadaEnvuelta, enlace.secreto);

    expect(await abrirSobre(privada, sobre)).toEqual(RESPUESTA);
  });

  it('lo que se guarda no lleva nada en claro', async () => {
    const { llaves, enlace } = await crearLlavesDeBoda();
    const sobre = await sellar(llaves.clavePublica, RESPUESTA);
    const guardado = JSON.stringify({ llaves, sobre });

    expect(guardado).not.toContain('Rocío');
    expect(guardado).not.toContain('Frutos');
    expect(guardado).not.toContain(enlace.id);
    expect(guardado).not.toContain(enlace.secreto);
    // La pública no lleva la parte privada, ni la del invitado tampoco.
    expect(llaves.clavePublica).not.toHaveProperty('d');
    expect(sobre.epk).not.toHaveProperty('d');
    // El servidor solo guarda el hash del id.
    expect(llaves.idHash).toBe(await hashDeId(enlace.id));
  });

  it('con otro secreto no se abren las llaves', async () => {
    const { llaves } = await crearLlavesDeBoda();
    const otra = await crearLlavesDeBoda();

    await expect(abrirLlaves(llaves.clavePrivadaEnvuelta, otra.enlace.secreto)).rejects.toEqual(
      new ErrorDeCifrado('enlace-no-vale'),
    );
  });

  it('la llave de otra boda no abre el sobre', async () => {
    const boda = await crearLlavesDeBoda();
    const otra = await crearLlavesDeBoda();
    const sobre = await sellar(boda.llaves.clavePublica, RESPUESTA);
    const privadaAjena = await abrirLlaves(otra.llaves.clavePrivadaEnvuelta, otra.enlace.secreto);

    await expect(abrirSobre(privadaAjena, sobre)).rejects.toEqual(
      new ErrorDeCifrado('sobre-ilegible'),
    );
  });

  it('un sobre tocado no se abre', async () => {
    const { llaves, enlace } = await crearLlavesDeBoda();
    const sobre = await sellar(llaves.clavePublica, RESPUESTA);
    const privada = await abrirLlaves(llaves.clavePrivadaEnvuelta, enlace.secreto);

    // Se cambia un byte de verdad, no un carácter: el último carácter de un
    // base64 puede llevar solo bits de relleno, que se ignoran al decodificar.
    const bytes = deBase64url(sobre.ct);
    bytes[5] = (bytes[5] ?? 0) ^ 0x01;
    const tocado: Sobre = { ...sobre, ct: aBase64url(bytes) };
    await expect(abrirSobre(privada, tocado)).rejects.toBeInstanceOf(ErrorDeCifrado);

    // Cambiarle la clave efímera por la de otro sobre tampoco cuela.
    const otro = await sellar(llaves.clavePublica, { otra: 'respuesta' });
    await expect(abrirSobre(privada, { ...sobre, epk: otro.epk })).rejects.toBeInstanceOf(
      ErrorDeCifrado,
    );
  });

  it('dos sobres de la misma respuesta no se parecen', async () => {
    const { llaves } = await crearLlavesDeBoda();
    const a = await sellar(llaves.clavePublica, RESPUESTA);
    const b = await sellar(llaves.clavePublica, RESPUESTA);
    expect(a.ct).not.toBe(b.ct);
    expect(a.epk.x).not.toBe(b.epk.x);
  });
});

describe('regenerar el enlace', () => {
  it('las respuestas de antes se siguen leyendo con el enlace nuevo', async () => {
    const { llaves, enlace } = await crearLlavesDeBoda();
    const antes = await sellar(llaves.clavePublica, RESPUESTA);

    const regenerado = await regenerarEnlace(llaves, enlace);
    const privada = await abrirLlaves(
      regenerado.llaves.clavePrivadaEnvuelta,
      regenerado.enlace.secreto,
    );

    expect(await abrirSobre(privada, antes)).toEqual(RESPUESTA);
    // La pública no cambia: los invitados siguen sellando igual.
    expect(regenerado.llaves.clavePublica).toEqual(llaves.clavePublica);
  });

  it('el enlace viejo deja de valer', async () => {
    const { llaves, enlace } = await crearLlavesDeBoda();
    const regenerado = await regenerarEnlace(llaves, enlace);

    expect(regenerado.enlace.id).not.toBe(enlace.id);
    expect(regenerado.llaves.idHash).not.toBe(await hashDeId(enlace.id));
    await expect(
      abrirLlaves(regenerado.llaves.clavePrivadaEnvuelta, enlace.secreto),
    ).rejects.toBeInstanceOf(ErrorDeCifrado);
  });

  it('con un enlace que no es el de esta boda no se regenera', async () => {
    const { llaves } = await crearLlavesDeBoda();
    const otra = await crearLlavesDeBoda();

    await expect(regenerarEnlace(llaves, otra.enlace)).rejects.toEqual(
      new ErrorDeCifrado('enlace-no-vale'),
    );
  });
});

describe('el enlace en la URL', () => {
  it('va y vuelve, con o sin #', async () => {
    const { enlace } = await crearLlavesDeBoda();
    const fragmento = enlaceATexto(enlace);

    expect(fragmento).toHaveLength(87);
    expect(textoAEnlace(fragmento)).toEqual(enlace);
    expect(textoAEnlace(`#${fragmento}`)).toEqual(enlace);
  });

  it('un fragmento con otra forma no es un enlace', () => {
    expect(textoAEnlace('')).toBeNull();
    expect(textoAEnlace('abc.def')).toBeNull();
    expect(textoAEnlace(`${'a'.repeat(43)}.${'b'.repeat(42)}`)).toBeNull();
    expect(textoAEnlace(`${'a'.repeat(43)}.${'b'.repeat(42)}+`)).toBeNull();
  });
});

describe('leerSobre', () => {
  it('acepta un sobre recién sellado', async () => {
    const { llaves } = await crearLlavesDeBoda();
    const sobre = await sellar(llaves.clavePublica, RESPUESTA);
    expect(leerSobre(JSON.parse(JSON.stringify(sobre)))).toEqual(sobre);
  });

  it('rechaza lo que no tiene la forma justa', async () => {
    const { llaves } = await crearLlavesDeBoda();
    const sobre = await sellar(llaves.clavePublica, RESPUESTA);

    expect(leerSobre(null)).toBeNull();
    expect(leerSobre({ ...sobre, version: 2 })).toBeNull();
    expect(leerSobre({ ...sobre, iv: 'corto' })).toBeNull();
    expect(leerSobre({ ...sobre, ct: 'no/es+base64url' })).toBeNull();
    expect(leerSobre({ ...sobre, ct: 'A'.repeat(50_000) })).toBeNull();
    expect(leerSobre({ ...sobre, epk: { ...sobre.epk, crv: 'P-384' } })).toBeNull();
    // Una clave con su parte privada no es un sobre: alguien se equivocó al montarlo.
    expect(leerSobre({ ...sobre, epk: { ...sobre.epk, d: 'secreto' } })).toBeNull();
  });

  it('se queda solo con los campos que conoce', async () => {
    const { llaves } = await crearLlavesDeBoda();
    const sobre = await sellar(llaves.clavePublica, RESPUESTA);
    expect(leerSobre({ ...sobre, extra: 'campo' })).toEqual(sobre);
  });
});
