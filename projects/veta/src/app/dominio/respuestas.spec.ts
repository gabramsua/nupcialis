import { describe, expect, it } from 'vitest';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';

import {
  contenidoNuevo,
  fechaHora,
  hojaDeRespuestas,
  leerContenido,
  resumenes,
  valorLegible,
  type RespuestaAbierta,
} from './respuestas';

const textos = { si: 'Sí', no: 'No', recibida: 'Recibida' };

function pregunta(p: Partial<Pregunta> & Pick<Pregunta, 'id' | 'type'>): Pregunta {
  return {
    label: p.id,
    helpText: '',
    options: [],
    required: false,
    visibleIf: null,
    order: 0,
    ...p,
  };
}

const nombre = pregunta({ id: 'nombre', type: 'text', label: 'Nombre', order: 1 });
const viene = pregunta({ id: 'viene', type: 'boolean', label: '¿Vienes?', order: 2 });
const menu = pregunta({
  id: 'menu',
  type: 'radio',
  label: 'Menú',
  order: 3,
  options: [
    { value: 'carne', label: 'Carne' },
    { value: 'pescado', label: 'Pescado' },
  ],
});
const alergias = pregunta({
  id: 'alergias',
  type: 'checkbox',
  label: 'Alergias',
  order: 4,
  options: [
    { value: 'gluten', label: 'Gluten' },
    { value: 'lactosa', label: 'Lactosa' },
  ],
});
const cuantos = pregunta({ id: 'cuantos', type: 'number', label: '¿Cuántos?', order: 5 });
const nadie = pregunta({ id: 'nadie', type: 'text', label: 'Sin contestar', order: 6 });
const preguntas = [cuantos, alergias, menu, viene, nombre, nadie];

const abiertas: RespuestaAbierta[] = [
  {
    id: 'a',
    recibida: new Date('2026-04-01T10:30:00Z'),
    respuestas: {
      nombre: 'Ana',
      viene: true,
      menu: 'carne',
      alergias: ['gluten', 'lactosa'],
      cuantos: 2,
    },
  },
  {
    id: 'b',
    recibida: null,
    respuestas: { nombre: 'Luis', viene: false, cuantos: '1' },
  },
];

describe('el contenido del sobre', () => {
  it('se lee lo que se escribe', () => {
    const c = contenidoNuevo({ nombre: 'Ana' }, new Date('2026-01-01T00:00:00Z'));
    expect(leerContenido(JSON.parse(JSON.stringify(c)))).toEqual(c);
  });

  it('lo que no conoce no se lee', () => {
    expect(leerContenido(null)).toBeNull();
    expect(leerContenido({ v: 2, respuestas: {} })).toBeNull();
    expect(leerContenido({ v: 1, respuestas: [] })).toBeNull();
  });
});

describe('valorLegible', () => {
  it('pone etiquetas y no códigos', () => {
    expect(valorLegible(menu, 'pescado', textos)).toBe('Pescado');
    expect(valorLegible(alergias, ['lactosa', 'gluten'], textos)).toBe('Lactosa, Gluten');
    expect(valorLegible(viene, true, textos)).toBe('Sí');
    expect(valorLegible(viene, false, textos)).toBe('No');
    expect(valorLegible(cuantos, '3', textos)).toBe(3);
    expect(valorLegible(nombre, undefined, textos)).toBeNull();
    expect(valorLegible(alergias, [], textos)).toBeNull();
  });
});

describe('hojaDeRespuestas', () => {
  it('una fila por respuesta y una columna por pregunta contestada, en orden', () => {
    const hoja = hojaDeRespuestas(preguntas, abiertas, textos, 'Respuestas');
    expect(hoja.columnas.map((c) => c.titulo)).toEqual([
      'Recibida',
      'Nombre',
      '¿Vienes?',
      'Menú',
      'Alergias',
      '¿Cuántos?',
    ]);
    expect(hoja.filas).toEqual([
      ['12:30 01/04/2026', 'Ana', 'Sí', 'Carne', 'Gluten, Lactosa', 2],
      [null, 'Luis', 'No', null, null, 1],
    ]);
  });
});

describe('resumenes', () => {
  it('cuenta opciones, suma números y junta textos', () => {
    const r = resumenes(preguntas, abiertas, textos);
    expect(r.map((x) => x.pregunta.id)).toEqual(['nombre', 'viene', 'menu', 'alergias', 'cuantos']);
    expect(r[0]).toMatchObject({ tipo: 'textos', valores: ['Ana', 'Luis'] });
    expect(r[1]).toMatchObject({
      tipo: 'opciones',
      cuentas: [
        { etiqueta: 'Sí', n: 1 },
        { etiqueta: 'No', n: 1 },
      ],
    });
    expect(r[3]).toMatchObject({
      cuentas: [
        { etiqueta: 'Gluten', n: 1 },
        { etiqueta: 'Lactosa', n: 1 },
      ],
    });
    expect(r[4]).toMatchObject({ tipo: 'suma', total: 3, n: 2 });
  });
});

describe('fechaHora', () => {
  it('en la hora de Madrid', () => {
    expect(fechaHora(new Date('2026-08-01T22:15:00Z'))).toBe('00:15 02/08/2026');
  });
});
