import { describe, expect, it } from 'vitest';

import {
  fuentesDeTextos,
  escalaDeTamano,
  leerTextosBoda,
  leerTextosPublicos,
  proyectarTextos,
  textosVacios,
} from './textos-boda';

describe('los textos de la boda', () => {
  it('lee con vacíos y sin ids raros', () => {
    expect(leerTextosBoda(undefined)).toEqual(textosVacios());
    expect(leerTextosBoda({ portada: { html: '<p>Hola</p>', fuenteId: '../x' } }).portada).toEqual({
      html: '<p>Hola</p>',
      fuenteId: null,
      tamano: 'normal',
    });
  });

  it('el texto de «Cómo llegar» de antes es el punto de partida, solo si no hay nuevo', () => {
    expect(leerTextosBoda(undefined, '<p>Antes</p>').comoLlegar.html).toBe('<p>Antes</p>');
    const nuevo = leerTextosBoda({ comoLlegar: { html: '', tamano: 'grande' } }, '<p>Antes</p>');
    expect(nuevo.comoLlegar).toEqual({ html: '', fuenteId: null, tamano: 'grande' });
  });

  it('el tamaño solo vale de la lista, y el normal no toca la plantilla', () => {
    expect(leerTextosBoda({ portada: { tamano: '40px' } }).portada.tamano).toBe('normal');
    expect(escalaDeTamano('normal')).toBeNull();
    expect(escalaDeTamano('grande')).toBe('1.25em');
  });

  it('las fuentes usadas son las de los textos que tienen algo', () => {
    const t = leerTextosBoda({
      portada: { html: '<p>Hola</p>', fuenteId: 'f1' },
      hacienda: { html: '', fuenteId: 'f2' },
    });
    expect(fuentesDeTextos(t)).toEqual(['f1']);
  });

  it('proyecta saneado, quita los vacíos de Jodit y la web lo lee igual', () => {
    const t = leerTextosBoda({
      portada: { html: '<p>Hola</p><script>x</script>', fuenteId: 'g-lora', tamano: 'grande' },
      iglesia: { html: '<p><br></p>' },
    });
    const pub = proyectarTextos(
      t,
      (h) => h.replace(/<script.*?<\/script>/g, ''),
      (id) => (id ? { tipo: 'google', pila: "'Lora', serif", spec: 'Lora' } : null),
    );
    expect(pub.portada).toEqual({
      html: '<p>Hola</p>',
      fuente: { tipo: 'google', pila: "'Lora', serif", spec: 'Lora' },
      tamano: 'grande',
    });
    expect(pub.iglesia).toBeNull();
    expect(leerTextosPublicos(JSON.parse(JSON.stringify(pub)))).toEqual(pub);
  });
});
