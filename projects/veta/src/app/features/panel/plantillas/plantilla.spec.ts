import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { provideRouter } from '@angular/router';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { PUERTA_FAQS, type PuertaFaqs } from '@nupcialis/core/faqs/faqs-gateway';
import { PUERTA_PREGUNTAS, type PuertaPreguntas } from '@nupcialis/core/rsvp/preguntas-gateway';
import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { INICIAR_PLANTILLA } from './iniciar';
import { PantallaPlantilla } from './plantilla';

const ES = JSON.parse(readFileSync('public/i18n/es.json', 'utf8')) as Record<string, unknown>;
const VETA = JSON.parse(readFileSync('projects/veta/public/i18n/veta/es.json', 'utf8')) as Record<
  string,
  unknown
>;

function montar(tipo: 'formulario' | 'faqs') {
  const pasos: string[] = [];
  const preguntas: PuertaPreguntas = {
    listar: async (id) => {
      pasos.push(`listar-preguntas:${id}`);
      return {
        ok: true,
        preguntas: [
          {
            id: 'nombre',
            label: 'Nombre y apellidos',
            helpText: '',
            type: 'text',
            options: [],
            required: true,
            target: 'guest',
            mapsTo: null,
            visibleIf: null,
            order: 1,
            enabled: true,
            isSystem: true,
          },
        ],
      };
    },
    guardar: async () => ({ ok: true }),
    borrar: async () => ({ ok: true }),
    reordenar: async () => ({ ok: true }),
  };
  const faqs: PuertaFaqs = {
    listar: async (id) => {
      pasos.push(`listar-faqs:${id}`);
      return { ok: true, faqs: [] };
    },
    guardar: async () => ({ ok: true }),
    borrar: async () => ({ ok: true }),
    reordenar: async () => ({ ok: true }),
  };
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { ...ES, veta: VETA } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
      }),
    ],
    providers: [
      provideRouter([]),
      provideIconSprite('panel'),
      { provide: PUERTA_PREGUNTAS, useValue: preguntas },
      { provide: PUERTA_FAQS, useValue: faqs },
      {
        provide: INICIAR_PLANTILLA,
        useValue: async (t: string) => {
          pasos.push(`iniciar:${t}`);
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(PantallaPlantilla);
  fixture.componentRef.setInput('tipo', tipo);
  return { fixture, pasos };
}

async function asentar(f: { detectChanges(): void }) {
  for (let i = 0; i < 6; i++) {
    await new Promise((r) => setTimeout(r, 0));
    f.detectChanges();
  }
}

describe('las plantillas del estudio', () => {
  it('el formulario: primero se siembra, luego el editor de Nupcialis, sin plazo', async () => {
    const { fixture, pasos } = montar('formulario');
    await asentar(fixture);
    const raiz = fixture.nativeElement as HTMLElement;
    expect(pasos[0]).toBe('iniciar:formulario');
    expect(pasos).toContain('listar-preguntas:plantilla');
    expect(raiz.textContent).toContain('Formulario de confirmación');
    expect(raiz.textContent).toContain('Nombre y apellidos');
    expect(raiz.querySelector('#rsvp-limite')).toBeNull();
  });

  it('las FAQ, con su editor', async () => {
    const { fixture, pasos } = montar('faqs');
    await asentar(fixture);
    expect(pasos[0]).toBe('iniciar:faqs');
    expect(pasos).toContain('listar-faqs:plantilla');
    expect((fixture.nativeElement as HTMLElement).querySelector('np-panel-faqs')).not.toBeNull();
  });
});
