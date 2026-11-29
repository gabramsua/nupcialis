import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  MODULOS_VETA,
  faqsVeta,
  modulosVeta,
  preguntasVeta,
  seccionesVeta,
  ubicacionesVeta,
} from './semillas';

/**
 * Con qué nace una boda de Veta. Lo que se vigila: que solo se enciendan los
 * módulos del plan de Veta, que la web tenga las secciones del encargo en su
 * orden, que el formulario abierto pregunte el nombre, y que lo que se importa
 * de las funciones de Nupcialis siga siendo puro (si no, el navegador
 * arrastraría código de servidor).
 */

describe('semillas de Veta', () => {
  it('solo los módulos del plan de Veta están encendidos y visibles', () => {
    const modulos = modulosVeta();
    for (const [modulo, config] of Object.entries(modulos)) {
      const deVeta = (MODULOS_VETA as readonly string[]).includes(modulo);
      expect(config).toEqual({ enabled: deVeta, visibility: deVeta ? 'visible' : 'hidden' });
    }
    expect(modulos.guests.enabled).toBe(false);
  });

  it('las secciones del encargo, en su orden y encendidas', () => {
    const secciones = seccionesVeta();
    expect(secciones.map((s) => s.type)).toEqual([
      'portada',
      'cronologia',
      'mapa',
      'buses',
      'rsvp',
      'preguntas',
      'regalos',
    ]);
    expect(secciones.map((s) => s.order)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(secciones.every((s) => s.enabled)).toBe(true);
    expect(secciones[1]?.fields['titulo']).toBe('Programa');
  });

  it('el formulario abierto empieza preguntando el nombre', () => {
    const preguntas = preguntasVeta();
    expect(preguntas[0]?.key).toBe('nombre');
    expect(preguntas[0]?.required).toBe(true);
    expect(new Set(preguntas.map((p) => p.key)).size).toBe(preguntas.length);
    expect(preguntas.map((p) => p.order)).toEqual(preguntas.map((_, i) => i + 1));
  });

  it('las FAQ de fábrica, copiadas', () => {
    expect(faqsVeta().length).toBeGreaterThan(0);
  });

  it('ceremonia y celebración como fichas del mapa; sin iglesia, solo la hacienda', () => {
    expect(ubicacionesVeta('Iglesia del Salvador', 'Hacienda San Rafael').map((u) => u.id)).toEqual(
      ['ceremonia', 'banquete'],
    );
    expect(ubicacionesVeta(null, 'Hacienda San Rafael').map((u) => u.id)).toEqual(['banquete']);
    expect(ubicacionesVeta(null, null)).toEqual([]);
  });

  it('lo que se importa de las funciones no importa nada de servidor', () => {
    for (const fichero of [
      'functions/src/dominio/planes.ts',
      'functions/src/dominio/semillas.ts',
    ]) {
      const codigo = readFileSync(fichero, 'utf8');
      expect(codigo, fichero).not.toMatch(/^import /m);
    }
  });
});
