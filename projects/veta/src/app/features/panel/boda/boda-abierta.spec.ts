import { ApplicationRef, getDebugNode, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

import { BODA_ACTIVA } from '@nupcialis/core/boda-activa/boda-activa';
import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';
import { provideDoblesDelPanel } from '@nupcialis/features/dev/dobles-panel';
import { abrirDialogosEnPruebas } from '@nupcialis/features/panel/invitados/dobles.testing';
import { VARIANTE_PANEL } from '@nupcialis/features/panel/variante';
import { PersonasStore } from '@nupcialis/features/panel/personas/personas.store';
import {
  ALMACEN_FOTOS_PERSONAS,
  PUERTA_PERSONAS,
  type PuertaPersonas,
} from '@nupcialis/core/personas/personas-gateway';

import { PUERTA_BODAS, crearPuertaBodasEnMemoria } from '../../../core/bodas/bodas-gateway';
import { PUERTA_ACTIVACION } from '../../../core/confirmaciones/activacion-gateway';
import { PUERTA_AJUSTES, crearPuertaAjustesEnMemoria } from '../../../core/ajustes/ajustes-gateway';
import { PUERTA_WEB_BODA, PuertaWebBodaEnMemoria } from '../../../core/bodas/web-boda-gateway';
import { PUERTA_GALERIA, PuertaGaleriaEnMemoria } from '../../../core/galeria/galeria-gateway';
import { PUERTA_FUENTES, PuertaFuentesEnMemoria } from '../../../core/fuentes/fuentes-gateway';
import { PUERTA_PALETAS, crearPuertaPaletasEnMemoria } from '../../../core/paletas/paletas-gateway';
import { GaleriaStore } from '../../../core/galeria/galeria.store';
import { BodasStore } from '../bodas/bodas.store';
import { FuentesStore } from '../fuentes/fuentes.store';
import { TextosBodaStore } from './textos-boda.store';
import { WebBodaStore } from './web-boda.store';
import { OPCIONES_WEB } from '@nupcialis/features/public-site/secciones/opciones-web';
import { SUSTITUTOS_DE_SECCION } from '@nupcialis/features/public-site/secciones/sustitutos';
import { ConfirmarEnLinea } from '../../web/secciones/confirmar-en-linea';
import { OPCIONES_WEB_VETA } from '../../web/secciones/sustitutos-veta';
import { PreguntasStore } from '@nupcialis/features/panel/rsvp/preguntas.store';
import { BodaAbierta, SECCIONES_DETALLE, type SeccionDetalle } from './boda-abierta';
import { varianteVeta } from './variante-veta';

/**
 * El detalle de una boda de Veta con los módulos de Nupcialis dentro.
 *
 * Se monta sobre los dobles del panel de Nupcialis (los de su página de
 * muestra), sustituyendo los stores del componente por los de los dobles. Lo
 * que se vigila es que **cada sección se pinta dentro de Veta sin romper**: si
 * un módulo de Nupcialis empieza a pedir algo que Veta no provee, este test
 * falla aquí y no en la pantalla de Carmen. Y que la variante de Veta esconde
 * lo que no aplica.
 */

beforeAll(() => {
  abrirDialogosEnPruebas();
  // jsdom no lo tiene, y la vista previa de «La web» carga sus trozos al
  // entrar en pantalla (`@defer (on viewport)`). En un navegador sí existe.
  globalThis.IntersectionObserver ??= class {
    observe = (): void => undefined;
    unobserve = (): void => undefined;
    disconnect = (): void => undefined;
    takeRecords(): [] {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
});

const ES = JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>;
const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

const PERSONAS_VACIAS: PuertaPersonas = {
  async listar() {
    return { ok: true, personas: [] };
  },
  async guardar() {
    return { ok: true };
  },
  async borrar() {
    return { ok: true };
  },
  async reordenar() {
    return { ok: true };
  },
};

function esperar(): Promise<void> {
  return new Promise((listo) => setTimeout(listo, 0));
}

async function abrir(
  seccion: SeccionDetalle,
  extra = '',
  puertaBodas = crearPuertaBodasEnMemoria(),
) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { ...ES, veta: VETA } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [
      provideRouter([{ path: 'webs/bodas/:id', component: BodaAbierta }]),
      provideIconSprite('panel'),
      provideDoblesDelPanel('basic'),
      { provide: PUERTA_BODAS, useValue: puertaBodas },
      BodasStore,
      // Los dobles de Nupcialis no traen «personas importantes»; el editor de
      // secciones lo pide para su vista previa. En la app de Veta lo provee la ruta.
      { provide: PUERTA_PERSONAS, useValue: PERSONAS_VACIAS },
      {
        provide: ALMACEN_FOTOS_PERSONAS,
        useValue: { subir: async () => ({ path: '', url: '' }), borrar: async () => undefined },
      },
      PersonasStore,
      {
        provide: PUERTA_ACTIVACION,
        useValue: { crear: async () => ({ ok: false, fallo: 'error' }) },
      },
      { provide: PUERTA_GALERIA, useValue: new PuertaGaleriaEnMemoria() },
      { provide: PUERTA_WEB_BODA, useValue: new PuertaWebBodaEnMemoria() },
      { provide: PUERTA_AJUSTES, useValue: crearPuertaAjustesEnMemoria() },
      { provide: PUERTA_PALETAS, useValue: crearPuertaPaletasEnMemoria([]) },
      { provide: PUERTA_FUENTES, useValue: new PuertaFuentesEnMemoria() },
    ],
  });
  // Los stores de los dobles en lugar de los del componente (que hablan con
  // Firestore); la boda y la variante, las de Veta.
  TestBed.overrideComponent(BodaAbierta, {
    set: {
      providers: [
        { provide: BODA_ACTIVA, useValue: signal('muestra') },
        { provide: VARIANTE_PANEL, useFactory: () => varianteVeta('muestra') },
        GaleriaStore,
        WebBodaStore,
        TextosBodaStore,
        FuentesStore,
      ],
    },
  });

  const router = TestBed.inject(Router);
  const errores: unknown[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => errores.push(args);
  try {
    await router.navigateByUrl(`/webs/bodas/muestra?seccion=${seccion}${extra}`);
    await TestBed.inject(BodasStore).cargar();
    const fixture = TestBed.createComponent(BodaAbierta);
    for (let i = 0; i < 4; i++) {
      await esperar();
      fixture.detectChanges();
    }
    return { raiz: fixture.nativeElement as HTMLElement, errores };
  } finally {
    console.error = original;
  }
}

describe('el detalle de una boda de Veta', () => {
  for (const seccion of SECCIONES_DETALLE) {
    it(`la sección «${seccion}» se pinta sin errores`, async () => {
      const { raiz, errores } = await abrir(seccion);
      expect(errores).toEqual([]);
      const contenido = raiz.querySelector('.veta-boda__contenido');
      expect(contenido?.textContent?.trim().length).toBeGreaterThan(0);
      expect(raiz.querySelector('[aria-current="page"]')?.textContent).toContain(
        (VETA['boda'] as { seccion: Record<string, string> }).seccion[seccion],
      );
    });
  }

  it('en «Datos» no salen ni el acceso de invitados ni los acompañantes', async () => {
    const { raiz } = await abrir('datos');
    const texto = raiz.textContent ?? '';
    expect(texto).not.toContain('Cómo entran los invitados');
    expect(texto).not.toContain('Acompañantes');
  });

  it('en «Formulario» no hay enlace a las respuestas: solo las leen los novios', async () => {
    const { raiz } = await abrir('formulario');
    expect(raiz.querySelector('a[href*="respuestas"]')).toBeNull();
  });

  it('ofrece las acciones de su estado, a la derecha de «Vista previa»', async () => {
    const { raiz } = await abrir('datos');
    const textos = [...raiz.querySelectorAll('.veta-boda__derecha button')].map((b) =>
      b.textContent?.trim(),
    );
    // La boda de muestra de Nupcialis está publicada.
    expect(textos).toEqual(['Vista previa', 'Volver a borrador', 'Archivar']);
  });

  it('en «Formulario» no hay fecha límite, y sí una vista previa completa que no envía', async () => {
    const { raiz } = await abrir('formulario');
    expect(raiz.querySelector('#rsvp-limite')).toBeNull();
    const previa = raiz.querySelector<HTMLDetailsElement>('veta-formulario-previa details')!;
    expect(previa.open).toBe(false);
    expect(previa.querySelector('summary')?.textContent).toContain('Vista previa del formulario');
    previa.open = true;
    previa.dispatchEvent(new Event('toggle'));
    for (let i = 0; i < 6; i++) await esperar();
    TestBed.inject(ApplicationRef).tick();
    expect(previa.querySelector('veta-confirmar form')).not.toBeNull();
    // Completo: todas las preguntas activas, también las que dependen de otra.
    const activas = TestBed.inject(PreguntasStore)
      .preguntas()
      .filter((p) => p.enabled !== false);
    const pintadas = previa.querySelectorAll('veta-confirmar fieldset.cf__campo');
    expect(activas.some((p) => p.visibleIf)).toBe(true);
    expect(pintadas).toHaveLength(activas.length);
    // Sin avisos de vista previa ni de cifrado.
    expect(previa.querySelector('veta-confirmar [role="note"]')).toBeNull();
    expect(previa.textContent).not.toContain('cifrada');
  });

  it('las pestañas van en el orden que pidió Gabriel', async () => {
    const { raiz } = await abrir('datos');
    const pestanas = [...raiz.querySelectorAll('.veta-boda__seccion')].map((a) =>
      a.textContent?.trim(),
    );
    expect(pestanas).toEqual([
      'Datos de la boda',
      'Diseño',
      'La web',
      'Portada',
      'Acuarelas',
      'Programa',
      'Cómo llegar',
      'Autobuses',
      'Formulario',
      'Regalos',
      'Preguntas frecuentes',
    ]);
  });

  it('en «Datos» no está «Lugares»', async () => {
    const titulos = [...(await abrir('datos')).raiz.querySelectorAll('h3')].map((h) =>
      h.textContent?.trim(),
    );
    expect(titulos).not.toContain('Lugares');
  });

  it('en «Regalos» está la cuenta pero no la lista', async () => {
    const regalos = (await abrir('regalos')).raiz.textContent ?? '';
    expect(regalos).not.toContain('Vuestra lista');
  });

  it('«Vista previa» abre la web de la boda encima del panel, y se cierra', async () => {
    const { raiz } = await abrir('datos');
    const boton = [...raiz.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Vista previa'),
    )!;
    boton.click();
    for (let i = 0; i < 6; i++) await esperar();
    const dialogo = document.querySelector('veta-vista-previa [role="dialog"]');
    expect(dialogo).not.toBeNull();
    expect(dialogo?.querySelector('[inert]')).not.toBeNull();
    // Y desde ella, a PDF (el diálogo de imprimir del navegador).
    const pdf = [...(dialogo?.querySelectorAll('button') ?? [])].find((b) =>
      b.textContent?.includes('Exportar a PDF'),
    );
    expect(pdf).toBeDefined();
  });

  it('con `?previa` (desde el listado) abre ya la vista previa', async () => {
    await abrir('datos', '&previa=1');
    for (let i = 0; i < 6; i++) await esperar();
    expect(document.querySelector('veta-vista-previa [role="dialog"]')).not.toBeNull();
  });

  it('«Cómo llegar» tiene su texto con fuente y tamaño, como la portada', async () => {
    const { raiz } = await abrir('comoLlegar');
    const texto = raiz.textContent ?? '';
    expect(texto).toContain('Texto de «Cómo llegar»');
    const tamanos = [...raiz.querySelectorAll('veta-texto-boda select')];
    // Cómo llegar, iglesia y hacienda.
    expect(tamanos).toHaveLength(3);
    expect([...tamanos[0]!.querySelectorAll('option')].map((o) => o.textContent?.trim())).toEqual([
      'Pequeño',
      'Normal',
      'Grande',
      'Muy grande',
    ]);
  });

  it('cambiar el tamaño de un texto habilita su botón de guardar', async () => {
    const { raiz } = await abrir('portada');
    const texto = raiz.querySelector('veta-texto-boda')!;
    const guardar = [...texto.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Guardar el texto'),
    )!;
    expect(guardar.disabled).toBe(true);
    const tamano = texto.querySelector<HTMLSelectElement>('select')!;
    tamano.value = 'grande';
    tamano.dispatchEvent(new Event('change'));
    await esperar();
    TestBed.inject(ApplicationRef).tick();
    expect(guardar.disabled).toBe(false);
  });

  it('el texto de la hacienda parte del catálogo, y se puede guardar en él para otras bodas', async () => {
    const puerta = crearPuertaBodasEnMemoria(
      [
        {
          id: 'muestra',
          slug: 'muestra',
          novio: 'Juan',
          novia: 'María',
          fecha: '2027-06-12',
          lanzamiento: null,
          haciendaId: 'h1',
          iglesiaId: null,
          status: 'draft',
          infoCompleta: false,
          confirmacionVisible: true,
          respuestasActivadas: false,
        },
      ],
      [
        {
          id: 'h1',
          tipo: 'hacienda',
          nombre: 'Hacienda Los Olivos',
          texto: '<p>Desde Sevilla, por la A-4.</p>',
        },
      ],
    );
    const { raiz } = await abrir('comoLlegar', '', puerta);
    const botones = () =>
      [...raiz.querySelectorAll<HTMLButtonElement>('veta-texto-boda button')].map((b) =>
        b.textContent?.trim(),
      );
    expect(botones()).toContain('Empezar con el texto guardado de Hacienda Los Olivos');
    expect(botones()).toContain(
      'Guardar este texto en Hacienda Los Olivos para las próximas bodas',
    );
    // La iglesia no tiene sitio del catálogo (boda civil): ni un botón del catálogo.
    expect(botones().filter((b) => b?.includes('Los Olivos'))).toHaveLength(2);
  });

  it('en «Cómo llegar» se guarda la acuarela de la hacienda para las próximas bodas (V-20)', async () => {
    const puerta = crearPuertaBodasEnMemoria(
      [
        {
          id: 'muestra',
          slug: 'muestra',
          novio: 'Juan',
          novia: 'María',
          fecha: '2027-06-12',
          lanzamiento: null,
          haciendaId: 'h1',
          iglesiaId: null,
          status: 'draft',
          infoCompleta: false,
          confirmacionVisible: true,
          respuestasActivadas: false,
        },
      ],
      [{ id: 'h1', tipo: 'hacienda', nombre: 'Hacienda Los Olivos' }],
    );
    const { raiz } = await abrir('comoLlegar', '', puerta);
    const bloques = [...raiz.querySelectorAll('veta-acuarela-del-lugar section')];
    // Solo la hacienda: esta boda no tiene iglesia del catálogo.
    expect(bloques).toHaveLength(1);
    expect(bloques[0]?.textContent).toContain('La acuarela de Hacienda Los Olivos');
  });

  it('el visor de «La web» pinta lo de Veta, como la «Vista previa»', async () => {
    const { raiz } = await abrir('web');
    for (let i = 0; i < 8; i++) await esperar();
    TestBed.inject(ApplicationRef).tick();
    const marco = raiz.querySelector('veta-web-de-la-boda np-editor-secciones .es__marco');
    expect(marco).not.toBeNull();
    // La confirmación es la de Veta (el formulario en la página), no el cartel de Nupcialis.
    // Lo que pinta la plantilla del visor ve las piezas de Veta.
    const dentro = getDebugNode(marco!.querySelector('np-portada-extra')!)!.injector;
    expect(dentro.get(OPCIONES_WEB)).toBe(OPCIONES_WEB_VETA);
    expect(dentro.get(SUSTITUTOS_DE_SECCION)('rsvp')).toBe(ConfirmarEnLinea);
  });
});
