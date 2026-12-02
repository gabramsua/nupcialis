import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { PUERTA_GALERIA, PuertaGaleriaEnMemoria } from '../../../core/galeria/galeria-gateway';
import type { Imagen } from '../../../dominio/galeria';
import { PantallaGaleria } from './galeria';

const ES = JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>;
const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

const VARIANTES = {
  480: 'https://x/480',
  960: 'https://x/960',
  1600: 'https://x/1600',
  2400: 'https://x/2400',
};

function imagen(id: string, carpetaId: string, extra: Partial<Imagen> = {}): Imagen {
  return {
    id,
    carpetaId,
    nombre: id,
    ancho: 3000,
    alto: 2000,
    bytes: 1_000_000,
    tipo: 'image/png',
    variantes: VARIANTES,
    fallida: false,
    creadaEn: null,
    ...extra,
  };
}

let puerta: PuertaGaleriaEnMemoria;

async function montar() {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { ...ES, veta: VETA } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [provideIconSprite('panel'), { provide: PUERTA_GALERIA, useValue: puerta }],
  });
  const fixture = TestBed.createComponent(PantallaGaleria);
  const raiz = fixture.nativeElement as HTMLElement;
  const asentar = async () => {
    for (let i = 0; i < 5; i++) {
      await new Promise((r) => setTimeout(r, 0));
      fixture.detectChanges();
    }
  };
  await asentar();
  const boton = (texto: string) =>
    [...raiz.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(texto),
    );
  return { fixture, raiz, asentar, boton };
}

beforeEach(() => {
  puerta = new PuertaGaleriaEnMemoria({
    carpetas: [
      { id: 'iglesias', nombre: 'Iglesias', orden: 1 },
      { id: 'vacia', nombre: 'Vacía', orden: 2 },
    ],
    imagenes: [
      imagen('San Telmo', 'iglesias'),
      imagen('Subiendo', 'iglesias', { variantes: {}, ancho: null, alto: null }),
      imagen('Rota', 'iglesias', { variantes: {}, fallida: true }),
    ],
  });
});

describe('la galería de Carmen', () => {
  it('enseña las carpetas y, en cada imagen, si está lista, preparándose o rota', async () => {
    const { raiz } = await montar();
    expect(raiz.textContent).toContain('Iglesias');
    expect(raiz.textContent).toContain('Vacía');
    expect(raiz.querySelectorAll('veta-miniatura img')).toHaveLength(1);
    expect(raiz.textContent).toContain('Preparando…');
    expect(raiz.textContent).toContain('No se ha podido preparar');
  });

  it('una carpeta con imágenes no se deja borrar; una vacía, sí', async () => {
    const { boton, asentar, raiz } = await montar();
    expect(boton('Borrar carpeta')?.disabled).toBe(true);
    [...raiz.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      .find((b) => b.textContent?.includes('Vacía'))!
      .click();
    await asentar();
    expect(boton('Borrar carpeta')?.disabled).toBe(false);
    boton('Borrar carpeta')!.click();
    await asentar();
    expect(puerta.carpetas.map((c) => c.id)).toEqual(['iglesias']);
  });

  it('borrar una imagen que usan bodas dice cuántas y en qué estado, con sus datos', async () => {
    puerta.usosPorImagen.set('San Telmo', [
      { weddingId: 'a', nombres: 'Juan & María', fecha: '2027-04-17', status: 'active' },
      { weddingId: 'b', nombres: 'Luis & Carmen', fecha: '2025-06-01', status: 'archived' },
    ]);
    const { raiz, asentar } = await montar();
    raiz.querySelector<HTMLButtonElement>('[aria-label="Borrar San Telmo"]')!.click();
    await asentar();
    const dialogo = document.body.textContent ?? '';
    expect(dialogo).toContain('Lo usan 2 bodas');
    expect(dialogo).toContain('1 publicada');
    expect(dialogo).toContain('1 archivada');
    expect(dialogo).toContain('se quedarán sin él');
    expect(dialogo).toContain('Juan & María');
    expect(dialogo).toContain('Luis & Carmen');
  });

  it('una subida que no es PNG ni JPG no se intenta y se dice por qué', async () => {
    const { fixture, asentar, raiz } = await montar();
    const store = fixture.debugElement.injector.get(
      (await import('../../../core/galeria/galeria.store')).GaleriaStore,
    );
    await store.subir([new File(['x'], 'foto.gif', { type: 'image/gif' })], 'iglesias');
    await asentar();
    expect(raiz.textContent).toContain('Solo PNG o JPG.');
    expect(puerta.imagenes).toHaveLength(3);

    await store.subir([new File(['png'], 'Hacienda.png', { type: 'image/png' })], 'iglesias');
    await asentar();
    expect(puerta.imagenes.at(-1)).toMatchObject({ nombre: 'Hacienda', carpetaId: 'iglesias' });
  });

  it('si todas las bodas que la usan están archivadas, lo dice así', async () => {
    puerta.usosPorImagen.set(
      'San Telmo',
      Array.from({ length: 7 }, (_, i) => ({
        weddingId: `b${i}`,
        nombres: `Boda ${i}`,
        fecha: '2025-06-01',
        status: 'archived' as const,
      })),
    );
    const { raiz, asentar } = await montar();
    raiz.querySelector<HTMLButtonElement>('[aria-label="Borrar San Telmo"]')!.click();
    await asentar();
    const dialogo = document.body.textContent ?? '';
    expect(dialogo).toContain('Lo usan 7 bodas');
    expect(dialogo).toContain('7 archivadas');
    expect(dialogo).toContain('Todas están archivadas');
  });

  it('una imagen fallida, o que lleva demasiado preparándose, se puede reintentar', async () => {
    puerta.imagenes = [
      imagen('Vieja', 'iglesias', { variantes: {}, creadaEn: Date.now() - 10 * 60 * 1000 }),
    ];
    const { raiz, asentar, boton } = await montar();
    expect(raiz.textContent).toContain('Está tardando demasiado');
    boton('Reintentar')!.click();
    await asentar();
    expect(puerta.reprocesadas.length).toBe(1);
  });

  it('el buscador encuentra imágenes de todas las carpetas y lleva a la suya', async () => {
    const { raiz, asentar, boton } = await montar();
    const caja = raiz.querySelector<HTMLInputElement>('veta-buscador-galeria input[type=search]');
    if (!caja) throw new Error('sin buscador');
    caja.value = 'telmo';
    caja.dispatchEvent(new Event('input'));
    await asentar();
    expect(raiz.textContent?.replace(/\s+/g, ' ')).toContain('1 imagen en 1 carpeta');
    expect(raiz.querySelectorAll('[role="tab"]')).toHaveLength(0);
    boton('Abrir la carpeta')?.click();
    await asentar();
    expect(raiz.querySelectorAll('[role="tab"]').length).toBeGreaterThan(0);
    expect(caja.isConnected ? caja.value : '').toBe('');
  });
});
