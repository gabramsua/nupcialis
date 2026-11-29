import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { provideRouter } from '@angular/router';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';
import type { ResultadoTenant } from '@nupcialis/core/tenant/tenant-loader';
import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { PUERTA_CONFIRMACION_PUBLICA } from '../../core/confirmaciones/confirmacion-publica-gateway';
import { PuertaConfirmacionPublicaEnMemoria } from '../../core/confirmaciones/confirmacion-publica.memoria';
import { aBase64url, abrirLlaves, abrirSobre } from '../../dominio/cifrado';
import { ActivarVeta } from './activar/activar-veta';
import { UBICACION, type Ubicacion } from './compartidos/ubicacion';
import { ConfirmarVeta } from './confirmar/confirmar-veta';
import { RespuestasVeta } from './respuestas/respuestas-veta';

/**
 * El recorrido entero de las confirmaciones de Veta, con un servidor en
 * memoria que guarda exactamente lo que guarda el de verdad:
 *
 * 1. Los novios activan con el código del QR y se llevan su enlace.
 * 2. Un invitado contesta: al servidor llega un sobre que **no se puede leer**
 *    sin el secreto del enlace.
 * 3. Los novios abren las respuestas con su enlace.
 * 4. Cambian el enlace: el viejo deja de valer y las respuestas siguen ahí.
 */

const NUPCIALIS = JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<
  string,
  unknown
>;
const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

const HOST = 'juanymaria.localhost';
const CODIGO = aBase64url(new Uint8Array(32).fill(7));

function pregunta(p: Partial<Pregunta> & Pick<Pregunta, 'id' | 'type' | 'label'>): Pregunta {
  return { helpText: '', options: [], required: false, visibleIf: null, order: 0, ...p };
}

const PREGUNTAS: Pregunta[] = [
  pregunta({ id: 'nombre', type: 'text', label: 'Nombre y apellidos', required: true, order: 1 }),
  pregunta({ id: 'viene', type: 'boolean', label: '¿Vienes?', required: true, order: 2 }),
  pregunta({
    id: 'menu',
    type: 'radio',
    label: 'Menú',
    order: 3,
    options: [
      { value: 'carne', label: 'Carne' },
      { value: 'pescado', label: 'Pescado' },
    ],
    visibleIf: { questionId: 'viene', equals: true },
  }),
];

const TENANT = {
  tipo: 'ok',
  weddingId: 'b1',
  slug: 'juanymaria',
  sitio: {
    theme: { templateId: 'clasica', palette: null },
    coupleNames: { partnerA: 'Juan', partnerB: 'María' },
  },
} as unknown as ResultadoTenant;

let servidor: PuertaConfirmacionPublicaEnMemoria;

function esperar(): Promise<void> {
  return new Promise((listo) => setTimeout(listo, 5));
}

function montar<T>(componente: Type<T>, ubicacion: Partial<Ubicacion>) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { ...NUPCIALIS, veta: VETA } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [
      provideRouter([]),
      provideIconSprite('public'),
      { provide: PUERTA_CONFIRMACION_PUBLICA, useValue: servidor },
      {
        provide: UBICACION,
        useValue: {
          hostname: HOST,
          host: `${HOST}:4200`,
          protocol: 'http:',
          pathname: '/',
          hash: '',
          ...ubicacion,
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(componente);
  const raiz = fixture.nativeElement as HTMLElement;
  const asentar = async () => {
    for (let i = 0; i < 20; i++) {
      await esperar();
      fixture.detectChanges();
    }
  };
  return {
    fixture,
    raiz,
    asentar,
    async pulsar(texto: string) {
      const boton = [...raiz.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
        b.textContent?.includes(texto),
      );
      if (!boton) throw new Error(`No hay botón «${texto}»: ${raiz.textContent}`);
      boton.click();
      await asentar();
    },
  };
}

async function activar(): Promise<string> {
  const p = montar(ActivarVeta, { pathname: '/activar', hash: `#${CODIGO}` });
  await p.asentar();
  await p.pulsar('Activar');
  const enlace = p.raiz.querySelector<HTMLInputElement>('input[readonly]')?.value ?? '';
  expect(enlace).toMatch(/^http:\/\/juanymaria\.localhost:4200\/respuestas#[\w-]{43}\.[\w-]{43}$/);
  return enlace;
}

async function contestar(nombre: string, viene: boolean, menu?: string) {
  const p = montar(ConfirmarVeta, {});
  p.fixture.componentRef.setInput('tenant', TENANT);
  p.fixture.detectChanges();
  await p.asentar();
  const campo = p.raiz.querySelector<HTMLInputElement>('input[type="text"]')!;
  campo.value = nombre;
  campo.dispatchEvent(new Event('input'));
  campo.dispatchEvent(new Event('change'));
  await p.pulsar(viene ? 'Sí' : 'No');
  if (menu) {
    const radio = [...p.raiz.querySelectorAll<HTMLInputElement>('input[type="radio"]')].find(
      (r) => r.value === menu,
    )!;
    radio.click();
    radio.dispatchEvent(new Event('change'));
    await p.asentar();
  }
  await p.pulsar('Enviar mi respuesta');
  return p;
}

function abrirRespuestas(enlace: string) {
  const url = new URL(enlace);
  return montar(RespuestasVeta, { pathname: url.pathname, hash: url.hash });
}

beforeEach(() => {
  localStorage.clear();
  servidor = new PuertaConfirmacionPublicaEnMemoria(PREGUNTAS, CODIGO);
});

describe('las confirmaciones de Veta, de punta a punta', () => {
  it('sin activar, el formulario lo dice y no deja contestar', async () => {
    const p = montar(ConfirmarVeta, {});
    p.fixture.componentRef.setInput('tenant', TENANT);
    p.fixture.detectChanges();
    await p.asentar();
    expect(p.raiz.textContent).toContain('todavía no han abierto las confirmaciones');
    expect(p.raiz.querySelector('form')).toBeNull();
  });

  it('el código vale una sola vez', async () => {
    await activar();
    // Desde otro móvil, que no recuerda nada.
    localStorage.clear();
    const otra = montar(ActivarVeta, { pathname: '/activar', hash: `#${CODIGO}` });
    await otra.asentar();
    await otra.pulsar('Activar');
    expect(otra.raiz.textContent).toContain('Este código ya no vale');
  });

  it('sin código en el enlace, ni se intenta', async () => {
    const p = montar(ActivarVeta, { pathname: '/activar', hash: '' });
    await p.asentar();
    expect(p.raiz.textContent).toContain('Este código ya no vale');
  });

  it('activar, contestar, leer y cambiar el enlace', async () => {
    const enlace = await activar();

    // El formulario no deja enviar sin lo obligatorio.
    const vacio = montar(ConfirmarVeta, {});
    vacio.fixture.componentRef.setInput('tenant', TENANT);
    vacio.fixture.detectChanges();
    await vacio.asentar();
    await vacio.pulsar('Enviar mi respuesta');
    expect(vacio.raiz.textContent).toContain('Repasa las respuestas marcadas');
    expect(servidor.sobres).toHaveLength(0);

    const ana = await contestar('Ana López', true, 'pescado');
    expect(ana.raiz.textContent).toContain('Los novios ya tienen tu respuesta');
    await contestar('Luis Pérez', false);

    // Lo que guarda el servidor no se lee: ni el nombre ni nada.
    expect(servidor.sobres).toHaveLength(2);
    expect(JSON.stringify(servidor.sobres)).not.toContain('Ana');
    expect(JSON.stringify(servidor.llaves)).not.toContain(new URL(enlace).hash.split('.')[1]);

    // Y con el secreto sí.
    const secreto = new URL(enlace).hash.split('.')[1]!;
    const privada = await abrirLlaves(servidor.llaves!.clavePrivadaEnvuelta, secreto);
    expect(await abrirSobre(privada, servidor.sobres[0]!.sobre)).toMatchObject({
      v: 1,
      respuestas: { nombre: 'Ana López', viene: true, menu: 'pescado' },
    });

    // Los novios las ven.
    const novios = abrirRespuestas(enlace);
    await novios.asentar();
    expect(novios.raiz.textContent).toContain('2');
    expect(novios.raiz.textContent).toContain('respuestas recibidas');
    expect(novios.raiz.textContent).toContain('Ana López');
    expect(novios.raiz.textContent).toContain('Pescado');

    // Cambian el enlace.
    await novios.pulsar('Crear un enlace nuevo');
    await novios.pulsar('Sí, crear uno nuevo');
    expect(novios.raiz.textContent).toContain('Enlace nuevo creado');
    const nuevo = novios.raiz.querySelector<HTMLInputElement>('input[readonly]')!.value;
    expect(nuevo).not.toBe(enlace);

    // El viejo ya no abre nada; el nuevo, todo.
    const viejo = abrirRespuestas(enlace);
    await viejo.asentar();
    expect(viejo.raiz.textContent).toContain('Este enlace no vale');

    const otraVez = abrirRespuestas(nuevo);
    await otraVez.asentar();
    expect(otraVez.raiz.textContent).toContain('Luis Pérez');
  });

  it('un enlace con el secreto cambiado no abre nada', async () => {
    const enlace = await activar();
    const punto = enlace.lastIndexOf('.');
    const [base, secreto] = [enlace.slice(0, punto), enlace.slice(punto + 1)];
    // El primer carácter: el último solo lleva bits de relleno y cambiarlo no cambia nada.
    const cambiado = `${base}.${secreto.startsWith('A') ? 'B' : 'A'}${secreto.slice(1)}`;
    const p = abrirRespuestas(cambiado);
    await p.asentar();
    expect(p.raiz.textContent).toContain('Este enlace no vale');
  });

  it('un mes después: el móvil recuerda el enlace, y al volver a escanear el QR no asusta', async () => {
    const enlace = await activar();
    await contestar('Ana López', true, 'carne');

    // Entran sin el enlace a mano (desde la web de la boda): se abre igual.
    const sinEnlace = abrirRespuestas('http://juanymaria.localhost:4200/respuestas');
    await sinEnlace.asentar();
    expect(sinEnlace.raiz.textContent).toContain('Ana López');

    // Vuelven a escanear el QR de Carmen: ya lo tienen, se les lleva a las respuestas.
    const otraVez = montar(ActivarVeta, { pathname: '/activar', hash: `#${CODIGO}` });
    await otraVez.asentar();
    expect(otraVez.raiz.textContent).toContain('este móvil tiene vuestro enlace guardado');
    expect(otraVez.raiz.querySelector('a[href="/respuestas"]')).not.toBeNull();
    // Y si aun así activan con el QR viejo, siguen en la misma pantalla.
    await otraVez.pulsar('Activar con este QR');
    expect(otraVez.raiz.textContent).toContain('este móvil tiene vuestro enlace guardado');

    // El otro cambia el enlace: el recuerdo de este móvil deja de valer y se olvida.
    const otro = abrirRespuestas(enlace);
    await otro.asentar();
    servidor.llaves = { ...servidor.llaves!, idHash: '0'.repeat(64) };
    const viejo = abrirRespuestas('http://juanymaria.localhost:4200/respuestas');
    await viejo.asentar();
    expect(viejo.raiz.textContent).toContain('Este enlace no vale');
    expect(localStorage.getItem('veta.respuestas.juanymaria')).toBeNull();

    const nada = abrirRespuestas('http://juanymaria.localhost:4200/respuestas');
    await nada.asentar();
    expect(nada.raiz.textContent).toContain('no tiene guardado vuestro enlace');
  });

  it('un invitado no tiene nada recordado', async () => {
    await contestarSinActivar();
    expect(localStorage.length).toBe(0);
  });
});

async function contestarSinActivar() {
  const p = montar(ConfirmarVeta, {});
  p.fixture.componentRef.setInput('tenant', TENANT);
  p.fixture.detectChanges();
  await p.asentar();
}
