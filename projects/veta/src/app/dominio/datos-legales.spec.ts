import { describe, expect, it } from 'vitest';

import { legalesCompletos } from './datos-legales';

const COMPLETOS = {
  titular: 'Veta Estudio Creativo',
  nif: 'B00000000',
  domicilio: 'Calle Falsa 1, Sevilla',
  correo: 'hola@ejemplo.com',
  conservacion: 'hasta un año después de la boda',
};

describe('legalesCompletos', () => {
  it('con todos los datos, sí; con uno vacío, ni enlace ni página', () => {
    expect(legalesCompletos(COMPLETOS)).toBe(true);
    expect(legalesCompletos({ ...COMPLETOS, nif: '  ' })).toBe(false);
  });
});
