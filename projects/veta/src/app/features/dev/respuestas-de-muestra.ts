import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import type { Pregunta } from '@nupcialis/core/rsvp/rsvp-gateway';

import type { RespuestaAbierta } from '../../dominio/respuestas';
import { HOJA } from '../web/compartidos/hoja';
import { ExploradorRespuestas } from '../web/respuestas/explorador-respuestas';

/**
 * `/dev/respuestas`: el explorador de los novios con cuarenta respuestas
 * inventadas, sin Firebase ni cifrado. Solo en desarrollo.
 */

function p(
  id: string,
  type: Pregunta['type'],
  label: string,
  order: number,
  extra: Partial<Pregunta> = {},
): Pregunta {
  return {
    id,
    label,
    helpText: '',
    type,
    options: [],
    required: false,
    visibleIf: null,
    order,
    ...extra,
  };
}

const PREGUNTAS: readonly Pregunta[] = [
  p('nombre', 'text', 'Nombre y apellidos', 1),
  p('asistencia', 'boolean', '¿Vendrás a la boda?', 2, { mapsTo: 'rsvpStatus' }),
  p('menu', 'select', 'Menú', 3, {
    mapsTo: 'menu',
    options: ['Normal', 'Vegetariano', 'Vegano', 'Sin gluten', 'Infantil'].map((l) => ({
      value: l.toLowerCase().replace(' ', '-'),
      label: l,
    })),
  }),
  p('alergias', 'textarea', 'Alergias e intolerancias', 4, { mapsTo: 'allergies' }),
  p('autobus', 'boolean', '¿Necesitas autobús?', 5, { mapsTo: 'needsTransport' }),
  p('alojamiento', 'boolean', '¿Necesitas alojamiento?', 6, { mapsTo: 'needsAccommodation' }),
  p('cancion', 'text', '¿Qué canción no puede faltar?', 7),
  p('mensaje', 'textarea', 'Un mensaje para los novios', 8),
];

const NOMBRES = [
  'Lucía Gómez Pérez',
  'José Martín Ruiz',
  'Marta Ruiz Sanz',
  'Ana López Díaz',
  'Pablo Sanz Gil',
  'Carmen Ortega Vela',
  'Javier Morales Cano',
  'Elena Castro Ríos',
  'Sergio Navarro Prieto',
  'Laura Romero Peña',
  'David Iglesias Mora',
  'Irene Molina Soto',
  'Álvaro Delgado Cruz',
  'Paula Herrero León',
  'Manuel Vidal Campos',
  'Sara Ramos Fuentes',
  'Rubén Gil Serrano',
  'Nuria Domínguez Vega',
  'Adrián Castillo Lozano',
  'Cristina Rubio Marín',
  'Hugo Blanco Cortés',
  'Alba Medina Guerrero',
  'Diego Garrido Calvo',
  'Patricia Santos Nieto',
  'Raúl Pascual Méndez',
  'Natalia Rojas Aguilar',
  'Iván Herrera Vargas',
  'Beatriz Cabrera Reyes',
  'Óscar Márquez Ibáñez',
  'Rocío Carmona Pardo',
  'Mario Benítez Arias',
  'Silvia Hidalgo Lorenzo',
  'Jorge Montero Soler',
  'Claudia Vicente Mesa',
  'Alberto Crespo Moya',
  'Andrea Santiago Bravo',
  'Fernando Parra Rey',
  'Lorena Sáez Gallego',
  'Víctor Duran Esteban',
  'Teresa Pastor Robles',
];
const MENUS = ['normal', 'normal', 'normal', 'vegetariano', 'vegano', 'sin-gluten', 'infantil'];
const ALERGIAS = [
  '',
  '',
  '',
  '',
  'Frutos secos',
  '',
  'Celiaquía',
  '',
  'Marisco y crustáceos',
  '',
  'Lactosa',
];
const CANCIONES = ['', 'Bailando, de Enrique Iglesias', '', 'Mamma Mia', '', 'Despacito', ''];
const MENSAJES = [
  '',
  '¡Qué ganas de veros! Muchísimas felicidades, pareja.',
  '',
  '',
  'Allí estaremos, no faltaría más 💛',
  '',
];

const ABIERTAS: readonly RespuestaAbierta[] = NOMBRES.map((nombre, i): RespuestaAbierta => {
  const viene = i % 7 !== 2;
  return {
    id: `r${i}`,
    recibida: new Date(Date.UTC(2026, 10, 1 + (i % 28), 9 + (i % 12), (i * 7) % 60)),
    respuestas: viene
      ? {
          nombre,
          asistencia: true,
          menu: MENUS[i % MENUS.length],
          alergias: ALERGIAS[i % ALERGIAS.length],
          autobus: i % 3 === 0,
          alojamiento: i % 5 === 0,
          cancion: CANCIONES[i % CANCIONES.length],
          mensaje: MENSAJES[i % MENSAJES.length],
        }
      : {
          nombre,
          asistencia: false,
          mensaje: i % 2 ? 'Lo siento muchísimo, nos pilla fuera.' : '',
        },
  };
}).concat([
  // Alguien que contesta dos veces: primero que no, luego que sí.
  {
    id: 'r-repetida',
    recibida: new Date(Date.UTC(2026, 11, 1, 20)),
    respuestas: { nombre: 'marta ruiz sanz', asistencia: true, menu: 'vegano', autobus: true },
  },
]);

@Component({
  selector: 'veta-respuestas-de-muestra',
  imports: [ExploradorRespuestas, TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      class="vh"
      style="inline-size: min(80rem, 100%)"
      *transloco="let t; prefix: 'veta.respuestas'"
    >
      <p class="vh__antetitulo">{{ t('antetitulo') }}</p>
      <h1>{{ t('titulo') }}</h1>
      <veta-explorador-respuestas [preguntas]="preguntas" [abiertas]="abiertas" slug="muestra" />
    </main>
  `,
  styles: [HOJA],
})
export class RespuestasDeMuestra {
  protected readonly preguntas = PREGUNTAS;
  protected readonly abiertas = ABIERTAS;
}
