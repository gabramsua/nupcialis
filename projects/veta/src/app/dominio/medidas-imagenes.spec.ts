import { describe, expect, it } from 'vitest';

import { PLANTILLAS } from '@nupcialis/features/public-site/plantillas/catalogo';

import { huecoDePortada } from './medidas-imagenes';

describe('huecoDePortada', () => {
  it('cada plantilla tiene su medida, y las que no tienen marco son de pantalla completa', () => {
    expect(huecoDePortada('acuarela')).toBe('arco34');
    expect(huecoDePortada('cottage')).toBe('marco45');
    expect(huecoDePortada('sevillana')).toBe('arcoTexto');
    expect(huecoDePortada('moderna')).toBe('pantalla');
    expect(huecoDePortada(undefined)).toBe('pantalla');
  });

  it('no se queda ninguna plantilla del catálogo sin decir', () => {
    for (const p of PLANTILLAS) expect(huecoDePortada(p.id)).toBeTruthy();
  });
});
