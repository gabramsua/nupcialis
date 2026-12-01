import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { PUERTA_CONFIRMACION_PUBLICA } from '../../../core/confirmaciones/confirmacion-publica-gateway';
import { UBICACION, type Ubicacion } from '../compartidos/ubicacion';
import { ActivarVeta } from './activar-veta';
import { codigoGuardado } from './codigo-pendiente';

/**
 * Si activar falla y la página pide recargar, recargar no puede dejar a los
 * novios en «Este código ya no vale»: el código se quitó de la barra, pero se
 * guardó para esta pestaña.
 */

const ES = {
  veta: JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')),
};

const CODIGO = 'a'.repeat(43);

function montar(hash: string, activar: ReturnType<typeof vi.fn>) {
  TestBed.resetTestingModule();
  const ubicacion: Ubicacion = {
    hostname: 'ana-y-pablo.localhost',
    host: 'ana-y-pablo.localhost:4300',
    protocol: 'http:',
    pathname: '/activar',
    hash,
  };
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: ES },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [
      provideRouter([]),
      provideIconSprite('public'),
      { provide: UBICACION, useValue: ubicacion },
      { provide: PUERTA_CONFIRMACION_PUBLICA, useValue: { activar } },
    ],
  });
  const f = TestBed.createComponent(ActivarVeta);
  f.detectChanges();
  return f;
}

async function pulsar(f: ReturnType<typeof montar>) {
  (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')?.click();
  await vi.waitFor(() => expect(f.componentInstance['estado']()).not.toBe('activando'));
  f.detectChanges();
}

describe('ActivarVeta', () => {
  afterEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('al recargar tras un fallo sigue teniendo el código', async () => {
    const activar = vi.fn().mockResolvedValue({ ok: false, fallo: 'sin-verificar' });
    const primera = montar(`#${CODIGO}`, activar);
    await pulsar(primera);
    expect(primera.nativeElement.textContent).toContain('verificar el navegador');

    // Recarga: el fragmento ya no está en la barra.
    activar.mockResolvedValue({ ok: true, valor: null });
    const segunda = montar('', activar);
    expect(segunda.nativeElement.textContent).not.toContain('ya no vale');
    await pulsar(segunda);
    expect(activar).toHaveBeenLastCalledWith('ana-y-pablo', CODIGO, expect.anything());
    expect(segunda.componentInstance['estado']()).toBe('hecho');
    expect(codigoGuardado('ana-y-pablo')).toBeNull();
  });

  it('olvida el código cuando el servidor dice que no vale', async () => {
    const f = montar(`#${CODIGO}`, vi.fn().mockResolvedValue({ ok: false, fallo: 'no-vale' }));
    await pulsar(f);
    expect(f.nativeElement.textContent).toContain('ya no vale');
    expect(codigoGuardado('ana-y-pablo')).toBeNull();
  });

  it('sin código en el enlace ni guardado, no vale', () => {
    const f = montar('', vi.fn());
    expect(f.nativeElement.textContent).toContain('ya no vale');
  });
});
