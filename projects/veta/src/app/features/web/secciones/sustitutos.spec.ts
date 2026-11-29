import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { SUSTITUTOS_DE_SECCION } from '@nupcialis/features/public-site/secciones/sustitutos';

import { ComoLlegarVeta } from './como-llegar-veta';
import { DatosWebVeta } from './datos-web-veta';
import { ProgramaVeta } from './programa-veta';
import { Esperando, sustitutosVeta } from './sustitutos-veta';

/** `DatosWebVeta` sin Firestore: las señales, a mano. */
class DatosAMano {
  readonly cargado = signal(false);
  readonly tenant = signal(null);
  readonly programa = signal<unknown>(null);
  readonly comoLlegar = signal<unknown>(null);
}

@Component({ template: '' })
class Sonda {
  readonly elegir = inject(SUSTITUTOS_DE_SECCION);
}

function montar() {
  TestBed.configureTestingModule({
    providers: [
      { provide: DatosWebVeta, useClass: DatosAMano },
      { provide: SUSTITUTOS_DE_SECCION, useFactory: sustitutosVeta },
    ],
  });
  return {
    datos: TestBed.inject(DatosWebVeta) as unknown as DatosAMano,
    elegir: TestBed.createComponent(Sonda).componentInstance.elegir,
  };
}

describe('qué pinta Veta en lugar de Nupcialis', () => {
  it('mientras carga, nada; luego, lo suyo solo si está completo', () => {
    const { datos, elegir } = montar();
    expect(elegir('cronologia')).toBe(Esperando);
    expect(elegir('mapa')).toBe(Esperando);

    datos.cargado.set(true);
    expect(elegir('cronologia')).toBeNull();
    expect(elegir('mapa')).toBeNull();

    datos.programa.set({ modo: 'timeline' });
    expect(elegir('cronologia')).toBeNull();
    datos.programa.set({ modo: 'imagen', imagen: { src: 'https://x', srcset: '' } });
    expect(elegir('cronologia')).toBe(ProgramaVeta);

    datos.comoLlegar.set({ modo: 'imagen', imagenes: {}, texto: '', autobus: { mostrar: false } });
    expect(elegir('mapa')).toBe(ComoLlegarVeta);
  });
});
