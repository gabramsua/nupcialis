import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { provideIconSprite } from '../../../design-system/icons/icon-sprite.providers';
import { NpCronologiaPublica } from '../cronologia/cronologia-publica';
import { NpMapaLlamada } from '../mapa/mapa-llamada';
import { BODA_DE_MUESTRA } from '../../dev/muestras';
import { PlantillaAcuarela } from '../plantillas/acuarela/acuarela';
import { NpPortadaExtra } from './portada-extra';
import { SUSTITUTOS_DE_SECCION, type Sustitutos } from './sustitutos';

@Component({ selector: 'np-de-otro', template: '<p class="de-otro">de otro producto</p>' })
class DeOtro {}

/** Una portada entera de otro producto: recibe los mismos datos que la plantilla. */
@Component({
  selector: 'np-portada-de-otro',
  template: '<p class="de-otro">{{ datos().nombres.partnerA }}</p>',
})
class PortadaDeOtro {
  readonly datos = input.required<typeof BODA_DE_MUESTRA>();
}

function montar<T>(componente: new () => T, sustitutos: Sustitutos | null) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({ langs: { es: {} }, translocoConfig: { defaultLang: 'es' } }),
    ],
    providers: [
      provideRouter([]),
      provideIconSprite('public'),
      ...(sustitutos ? [{ provide: SUSTITUTOS_DE_SECCION, useValue: sustitutos }] : []),
    ],
  });
  const fixture = TestBed.createComponent(componente);
  if (componente === (NpCronologiaPublica as unknown))
    fixture.componentRef.setInput('cronologia', []);
  if (componente === (PlantillaAcuarela as unknown))
    fixture.componentRef.setInput('datos', BODA_DE_MUESTRA);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('secciones sustituibles', () => {
  it('en Nupcialis (sin token) se pinta lo de siempre', () => {
    expect(montar(NpCronologiaPublica, null).querySelector('.de-otro')).toBeNull();
    TestBed.resetTestingModule();
    expect(montar(NpMapaLlamada, null).querySelector('.de-otro')).toBeNull();
  });

  it('con el token, cada sección pinta lo que le toque', () => {
    const solo =
      (t: string): Sustitutos =>
      (tipo) =>
        tipo === t ? DeOtro : null;
    expect(
      montar(NpCronologiaPublica, solo('cronologia')).querySelector('.de-otro'),
    ).not.toBeNull();
    TestBed.resetTestingModule();
    expect(montar(NpMapaLlamada, solo('cronologia')).querySelector('.de-otro')).toBeNull();
    TestBed.resetTestingModule();
    expect(montar(NpMapaLlamada, solo('mapa')).querySelector('.de-otro')).not.toBeNull();
  });

  it('la portada solo pinta algo si otro producto lo pone', () => {
    expect(montar(NpPortadaExtra, null).querySelector('.de-otro')).toBeNull();
    TestBed.resetTestingModule();
    expect(
      montar(NpPortadaExtra, (t) => (t === 'portada' ? DeOtro : null)).querySelector('.de-otro'),
    ).not.toBeNull();
  });

  it('la portada entera de la plantilla, cambiada solo si otro producto pone la suya', () => {
    const raiz = montar(PlantillaAcuarela, null);
    expect(raiz.querySelector('main.acuarela')).not.toBeNull();
    expect(raiz.querySelector('.de-otro')).toBeNull();
    TestBed.resetTestingModule();

    const otra = montar(PlantillaAcuarela, (t) => (t === 'portadaEntera' ? PortadaDeOtro : null));
    expect(otra.querySelector('main.acuarela')).toBeNull();
    expect(otra.querySelector('.de-otro')?.textContent).toBe(BODA_DE_MUESTRA.nombres.partnerA);
    // El resto de la página sigue siendo de la plantilla.
    expect(otra.querySelector('.acuarela__seccion')).not.toBeNull();
  });
});
