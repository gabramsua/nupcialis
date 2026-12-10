import { ChangeDetectionStrategy, Component } from '@angular/core';

import {
  PUERTA_BODAS,
  crearPuertaBodasEnMemoria,
  type BodaGuardada,
} from '../../core/bodas/bodas-gateway';
import { PUERTA_GALERIA, PuertaGaleriaEnMemoria } from '../../core/galeria/galeria-gateway';
import {
  PUERTA_SUPERADMIN,
  crearPuertaSuperadminEnMemoria,
} from '../../core/superadmin/superadmin-gateway';
import type { Acceso } from '../../dominio/accesos';
import type { EntradaDeActividad } from '../../dominio/actividad';
import { BodasStore } from '../panel/bodas/bodas.store';
import { PantallaSuperadmin } from '../panel/superadmin/superadmin';

/**
 * `/dev/superadmin`: el panel del superadmin con actividad, accesos y bodas
 * inventados, sin Firebase. Solo en desarrollo.
 */

const HOY = new Date();
const dia = (n: number) => {
  const d = new Date(HOY);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const hace = (min: number) => new Date(HOY.getTime() - min * 60_000);

function boda(
  id: string,
  novio: string,
  novia: string,
  fecha: string,
  extra: Partial<BodaGuardada> = {},
): BodaGuardada {
  return {
    id,
    slug: id,
    novio,
    novia,
    fecha,
    lanzamiento: null,
    haciendaId: null,
    iglesiaId: null,
    status: 'active',
    infoCompleta: true,
    confirmacionVisible: true,
    respuestasActivadas: true,
    ...extra,
  };
}

const BODAS = [
  boda('juanymaria', 'Juan', 'María', dia(12), { status: 'draft' }),
  boda('pabloyana', 'Pablo', 'Ana', dia(40), { respuestasActivadas: false }),
  boda('joseylucia', 'José', 'Lucía', dia(-3)),
  boda('hugoyalba', 'Hugo', 'Alba', dia(20), { infoCompleta: false }),
  boda('javiermarta', 'Javier', 'Marta', dia(120)),
  boda('viejos', 'Luis', 'Eva', dia(-200), { status: 'archived' }),
];

const CARMEN = { uid: 'carmen', email: 'infoveta.ec@gmail.com' };
let n = 0;
function op(min: number, extra: Partial<EntradaDeActividad>): EntradaDeActividad {
  return {
    id: `a${++n}`,
    cuando: hace(min),
    ...CARMEN,
    tipo: 'otros',
    detalle: {},
    boda: null,
    objeto: null,
    ...extra,
  };
}
const JM = { id: 'juanymaria', nombre: 'Juan y María' };
const PA = { id: 'pabloyana', nombre: 'Pablo y Ana' };

const ACTIVIDAD: EntradaDeActividad[] = [
  op(5, { tipo: 'textos', detalle: { cuales: 'portada' }, boda: JM }),
  op(9, { tipo: 'textos', detalle: { cuales: 'portada' }, boda: JM }),
  op(14, { tipo: 'textos', detalle: { cuales: 'portada' }, boda: JM }),
  op(20, { tipo: 'plantilla', detalle: { antes: 'clasica', despues: 'acuarela' }, boda: JM }),
  op(26, {
    tipo: 'catalogo',
    objeto: { coleccion: 'galeria', id: 'i1', nombre: 'Portada olivos', accion: 'creado' },
  }),
  op(90, { tipo: 'publicada', boda: PA }),
  op(95, {
    tipo: 'modulo',
    boda: PA,
    objeto: { coleccion: 'faqs', id: 'f1', nombre: '¿Hay parking?', accion: 'creado' },
  }),
  op(60 * 26, {
    tipo: 'direccion',
    detalle: { antes: 'pabloyana', despues: 'pabloyana2027' },
    boda: PA,
  }),
  op(60 * 50, { tipo: 'bodaCreada', boda: JM }),
  op(60 * 51, {
    tipo: 'catalogo',
    objeto: { coleccion: 'lugares', id: 'l1', nombre: 'Hacienda Orán', accion: 'editado' },
  }),
];

const ACCESOS: Acceso[] = Array.from({ length: 40 }, (_, i) => ({
  id: `x${i}`,
  cuando: hace(i * 60 * 40 + 30),
  ...CARMEN,
  rol: 'estudio' as const,
  dispositivo: i % 3 === 0 ? ('movil' as const) : ('ordenador' as const),
}));

@Component({
  selector: 'veta-superadmin-de-muestra',
  imports: [PantallaSuperadmin],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: PUERTA_BODAS, useFactory: () => crearPuertaBodasEnMemoria(BODAS) },
    BodasStore,
    {
      provide: PUERTA_GALERIA,
      useValue: new PuertaGaleriaEnMemoria({ carpetas: [], imagenes: [] }),
    },
    {
      provide: PUERTA_SUPERADMIN,
      useValue: crearPuertaSuperadminEnMemoria({
        actividad: ACTIVIDAD,
        accesos: ACCESOS,
        estadisticas: {
          respuestas: {
            juanymaria: 0,
            pabloyana: 0,
            joseylucia: 87,
            hugoyalba: 12,
            javiermarta: 3,
          },
          usuarios: [
            {
              email: CARMEN.email,
              rol: 'estudio',
              ultimoAcceso: hace(30),
              creado: hace(60 * 24 * 40),
            },
            {
              email: 'gabramsua@gmail.com',
              rol: 'superadmin',
              ultimoAcceso: hace(2),
              creado: hace(60 * 24 * 90),
            },
          ],
        },
      }),
    },
  ],
  template: `<main style="max-inline-size: 72rem; margin: auto; padding: 1.5rem">
    <veta-superadmin />
  </main>`,
})
export class SuperadminDeMuestra {}
