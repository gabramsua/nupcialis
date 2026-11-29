import { describe, expect, it } from 'vitest';

import { decidir, leerVentana } from './limite';

const L = { maximo: 3, duracionMs: 1000 };

describe('el límite de peticiones', () => {
  it('deja pasar hasta el máximo dentro de la ventana', () => {
    let v = null;
    for (let i = 0; i < 3; i++) {
      const d = decidir(v, 100 + i, L);
      expect(d.permitido).toBe(true);
      v = d.siguiente;
    }
    const cuarta = decidir(v, 200, L);
    expect(cuarta.permitido).toBe(false);
    expect(cuarta.esperaMs).toBe(900);
  });

  it('al pasar la ventana vuelve a empezar', () => {
    const llena = { inicio: 0, cuenta: 3 };
    expect(decidir(llena, 1000, L)).toEqual({
      permitido: true,
      siguiente: { inicio: 1000, cuenta: 1 },
      esperaMs: 0,
    });
  });

  it('una ventana del futuro (reloj raro) no bloquea para siempre', () => {
    expect(decidir({ inicio: 5000, cuenta: 3 }, 100, L).permitido).toBe(true);
  });

  it('lo que no tiene forma de ventana es como no tener ninguna', () => {
    expect(leerVentana({ inicio: '1', cuenta: 2 })).toBeNull();
    expect(leerVentana(undefined)).toBeNull();
    expect(leerVentana({ inicio: 1, cuenta: 2 })).toEqual({ inicio: 1, cuenta: 2 });
  });
});
