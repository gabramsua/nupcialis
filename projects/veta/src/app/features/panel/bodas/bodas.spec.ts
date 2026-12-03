import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';
import { abrirDialogosEnPruebas } from '@nupcialis/features/panel/invitados/dobles.testing';

import {
  PUERTA_BODAS,
  crearPuertaBodasEnMemoria,
  type BodaGuardada,
  type Lugar,
} from '../../../core/bodas/bodas-gateway';
import { PantallaBodas } from './bodas';
import { BodasStore } from './bodas.store';

/**
 * El listado de bodas y el popup de alta.
 *
 * Lo que se vigila es el camino de Carmen: dar de alta con cuatro datos y que
 * el subdominio se proponga solo, añadir una hacienda sin salir del popup,
 * encontrar la boda filtrando, y que borrar exija escribir su dirección.
 */

beforeAll(abrirDialogosEnPruebas);

const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

const LUGARES: readonly Lugar[] = [
  { id: 'h1', tipo: 'hacienda', nombre: 'Hacienda San Rafael' },
  { id: 'i1', tipo: 'iglesia', nombre: 'Iglesia del Salvador' },
];

function boda(parcial: Partial<BodaGuardada> & { id: string; slug: string }): BodaGuardada {
  return {
    novio: 'Juan',
    novia: 'María',
    fecha: '2027-04-17',
    lanzamiento: null,
    haciendaId: null,
    iglesiaId: null,
    status: 'draft',
    infoCompleta: false,
    confirmacionVisible: true,
    respuestasActivadas: false,
    ...parcial,
  };
}

function esperar(): Promise<void> {
  return new Promise((listo) => setTimeout(listo, 0));
}

async function montar(bodas: readonly BodaGuardada[] = []) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { veta: VETA } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [
      provideRouter([]),
      provideIconSprite('panel'),
      { provide: PUERTA_BODAS, useValue: crearPuertaBodasEnMemoria(bodas, LUGARES) },
      BodasStore,
    ],
  });

  const fixture = TestBed.createComponent(PantallaBodas);
  const raiz = fixture.nativeElement as HTMLElement;
  const refrescar = async () => {
    for (let i = 0; i < 3; i++) {
      await esperar();
      fixture.detectChanges();
    }
  };
  await refrescar();

  const dialogo = () => raiz.querySelector('dialog[open]') as HTMLElement | null;

  return {
    raiz,
    dialogo,
    texto: () => raiz.textContent?.replace(/\s+/g, ' ') ?? '',
    parejas: () =>
      [...raiz.querySelectorAll('.veta-bodas__nombres')].map((n) => n.textContent?.trim()),
    async pulsar(texto: string, dentro: ParentNode = raiz) {
      const boton = [...dentro.querySelectorAll('button')].find((b) =>
        b.textContent?.includes(texto),
      );
      if (!boton) throw new Error(`No hay botón «${texto}»`);
      boton.click();
      await refrescar();
    },
    async escribir(campo: HTMLInputElement | HTMLSelectElement, valor: string, evento = 'input') {
      campo.value = valor;
      campo.dispatchEvent(new Event(evento));
      await refrescar();
    },
    campo(nombre: string) {
      return dialogo()!.querySelector(`[formcontrolname="${nombre}"]`) as HTMLInputElement;
    },
    async enviar() {
      dialogo()!.querySelector('form')!.dispatchEvent(new Event('submit'));
      await refrescar();
    },
  };
}

describe('el alta de una boda', () => {
  it('con los nombres se propone el subdominio y se crea en borrador', async () => {
    const p = await montar();
    await p.pulsar('Nueva boda');

    await p.escribir(p.campo('novio'), 'José Manuel');
    await p.escribir(p.campo('novia'), 'Lucía');
    expect(p.campo('slug').value).toBe('joseylucia');

    await p.escribir(p.campo('fecha'), '2027-05-08');
    await p.enviar();

    expect(p.dialogo()).toBeNull();
    expect(p.parejas()).toEqual(['José Manuel y Lucía']);
    expect(p.texto()).toContain('Borrador');
    expect(p.texto()).toContain('Falta info');
  });

  it('el subdominio deja de seguir a los nombres en cuanto se toca', async () => {
    const p = await montar();
    await p.pulsar('Nueva boda');
    await p.escribir(p.campo('novio'), 'Juan');
    await p.escribir(p.campo('slug'), 'boda-juan');
    await p.escribir(p.campo('novia'), 'María');

    expect(p.campo('slug').value).toBe('boda-juan');
  });

  it('sin nombres o sin fecha no se crea, y lo dice junto al campo', async () => {
    const p = await montar();
    await p.pulsar('Nueva boda');
    await p.enviar();

    expect(p.dialogo()).not.toBeNull();
    expect(p.dialogo()!.textContent).toContain('Hace falta para dar de alta la boda.');
    expect(p.parejas()).toEqual([]);
  });

  it('un subdominio ocupado se dice en su campo y no cierra el popup', async () => {
    const p = await montar([boda({ id: 'b1', slug: 'juanymaria' })]);
    await p.pulsar('Nueva boda');
    await p.escribir(p.campo('novio'), 'Juan');
    await p.escribir(p.campo('novia'), 'María');
    await p.escribir(p.campo('fecha'), '2027-06-01');
    await p.enviar();

    expect(p.dialogo()!.textContent).toContain('Ya hay otra boda con esa dirección.');
  });

  it('la hacienda se busca escribiendo, sin tildes, y se elige', async () => {
    const p = await montar();
    await p.pulsar('Nueva boda');
    const campo = p.dialogo()!.querySelector('#veta-alta-hacienda') as HTMLInputElement;
    await p.escribir(campo, 'rafael');

    const opciones = [...p.dialogo()!.querySelectorAll('[role="option"]')].map((o) =>
      o.textContent?.trim(),
    );
    expect(opciones[0]).toBe('Hacienda San Rafael');
    (p.dialogo()!.querySelector('[role="option"]') as HTMLElement).click();
    await p.escribir(p.campo('novio'), 'Juan');

    expect((p.dialogo()!.querySelector('#veta-alta-hacienda') as HTMLInputElement).value).toBe(
      'Hacienda San Rafael',
    );
  });

  it('una hacienda que no está se añade sin salir del popup y queda elegida', async () => {
    const p = await montar();
    await p.pulsar('Nueva boda');
    const campo = p.dialogo()!.querySelector('#veta-alta-hacienda') as HTMLInputElement;
    await p.escribir(campo, 'Cortijo El Esparragal');

    const crear = [...p.dialogo()!.querySelectorAll('[role="option"]')].find((o) =>
      o.textContent?.includes('Añadir «Cortijo El Esparragal»'),
    ) as HTMLElement;
    crear.click();
    await p.escribir(p.campo('novio'), 'Juan');

    expect((p.dialogo()!.querySelector('#veta-alta-hacienda') as HTMLInputElement).value).toBe(
      'Cortijo El Esparragal',
    );
  });

  it('primero la iglesia y luego la hacienda', async () => {
    const p = await montar();
    await p.pulsar('Nueva boda');
    const campos = [...p.dialogo()!.querySelectorAll('.veta-alta__lugar input')].map((c) => c.id);
    expect(campos).toEqual(['veta-alta-iglesia', 'veta-alta-hacienda']);
  });

  it('la papelera borra la hacienda del catálogo tras confirmar, y avisa de quién la usa', async () => {
    const p = await montar([
      boda({ id: 'b1', slug: 'pabloyana', novio: 'Pablo', novia: 'Ana', haciendaId: 'h1' }),
    ]);
    await p.pulsar('Nueva boda');
    const campo = p.dialogo()!.querySelector('#veta-alta-hacienda') as HTMLInputElement;
    await p.escribir(campo, 'rafael');
    (p.dialogo()!.querySelector('[role="option"]') as HTMLElement).click();
    await p.escribir(p.campo('novio'), 'Juan');

    const papelera = p
      .dialogo()!
      .querySelector('[aria-label="Borrar Hacienda San Rafael del catálogo"]') as HTMLButtonElement;
    papelera.click();
    await p.escribir(p.campo('novio'), 'Juan');
    const confirmar = [...p.raiz.querySelectorAll('dialog[open]')].at(-1) as HTMLElement;
    expect(confirmar.textContent).toContain('¿Borrar Hacienda San Rafael?');
    expect(confirmar.textContent).toContain('Pablo y Ana');

    await p.pulsar('Borrar del catálogo', confirmar);
    expect(p.raiz.querySelectorAll('dialog[open]')).toHaveLength(1);
    await p.escribir(campo, 'rafael');
    const opciones = [...p.dialogo()!.querySelectorAll('[role="option"]')].map((o) =>
      o.textContent?.trim(),
    );
    expect(opciones).not.toContain('Hacienda San Rafael');
  });

  it('el lanzamiento se propone cuatro meses antes de la boda', async () => {
    const p = await montar();
    await p.pulsar('Nueva boda');
    const anio = new Date().getFullYear() + 2;
    await p.escribir(p.campo('fecha'), `${anio}-07-31`);
    expect(p.campo('lanzamiento').value).toBe(`${anio}-03-31`);
  });

  it('si Carmen toca el lanzamiento, deja de seguir a la fecha', async () => {
    const p = await montar();
    await p.pulsar('Nueva boda');
    const anio = new Date().getFullYear() + 2;
    await p.escribir(p.campo('lanzamiento'), `${anio}-01-10`);
    await p.escribir(p.campo('fecha'), `${anio}-07-31`);
    expect(p.campo('lanzamiento').value).toBe(`${anio}-01-10`);
  });
});

describe('el listado', () => {
  const BODAS = [
    boda({ id: 'b1', slug: 'pabloyana', novio: 'Pablo', novia: 'Ana', haciendaId: 'h1' }),
    boda({
      id: 'b2',
      slug: 'luisycarmen',
      novio: 'Luis',
      novia: 'Carmen',
      fecha: '2027-09-25',
      iglesiaId: 'i1',
      infoCompleta: true,
    }),
  ];

  it('abre con las vigentes (borrador y publicadas); las archivadas, eligiéndolas', async () => {
    const p = await montar([
      ...BODAS,
      boda({ id: 'b9', slug: 'viejos', novio: 'Antonio', novia: 'Rosa', status: 'archived' }),
    ]);
    const estado = p.raiz.querySelector('select[aria-label="Estado"]') as HTMLSelectElement;
    expect(estado.selectedOptions[0]?.textContent?.trim()).toBe('En borrador y publicadas');
    // Segunda de la lista, detrás de «Todos».
    expect([...estado.options].slice(0, 2).map((o) => o.value)).toEqual(['', 'vigentes']);
    expect(p.parejas()).not.toContain('Antonio y Rosa');
    // Abrir así no es un filtro que quitar.
    expect(p.texto()).not.toContain('Quitar filtros');

    await p.escribir(estado, '', 'change');
    expect(p.parejas()).toContain('Antonio y Rosa');
  });

  it('busca sin tildes y dice cuántas salen', async () => {
    const p = await montar(BODAS);
    const buscar = p.raiz.querySelector('input[type="search"]') as HTMLInputElement;
    await p.escribir(buscar, 'rafael');

    expect(p.parejas()).toEqual(['Pablo y Ana']);
    expect(p.texto()).toContain('1 de 2 bodas');
  });

  it('agrupa por iglesia, con las civiles al final', async () => {
    const p = await montar(BODAS);
    const agrupar = [...p.raiz.querySelectorAll('select')].at(-1) as HTMLSelectElement;
    await p.escribir(agrupar, 'iglesia', 'change');

    const grupos = [...p.raiz.querySelectorAll('.veta-bodas__grupo h2')].map((h) =>
      h.textContent?.replace(/\s+/g, ' ').trim(),
    );
    expect(grupos).toEqual(['Iglesia del Salvador (1)', 'Civil (1)']);
  });

  it('borrar exige escribir la dirección de la boda', async () => {
    const p = await montar(BODAS);
    const primera = p.raiz.querySelector('.veta-bodas__tarjeta')!;
    await p.pulsar('Borrar', primera);

    const confirmar = [...p.dialogo()!.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Borrar para siempre'),
    )!;
    expect(confirmar.disabled).toBe(true);

    await p.escribir(p.dialogo()!.querySelector('input') as HTMLInputElement, 'pabloyana');
    await p.pulsar('Borrar para siempre', p.dialogo()!);

    expect(p.parejas()).toEqual(['Luis y Carmen']);
  });

  it('cambiar la dirección de una boda creada pide confirmación y explica qué se rompe', async () => {
    const p = await montar(BODAS);
    const tarjeta = () =>
      [...p.raiz.querySelectorAll('.veta-bodas__tarjeta')].find((t) =>
        t.textContent?.includes('Pablo'),
      )!;
    await p.pulsar('Editar', tarjeta());
    await p.escribir(p.campo('slug'), 'pabloyana2027');
    await p.enviar();

    expect(p.texto()).toContain('¿Cambiar la dirección de la web?');
    expect(p.texto()).toContain('pabloyana2027');
    // Sin confirmar, no se ha guardado.
    expect(TestBed.inject(BodasStore).guardada('b1')?.slug).toBe('pabloyana');

    const modal = [...p.raiz.querySelectorAll('dialog[open]')].at(-1) as HTMLElement;
    await p.pulsar('Sí, cambiar la dirección', modal);
    expect(TestBed.inject(BodasStore).guardada('b1')?.slug).toBe('pabloyana2027');
  });

  it('editar sin tocar la dirección guarda sin preguntar', async () => {
    const p = await montar(BODAS);
    const tarjeta = [...p.raiz.querySelectorAll('.veta-bodas__tarjeta')].find((t) =>
      t.textContent?.includes('Pablo'),
    )!;
    await p.pulsar('Editar', tarjeta);
    await p.escribir(p.campo('novio'), 'Pablo José');
    await p.enviar();
    expect(p.texto()).not.toContain('¿Cambiar la dirección de la web?');
    expect(TestBed.inject(BodasStore).guardada('b1')?.novio).toBe('Pablo José');
  });

  it('cada boda lleva a revisarla: la web si está publicada, la vista previa si no', async () => {
    const p = await montar([
      boda({ id: 'b1', slug: 'pabloyana', novio: 'Pablo', novia: 'Ana', status: 'active' }),
      boda({ id: 'b2', slug: 'luisycarmen', novio: 'Luis', novia: 'Carmen' }),
    ]);
    const [publicada, borrador] = [...p.raiz.querySelectorAll('.veta-bodas__tarjeta')];
    const web = [...publicada!.querySelectorAll('a')].find((a) =>
      a.textContent?.includes('Ver la web'),
    );
    expect(web?.getAttribute('href')).toBe(`${location.protocol}//pabloyana.${location.host}`);
    expect(web?.getAttribute('target')).toBe('_blank');
    const previa = [...borrador!.querySelectorAll('a')].find((a) =>
      a.textContent?.includes('Vista previa'),
    );
    expect(previa?.getAttribute('href')).toBe('/webs/bodas/b2?previa=1');
  });
});
