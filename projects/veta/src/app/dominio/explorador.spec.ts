import { describe, expect, it } from 'vitest';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';

import {
  CON_RESPUESTA,
  NO,
  SI,
  SIN_FILTROS,
  SIN_RESPUESTA,
  alternar,
  atajo,
  construirTabla,
  facetas,
  filtrar,
  ordenar,
  resumir,
  rolesDe,
  type Filtros,
} from './explorador';
import type { RespuestaAbierta } from './respuestas';

/**
 * Lo que los novios necesitan de sus respuestas: nombres detrás de cada
 * número, y poder cruzar cualquier pregunta con cualquier otra.
 */

function pregunta(
  id: string,
  type: Pregunta['type'],
  label: string,
  extra: Partial<Pregunta> = {},
): Pregunta {
  return {
    id,
    label,
    helpText: '',
    type,
    options: [],
    required: false,
    visibleIf: null,
    order: 0,
    ...extra,
  };
}

const PREGUNTAS: Pregunta[] = [
  pregunta('q1', 'text', 'Nombre y apellidos', { order: 1 }),
  pregunta('q2', 'boolean', '¿Vendrás a la boda?', { order: 2, mapsTo: 'rsvpStatus' }),
  pregunta('q3', 'select', 'Menú', {
    order: 3,
    mapsTo: 'menu',
    options: [
      { value: 'normal', label: 'Normal' },
      { value: 'vegano', label: 'Vegano' },
    ],
  }),
  pregunta('q4', 'textarea', 'Alergias e intolerancias', { order: 4, mapsTo: 'allergies' }),
  pregunta('q5', 'boolean', '¿Necesitas autobús?', { order: 5, mapsTo: 'needsTransport' }),
  pregunta('q6', 'text', '¿Qué canción no puede faltar?', { order: 6 }),
];

const TEXTOS = { si: 'Sí', no: 'No', recibida: 'Recibida' };
const DE_FILTRO = { sinRespuesta: 'Sin contestar', conRespuesta: 'Lo han contestado' };

let n = 0;
function respuesta(respuestas: Record<string, unknown>, hora = ++n): RespuestaAbierta {
  return { id: `r${hora}`, recibida: new Date(Date.UTC(2026, 11, 1, hora)), respuestas };
}

const ABIERTAS = [
  respuesta({ q1: 'Lucía Gómez', q2: true, q3: 'vegano', q4: 'Frutos secos', q5: true }),
  respuesta({ q1: 'José Pérez', q2: true, q3: 'normal', q5: false, q6: 'Bailando' }),
  respuesta({ q1: 'Marta Ruiz', q2: false }),
  respuesta({ q1: 'Ana López', q2: true, q3: 'normal', q5: true }),
];

const tabla = () => construirTabla(PREGUNTAS, ABIERTAS, TEXTOS);
const con = (seleccion: Filtros['seleccion'], texto = ''): Filtros => ({
  ...SIN_FILTROS,
  seleccion,
  texto,
});

describe('rolesDe', () => {
  it('reconoce las preguntas de fábrica por su campo', () => {
    const r = rolesDe(PREGUNTAS);
    expect(r.get('q1')).toBe('nombre');
    expect(r.get('q2')).toBe('asistencia');
    expect(r.get('q3')).toBe('menu');
    expect(r.get('q4')).toBe('alergias');
    expect(r.get('q5')).toBe('autobus');
    expect(r.get('q6')).toBeUndefined();
  });

  it('sin campo, por la etiqueta; y el nombre es la primera de texto', () => {
    const r = rolesDe([
      pregunta('a', 'text', '¿Cómo te llamas?', { order: 1 }),
      pregunta('b', 'boolean', '¿Asistirás?', { order: 2 }),
      pregunta('c', 'boolean', '¿Quieres bus de vuelta?', { order: 3 }),
    ]);
    expect(r.get('a')).toBe('nombre');
    expect(r.get('b')).toBe('asistencia');
    expect(r.get('c')).toBe('autobus');
  });
});

describe('construirTabla', () => {
  it('cada respuesta tiene su nombre, si viene y lo legible de cada pregunta', () => {
    const [lucia, , marta] = tabla().filas;
    expect(lucia?.nombre).toBe('Lucía Gómez');
    expect(lucia?.asiste).toBe(true);
    expect(lucia?.textos['q3']).toBe('Vegano');
    expect(marta?.asiste).toBe(false);
    // Marta no viene: el menú no le toca, no cuenta como «sin contestar».
    expect(marta?.valores['q3']).toEqual([]);
  });

  it('quien contesta dos veces cuenta una, la última', () => {
    const t = construirTabla(
      PREGUNTAS,
      [
        respuesta({ q1: 'Pablo Sanz', q2: false }, 1),
        respuesta({ q1: '  pablo  sanz ', q2: true }, 9),
      ],
      TEXTOS,
    );
    expect(t.filas.map((f) => f.repeticiones)).toEqual([2, 2]);
    expect(filtrar(t.filas, SIN_FILTROS).map((f) => f.asiste)).toEqual([true]);
    expect(filtrar(t.filas, { ...SIN_FILTROS, soloUltima: false })).toHaveLength(2);
  });
});

describe('filtrar', () => {
  it('cruza preguntas: vienen y necesitan autobús', () => {
    const filas = filtrar(tabla().filas, con({ q2: [SI], q5: [SI] }));
    expect(filas.map((f) => f.nombre)).toEqual(['Lucía Gómez', 'Ana López']);
  });

  it('dentro de una pregunta vale cualquiera de las elegidas', () => {
    const filas = filtrar(tabla().filas, con({ q3: ['normal', 'vegano'] }));
    expect(filas).toHaveLength(3);
  });

  it('las de texto se filtran por si las han contestado', () => {
    const filas = filtrar(tabla().filas, con({ q4: [CON_RESPUESTA] }));
    expect(filas.map((f) => f.nombre)).toEqual(['Lucía Gómez']);
  });

  it('el buscador mira todas las respuestas y no distingue tildes', () => {
    expect(filtrar(tabla().filas, con({}, 'jose')).map((f) => f.nombre)).toEqual(['José Pérez']);
    expect(filtrar(tabla().filas, con({}, 'frutos')).map((f) => f.nombre)).toEqual(['Lucía Gómez']);
    expect(filtrar(tabla().filas, con({}, 'vegano gomez'))).toHaveLength(1);
  });
});

describe('facetas', () => {
  it('cuentan con los demás filtros, no con el suyo', () => {
    const t = tabla();
    const menu = t.porRol.menu;
    if (!menu) throw new Error('sin menú');
    const f = facetas(menu, t.filas, con({ q3: ['vegano'], q2: [SI] }), DE_FILTRO);
    expect(f.map((x) => [x.valor, x.n, x.elegida])).toEqual([
      ['normal', 2, false],
      ['vegano', 1, true],
    ]);
  });

  it('«sin contestar» cuenta solo a quien viene y se lo saltó', () => {
    const t = construirTabla(
      PREGUNTAS,
      [...ABIERTAS, respuesta({ q1: 'Sin menú', q2: true, q3: 'normal' })].map((a) =>
        a.respuestas['q1'] === 'Sin menú' ? { ...a, respuestas: { q1: 'Sin menú', q2: true } } : a,
      ),
      TEXTOS,
    );
    const menu = t.porRol.menu;
    if (!menu) throw new Error('sin menú');
    const f = facetas(menu, t.filas, SIN_FILTROS, DE_FILTRO);
    expect(f.at(-1)).toMatchObject({ valor: SIN_RESPUESTA, n: 1 });
  });
});

describe('alternar y atajo', () => {
  it('alternar pone y quita un valor', () => {
    const una = alternar(SIN_FILTROS, 'q3', 'vegano');
    expect(una.seleccion['q3']).toEqual(['vegano']);
    expect(alternar(una, 'q3', 'vegano').seleccion['q3']).toEqual([]);
  });

  it('un atajo pulsado dos veces se quita', () => {
    const puesto = atajo(SIN_FILTROS, 'q2', [SI]);
    expect(puesto.seleccion['q2']).toEqual([SI]);
    expect(atajo(puesto, 'q2', [SI]).seleccion['q2']).toEqual([]);
    expect(atajo(puesto, 'q2', [NO]).seleccion['q2']).toEqual([NO]);
  });
});

describe('ordenar y resumir', () => {
  it('por nombre, sin importar tildes', () => {
    expect(ordenar(tabla().filas, 'nombre').map((f) => f.nombre)).toEqual([
      'Ana López',
      'José Pérez',
      'Lucía Gómez',
      'Marta Ruiz',
    ]);
  });

  it('el resumen dice quién eligió cada cosa', () => {
    const t = tabla();
    const menu = resumir(t.columnas, t.filas).find((r) => r.columna.rol === 'menu');
    if (menu?.clase !== 'opciones') throw new Error('sin menú');
    expect(menu.opciones.map((o) => [o.etiqueta, o.filas.map((f) => f.nombre)])).toEqual([
      ['Normal', ['Ana López', 'José Pérez']],
      ['Vegano', ['Lucía Gómez']],
    ]);
    expect(menu.sinContestar).toEqual([]);
  });
});
