import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { SUSTITUTOS_DE_SECCION } from '@nupcialis/features/public-site/secciones/sustitutos';

import { ComoLlegarVeta } from './como-llegar-veta';
import { ConfirmarEnLinea } from './confirmar-en-linea';
import { DatosWeb } from './datos-web';
import { PortadaTextoVeta } from './portada-texto-veta';
import { ProgramaVeta } from './programa-veta';
import { Esperando, sustitutosVeta } from './sustitutos-veta';
import { PortadaEsperando, PortadaInvitacion } from '../portada/portada-invitacion';

/** `DatosWebVeta` sin Firestore: las señales, a mano. */
class DatosAMano {
  readonly cargado = signal(false);
  readonly tenant = signal(null);
  readonly programa = signal<unknown>(null);
  readonly comoLlegar = signal<unknown>(null);
  readonly textos = signal<{ portada: unknown }>({ portada: null });
  readonly invitacion = signal<unknown>(null);
}

@Component({ template: '' })
class Sonda {
  readonly elegir = inject(SUSTITUTOS_DE_SECCION);
}

function montar() {
  TestBed.configureTestingModule({
    providers: [
      { provide: DatosWeb, useClass: DatosAMano },
      { provide: SUSTITUTOS_DE_SECCION, useFactory: sustitutosVeta },
    ],
  });
  return {
    datos: TestBed.inject(DatosWeb) as unknown as DatosAMano,
    elegir: TestBed.createComponent(Sonda).componentInstance.elegir,
  };
}

describe('qué pinta Veta en lugar de Nupcialis', () => {
  it('mientras carga, nada; luego, lo suyo solo si está completo', () => {
    const { datos, elegir } = montar();
    expect(elegir('cronologia')).toBe(Esperando);
    expect(elegir('mapa')).toBe(Esperando);
    // La portada no espera: sin texto no hay nada que guardar sitio.
    expect(elegir('portada')).toBeNull();

    datos.cargado.set(true);
    expect(elegir('cronologia')).toBeNull();
    expect(elegir('mapa')).toBeNull();

    datos.programa.set({ modo: 'timeline' });
    expect(elegir('cronologia')).toBeNull();
    datos.programa.set({ modo: 'imagen', imagen: { src: 'https://x', srcset: '' } });
    expect(elegir('cronologia')).toBe(ProgramaVeta);
    // En imagen sin imagen todavía: el esqueleto de Veta, no el timeline (V-17).
    datos.programa.set({ modo: 'pendiente' });
    expect(elegir('cronologia')).toBe(ProgramaVeta);

    datos.comoLlegar.set({ modo: 'imagen', imagenes: {}, texto: '', autobus: { mostrar: false } });
    expect(elegir('mapa')).toBe(ComoLlegarVeta);

    expect(elegir('portada')).toBeNull();
    datos.textos.set({ portada: { html: '<p>Hola</p>', fuente: null } });
    expect(elegir('portada')).toBe(PortadaTextoVeta);
  });

  it('la confirmación es siempre el formulario, en la página, aunque no haya cargado', () => {
    const { datos, elegir } = montar();
    expect(elegir('rsvp')).toBe(ConfirmarEnLinea);
    datos.cargado.set(true);
    expect(elegir('rsvp')).toBe(ConfirmarEnLinea);
  });

  it('la portada entera: hueco mientras carga, la de invitación solo si se eligió', () => {
    const { datos, elegir } = montar();
    expect(elegir('portadaEntera')).toBe(PortadaEsperando);
    datos.cargado.set(true);
    expect(elegir('portadaEntera')).toBeNull();
    datos.invitacion.set({ disposicion: 1, tamano: 'mediana', cuentaAtras: true, mini: null });
    expect(elegir('portadaEntera')).toBe(PortadaInvitacion);
  });
});
