import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import {
  PUERTA_ACTIVACION,
  type PuertaActivacion,
} from '../../../core/confirmaciones/activacion-gateway';
import { ActivacionQr } from './activacion-qr';

/**
 * El QR de activación. Lo que se vigila: que el QR lleve el enlace a `/activar`
 * con el código detrás del `#` y que reiniciar avise antes de borrar las
 * respuestas.
 */

const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

function esperar(): Promise<void> {
  return new Promise((listo) => setTimeout(listo, 0));
}

async function montar(puerta: PuertaActivacion, activada = false) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { veta: VETA } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [provideIconSprite('panel'), { provide: PUERTA_ACTIVACION, useValue: puerta }],
  });
  const fixture = TestBed.createComponent(ActivacionQr);
  fixture.componentRef.setInput('weddingId', 'b1');
  fixture.componentRef.setInput('slug', 'juanymaria');
  fixture.componentRef.setInput('activada', activada);
  fixture.detectChanges();
  const raiz = fixture.nativeElement as HTMLElement;
  return {
    raiz,
    async pulsar(texto: string) {
      [...raiz.querySelectorAll('button')].find((b) => b.textContent?.includes(texto))!.click();
      for (let i = 0; i < 6; i++) {
        await esperar();
        fixture.detectChanges();
      }
    },
  };
}

describe('el QR de activación', () => {
  it('genera el QR con el código detrás del # y dice cuándo caduca', async () => {
    const crear = vi.fn(async () => ({
      ok: true as const,
      codigo: 'C'.repeat(43),
      caducaEn: '2026-12-29T10:00:00.000Z',
    }));
    const qr = await montar({ crear });
    await qr.pulsar('Generar QR de activación');

    expect(crear).toHaveBeenCalledWith('b1', false);
    expect(qr.raiz.querySelector('.veta-qr__imagen svg')).not.toBeNull();
    expect(qr.raiz.textContent).toContain('29 de diciembre de 2026');
    // El enlace que se copia es el que va en el QR.
    const escribir = vi.fn(async () => undefined);
    Object.assign(navigator, { clipboard: { writeText: escribir } });
    await qr.pulsar('Copiar enlace');
    expect(escribir).toHaveBeenCalledWith(
      `${location.protocol}//juanymaria.${location.host}/activar#${'C'.repeat(43)}`,
    );
  });

  it('activada, lo dice y reiniciar pide confirmación antes de borrar', async () => {
    const crear = vi.fn(async () => ({
      ok: true as const,
      codigo: 'C'.repeat(43),
      caducaEn: '2026-12-29',
    }));
    const qr = await montar({ crear }, true);
    expect(qr.raiz.textContent).toContain('Confirmaciones activadas');

    await qr.pulsar('Los novios han perdido su enlace');
    expect(crear).not.toHaveBeenCalled();
    expect(qr.raiz.textContent).toContain('Se perderán todas las respuestas recibidas');

    await qr.pulsar('Reiniciar y generar un QR nuevo');
    expect(crear).toHaveBeenCalledWith('b1', true);
  });

  it('si falla, lo dice', async () => {
    const qr = await montar({ crear: async () => ({ ok: false, fallo: 'red' }) });
    await qr.pulsar('Generar QR de activación');
    expect(qr.raiz.textContent).toContain('No hay conexión');
  });
});
