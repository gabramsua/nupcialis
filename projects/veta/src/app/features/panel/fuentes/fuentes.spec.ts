import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';

import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { PUERTA_FUENTES, PuertaFuentesEnMemoria } from '../../../core/fuentes/fuentes-gateway';
import { PRECARGADAS, type Fuente } from '../../../dominio/fuentes';
import { PantallaFuentes } from './fuentes';
import { FuentesStore } from './fuentes.store';
import { SelectorFuente } from './selector-fuente';

const ES = JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>;
const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

let puerta: PuertaFuentesEnMemoria;

function configurar() {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { ...ES, veta: VETA } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [provideIconSprite('panel'), { provide: PUERTA_FUENTES, useValue: puerta }],
  });
}

async function asentar(f: { detectChanges(): void }) {
  for (let i = 0; i < 5; i++) {
    await new Promise((r) => setTimeout(r, 0));
    f.detectChanges();
  }
}

beforeEach(() => {
  puerta = new PuertaFuentesEnMemoria();
});

describe('las fuentes del estudio', () => {
  it('sube varios ficheros como una fuente, con peso y estilo adivinados, y los ve convertirse', async () => {
    configurar();
    const fixture = TestBed.createComponent(PantallaFuentes);
    await asentar(fixture);
    const store = fixture.debugElement.injector.get(FuentesStore);
    const pendientes = store.preparar([
      new File(['x'], 'Mia-Regular.ttf'),
      new File(['x'], 'Mia-BoldItalic.otf'),
      new File(['x'], 'Mia.zip'),
    ]);
    expect(pendientes.map((p) => [p.peso, p.estilo, p.fallo])).toEqual([
      [400, 'normal', null],
      [700, 'italic', null],
      [400, 'normal', 'tipo'],
    ]);
    expect(await store.subir('Mía', pendientes)).toBe(true);
    await asentar(fixture);
    const raiz = fixture.nativeElement as HTMLElement;
    expect(raiz.textContent).toContain('Mía');
    expect(raiz.textContent).toContain('Preparando…');
    expect(puerta.fuentes[0]!.ficheros).toHaveLength(2);

    puerta.convertir(puerta.fuentes[0]!.id);
    await asentar(fixture);
    expect(raiz.textContent).not.toContain('Preparando…');
    expect(raiz.textContent).toContain('Lista');
    // Las precargadas, abajo, cada una con su nombre.
    expect(raiz.textContent).toContain(PRECARGADAS[0]!.nombre);
  });
});

@Component({
  imports: [SelectorFuente],
  template: `<veta-selector-fuente
    etiqueta="Títulos"
    [fuentes]="fuentes"
    [valor]="valor()"
    pilaPlantilla="'Karla', sans-serif"
    (cambio)="valor.set($event)"
  />`,
})
class Anfitrion {
  readonly valor = signal<string | null>(null);
  readonly fuentes: readonly Fuente[] = [
    {
      id: 'f1',
      nombre: 'Mía',
      origen: 'subida',
      pila: "'veta-f1', serif",
      google: null,
      ficheros: [
        { archivoId: 'a', peso: 400, estilo: 'normal', url: 'https://x/a.woff2', fallido: false },
      ],
    },
    {
      id: 'f2',
      nombre: 'A medias',
      origen: 'subida',
      pila: "'veta-f2', serif",
      google: null,
      ficheros: [{ archivoId: 'b', peso: 400, estilo: 'normal', url: null, fallido: false }],
    },
    PRECARGADAS[0]!,
  ];
}

describe('el selector de fuente', () => {
  it('cada opción va en su fuente, la de la plantilla primero, y se maneja con el teclado', async () => {
    configurar();
    const fixture = TestBed.createComponent(Anfitrion);
    await asentar(fixture);
    const raiz = fixture.nativeElement as HTMLElement;
    const boton = raiz.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]')!;
    expect(boton.textContent).toContain('Karla');

    boton.click();
    await asentar(fixture);
    const opciones = [...raiz.querySelectorAll<HTMLLIElement>('[role="option"]')];
    // La que aún se está convirtiendo no se ofrece: no se vería.
    expect(opciones.map((o) => o.firstChild?.textContent?.trim())).toEqual([
      'Karla',
      'Mía',
      PRECARGADAS[0]!.nombre,
    ]);
    expect(opciones[1]!.style.fontFamily).toContain('veta-f1');

    const lista = raiz.querySelector<HTMLUListElement>('[role="listbox"]')!;
    lista.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    lista.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await asentar(fixture);
    expect(fixture.componentInstance.valor()).toBe('f1');
    expect(raiz.querySelector('[role="listbox"]')).toBeNull();
    expect(boton.textContent).toContain('Mía');
  });
});
