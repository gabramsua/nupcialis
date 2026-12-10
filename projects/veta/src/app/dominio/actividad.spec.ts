import { describe, expect, it } from 'vitest';

import {
  SIN_FILTRO_DE_ACTIVIDAD,
  agrupar,
  cambioVacio,
  filtrarActividad,
  operacionesDeBoda,
  type EntradaDeActividad,
} from './actividad';

/** Qué cuenta el registro de cada cambio de una boda, y cómo se agrupa. */

const BODA = {
  status: 'draft',
  slug: 'juanymaria',
  couple: { partnerA: 'Juan', partnerB: 'María' },
  theme: { templateId: 'clasica', palette: null, fonts: null, heroImageUrl: null },
  veta: {
    infoCompleta: false,
    textos: { portada: { html: '' }, iglesia: { html: '' } },
    venueId: 'h1',
  },
  content: { sections: [{ key: 'rsvp', visible: true }] },
  updatedAt: 1,
};

const tipos = (antes: object | undefined, despues: object | undefined) =>
  operacionesDeBoda(antes as never, despues as never).map((o) => o.tipo);

describe('operacionesDeBoda', () => {
  it('crear y borrar', () => {
    expect(tipos(undefined, BODA)).toEqual(['bodaCreada']);
    expect(tipos(BODA, undefined)).toEqual(['bodaBorrada']);
  });

  it('los cambios de estado, con su nombre', () => {
    expect(tipos(BODA, { ...BODA, status: 'active' })).toEqual(['publicada']);
    expect(tipos({ ...BODA, status: 'active' }, BODA)).toEqual(['aBorrador']);
    expect(tipos(BODA, { ...BODA, status: 'archived' })).toEqual(['archivada']);
    expect(tipos({ ...BODA, status: 'archived' }, BODA)).toEqual(['reactivada']);
  });

  it('la plantilla, de cuál a cuál', () => {
    const [op] = operacionesDeBoda(BODA, {
      ...BODA,
      theme: { ...BODA.theme, templateId: 'acuarela' },
    });
    expect(op).toEqual({ tipo: 'plantilla', detalle: { antes: 'clasica', despues: 'acuarela' } });
  });

  it('editar los datos cambia novios y dirección a la vez: dos líneas', () => {
    const ops = tipos(BODA, {
      ...BODA,
      slug: 'juanymaria2027',
      couple: { partnerA: 'Juan', partnerB: 'Mar' },
    });
    expect(ops).toEqual(['direccion', 'datos']);
  });

  it('los textos dicen cuáles', () => {
    const despues = {
      ...BODA,
      veta: { ...BODA.veta, textos: { portada: { html: '<p>Hola</p>' }, iglesia: { html: '' } } },
    };
    expect(operacionesDeBoda(BODA, despues)).toEqual([
      { tipo: 'textos', detalle: { cuales: 'portada' } },
    ]);
  });

  it('lo que toca el guardado o el servidor no cuenta', () => {
    expect(tipos(BODA, { ...BODA, updatedAt: 2 })).toEqual([]);
    expect(tipos(BODA, { ...BODA, veta: { ...BODA.veta, imagenesUsadas: ['a'] } })).toEqual([]);
  });

  it('lo que no se reconoce sale como «otros cambios»', () => {
    expect(tipos(BODA, { ...BODA, campoNuevo: 1 })).toEqual(['otros']);
  });

  it('info completa y secciones', () => {
    expect(
      operacionesDeBoda(BODA, { ...BODA, veta: { ...BODA.veta, infoCompleta: true } }),
    ).toEqual([{ tipo: 'infoCompleta', detalle: { valor: 'si' } }]);
    expect(tipos(BODA, { ...BODA, content: { sections: [] } })).toEqual(['secciones']);
  });
});

describe('cambioVacio', () => {
  it('guardar sin cambiar nada no es una operación', () => {
    expect(cambioVacio({ nombre: 'A', updatedAt: 1 }, { nombre: 'A', updatedAt: 2 })).toBe(true);
    expect(cambioVacio({ nombre: 'A' }, { nombre: 'B' })).toBe(false);
    expect(cambioVacio(undefined, { nombre: 'A' })).toBe(false);
  });
});

function entrada(
  id: string,
  minuto: number,
  extra: Partial<EntradaDeActividad> = {},
): EntradaDeActividad {
  return {
    id,
    cuando: new Date(Date.UTC(2026, 11, 3, 10, minuto)),
    uid: 'carmen',
    email: 'carmen@veta.es',
    tipo: 'textos',
    detalle: { cuales: 'portada' },
    boda: { id: 'b1', nombre: 'Juan y María' },
    objeto: null,
    ...extra,
  };
}

describe('agrupar', () => {
  it('junta las seguidas iguales a menos de media hora', () => {
    const grupos = agrupar([entrada('3', 15), entrada('2', 9), entrada('1', 2)]);
    expect(grupos).toHaveLength(1);
    expect(grupos[0]?.veces).toBe(3);
    expect(grupos[0]?.hasta?.getUTCMinutes()).toBe(15);
    expect(grupos[0]?.desde?.getUTCMinutes()).toBe(2);
  });

  it('no junta si cambia la boda, la operación o pasa más de media hora', () => {
    expect(agrupar([entrada('2', 50), entrada('1', 2)])).toHaveLength(2);
    expect(
      agrupar([entrada('2', 5, { boda: { id: 'b2', nombre: 'Otra' } }), entrada('1', 2)]),
    ).toHaveLength(2);
    expect(
      agrupar([entrada('2', 5, { tipo: 'publicada', detalle: {} }), entrada('1', 2)]),
    ).toHaveLength(2);
  });
});

describe('filtrarActividad', () => {
  const todas = [
    entrada('1', 1),
    entrada('2', 2, { tipo: 'publicada', boda: { id: 'b2', nombre: 'Lucía y José' } }),
    entrada('3', 3, { email: 'gabriel@veta.es', boda: null, tipo: 'catalogo' }),
  ];

  it('por boda, tipo, persona y texto sin tildes', () => {
    expect(
      filtrarActividad(todas, { ...SIN_FILTRO_DE_ACTIVIDAD, bodaId: 'b2' }).map((e) => e.id),
    ).toEqual(['2']);
    expect(
      filtrarActividad(todas, { ...SIN_FILTRO_DE_ACTIVIDAD, tipo: 'catalogo' }).map((e) => e.id),
    ).toEqual(['3']);
    expect(
      filtrarActividad(todas, { ...SIN_FILTRO_DE_ACTIVIDAD, email: 'gabriel@veta.es' }),
    ).toHaveLength(1);
    expect(
      filtrarActividad(todas, { ...SIN_FILTRO_DE_ACTIVIDAD, texto: 'lucia' }).map((e) => e.id),
    ).toEqual(['2']);
  });

  it('por fechas, incluidas', () => {
    expect(
      filtrarActividad(todas, {
        ...SIN_FILTRO_DE_ACTIVIDAD,
        desde: '2026-12-03',
        hasta: '2026-12-03',
      }),
    ).toHaveLength(3);
    expect(
      filtrarActividad(todas, { ...SIN_FILTRO_DE_ACTIVIDAD, desde: '2026-12-04' }),
    ).toHaveLength(0);
  });
});
