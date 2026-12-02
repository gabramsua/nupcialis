import { describe, expect, it } from 'vitest';

import { estadoAdmite } from './estado-para-los-novios';

describe('estadoAdmite', () => {
  it('los novios activan con la boda en borrador: publicar exige activar antes', () => {
    expect(estadoAdmite('draft', 'activar')).toBe(true);
    expect(estadoAdmite('active', 'activar')).toBe(true);
    expect(estadoAdmite('archived', 'activar')).toBe(false);
  });

  it('los invitados solo ven el formulario de la web publicada', () => {
    expect(estadoAdmite('active', 'invitados')).toBe(true);
    expect(estadoAdmite('draft', 'invitados')).toBe(false);
  });

  it('las respuestas se leen en cualquier boda que exista, también archivada', () => {
    expect(estadoAdmite('archived', 'leer')).toBe(true);
    expect(estadoAdmite(undefined, 'leer')).toBe(false);
  });
});
