import { describe, expect, it } from 'vitest';

import {
  FILTRO_INICIAL,
  filtroTocado,
  SIN_LUGAR,
  agruparBodas,
  filtrarBodas,
  ordenarPorFecha,
  proponerSlug,
  validarSlugVeta,
  type BodaDelListado,
} from './bodas';

/**
 * El listado de bodas.
 *
 * Lo que se vigila: que buscar no dependa de tildes ni del orden de las
 * palabras, que «sin hacienda» se pueda filtrar y vaya al final al agrupar, y
 * que el subdominio propuesto sea el que la gente dicta por teléfono.
 */

function boda(parcial: Partial<BodaDelListado> & { id: string }): BodaDelListado {
  return {
    slug: parcial.id,
    novio: 'Juan',
    novia: 'María',
    fecha: '2027-04-17',
    lanzamiento: null,
    haciendaId: null,
    haciendaNombre: null,
    iglesiaId: null,
    iglesiaNombre: null,
    status: 'draft',
    infoCompleta: false,
    ...parcial,
  };
}

const BODAS = [
  boda({
    id: 'a',
    novio: 'Álvaro',
    novia: 'Lucía',
    fecha: '2027-05-08',
    lanzamiento: '2027-03-01',
    haciendaId: 'h1',
    haciendaNombre: 'Hacienda San Rafael',
    iglesiaId: 'i1',
    iglesiaNombre: 'San Salvador',
    status: 'active',
    infoCompleta: true,
  }),
  boda({
    id: 'b',
    novio: 'Pablo',
    novia: 'Ana',
    fecha: '2027-04-17',
    haciendaId: 'h2',
    haciendaNombre: 'Cortijo El Esparragal',
  }),
  boda({ id: 'c', novio: 'Luis', novia: 'Carmen', fecha: '2027-09-25' }),
];

describe('filtrarBodas', () => {
  const ids = (f: Parameters<typeof filtrarBodas>[1]) => filtrarBodas(BODAS, f).map((b) => b.id);

  it('sin filtro, todas', () => {
    expect(ids({})).toEqual(['a', 'b', 'c']);
  });

  it('el texto no depende de tildes ni de mayúsculas', () => {
    expect(ids({ texto: 'alvaro' })).toEqual(['a']);
    expect(ids({ texto: 'LUCIA' })).toEqual(['a']);
  });

  it('todas las palabras, en cualquier campo y orden', () => {
    expect(ids({ texto: 'esparragal ana' })).toEqual(['b']);
    expect(ids({ texto: 'ana rafael' })).toEqual([]);
  });

  it('rango de fechas de boda, con los extremos dentro', () => {
    expect(ids({ fechaDesde: '2027-04-17', fechaHasta: '2027-05-08' })).toEqual(['a', 'b']);
  });

  it('con filtro de lanzamiento, las que no tienen fecha quedan fuera', () => {
    expect(ids({ lanzamientoDesde: '2027-01-01' })).toEqual(['a']);
  });

  it('hacienda, iglesia y «sin»', () => {
    expect(ids({ haciendaId: 'h2' })).toEqual(['b']);
    expect(ids({ haciendaId: SIN_LUGAR })).toEqual(['c']);
    expect(ids({ iglesiaId: SIN_LUGAR })).toEqual(['b', 'c']);
  });

  it('estado e info completa', () => {
    expect(ids({ status: 'draft' })).toEqual(['b', 'c']);
    expect(ids({ infoCompleta: true })).toEqual(['a']);
    expect(ids({ infoCompleta: false })).toEqual(['b', 'c']);
    expect(ids({ infoCompleta: null })).toEqual(['a', 'b', 'c']);
  });

  it('«vigentes»: en borrador y publicadas, sin las archivadas', () => {
    const conArchivada = [...BODAS, boda({ id: 'd', fecha: '2026-05-01', status: 'archived' })];
    const vigentes = filtrarBodas(conArchivada, { status: 'vigentes' }).map((b) => b.id);
    expect(vigentes).toEqual(['a', 'b', 'c']);
    expect(filtrarBodas(conArchivada, { status: null })).toHaveLength(4);
  });
});

describe('el filtro con el que abre el listado', () => {
  it('es el de las vigentes, y eso no cuenta como filtro que quitar', () => {
    expect(FILTRO_INICIAL).toEqual({ status: 'vigentes' });
    expect(filtroTocado(FILTRO_INICIAL)).toBe(false);
    expect(filtroTocado({ ...FILTRO_INICIAL, texto: '' })).toBe(false);
    expect(filtroTocado({ status: null })).toBe(true);
    expect(filtroTocado({ ...FILTRO_INICIAL, texto: 'ana' })).toBe(true);
  });
});

describe('el orden del listado', () => {
  it('por fecha de la boda, de la más cercana a la más lejana', () => {
    const orden = ordenarPorFecha([
      boda({ id: 'lejos', fecha: '2028-01-10' }),
      boda({ id: 'cerca', fecha: '2027-02-01' }),
      boda({ id: 'medio', fecha: '2027-07-15' }),
    ]).map((b) => b.id);
    expect(orden).toEqual(['cerca', 'medio', 'lejos']);
  });
});

describe('ordenarPorFecha', () => {
  it('la más próxima primero', () => {
    expect(ordenarPorFecha(BODAS).map((b) => b.id)).toEqual(['b', 'a', 'c']);
  });
});

describe('agruparBodas', () => {
  it('por hacienda, por nombre y «sin hacienda» al final', () => {
    const grupos = agruparBodas(BODAS, 'hacienda');
    expect(grupos.map((g) => [g.clave, g.nombre, g.bodas.map((b) => b.id)])).toEqual([
      ['h2', 'Cortijo El Esparragal', ['b']],
      ['h1', 'Hacienda San Rafael', ['a']],
      [SIN_LUGAR, null, ['c']],
    ]);
  });

  it('por iglesia: las civiles juntas al final, por fecha', () => {
    const grupos = agruparBodas(BODAS, 'iglesia');
    expect(grupos.map((g) => [g.clave, g.bodas.map((b) => b.id)])).toEqual([
      ['i1', ['a']],
      [SIN_LUGAR, ['b', 'c']],
    ]);
  });

  it('por info completa: primero lo que pide trabajo', () => {
    const grupos = agruparBodas(BODAS, 'infoCompleta');
    expect(grupos.map((g) => g.clave)).toEqual(['no', 'si']);
  });
});

describe('subdominio', () => {
  it('se propone con los nombres de pila, sin tildes ni guiones', () => {
    expect(proponerSlug('Juan', 'María')).toBe('juanymaria');
    expect(proponerSlug('José Manuel', 'Ana Belén')).toBe('joseyana');
    expect(proponerSlug('  ', 'Lucía')).toBe('lucia');
  });

  it('`webs` está reservado, además de los de Nupcialis', () => {
    expect(validarSlugVeta('webs')).toEqual({ ok: false, motivo: 'reservado' });
    expect(validarSlugVeta('admin')).toEqual({ ok: false, motivo: 'reservado' });
    expect(validarSlugVeta('juanymaria')).toEqual({ ok: true, slug: 'juanymaria' });
  });
});
