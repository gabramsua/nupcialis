import { describe, expect, it } from 'vitest';

import { enlaceDeActivacion, webDeLaBoda } from './enlaces';

describe('las direcciones de los novios', () => {
  it('la web de la boda es el host del panel con el slug delante', () => {
    expect(webDeLaBoda('https:', 'vetabodas.com', 'juanymaria')).toBe(
      'https://juanymaria.vetabodas.com',
    );
    expect(webDeLaBoda('http:', 'localhost:4300', 'juanymaria')).toBe(
      'http://juanymaria.localhost:4300',
    );
  });

  it('el código de activación va detrás del #, que no llega al servidor', () => {
    const enlace = enlaceDeActivacion('https:', 'vetabodas.com', 'juanymaria', 'abc');
    expect(enlace).toBe('https://juanymaria.vetabodas.com/activar#abc');
    expect(new URL(enlace).pathname).toBe('/activar');
    expect(new URL(enlace).search).toBe('');
  });
});
