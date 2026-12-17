import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import { Router, type UrlTree } from '@angular/router';

import type { PuertaRespuestas } from '@nupcialis/core/rsvp/respuestas-gateway';
import type { VariantePanel } from '@nupcialis/features/panel/variante';

import { webDeLaBoda } from '../../../dominio/enlaces';

/**
 * El mensaje que Carmen manda a los novios cuando su web ya está publicada. Lo
 * puede retocar antes de mandarlo; esto es el punto de partida.
 */
export const MENSAJE_A_LOS_NOVIOS =
  '¡Hola, {novios}!\n\n' +
  'Vuestra web ya está publicada:\n{enlace}\n\n' +
  'Echadle un vistazo y, si está todo bien, ya podéis mandársela a vuestros invitados. ' +
  'Si queréis cambiar algo, decídmelo.\n\n' +
  'Un abrazo,\nVeta Estudio Creativo';

/**
 * Cómo se comportan los módulos de Nupcialis dentro del detalle de una boda de
 * Veta: sin acceso de invitados ni acompañantes, y los enlaces internos
 * apuntando a la sección de esta misma boda.
 */
export function varianteVeta(bodaId: string): VariantePanel {
  const router = inject(Router);
  const ubicacion = inject(DOCUMENT).location;
  const seccion = (s: string): UrlTree =>
    router.createUrlTree(['/webs/bodas', bodaId], { queryParams: { seccion: s } });

  return {
    enlace: (destino) => {
      switch (destino) {
        case 'map':
          return seccion('comoLlegar');
        // Ni lista de invitados, ni respuestas en el panel (solo las leen los
        // novios, §7.2), ni regalos recibidos.
        default:
          return null;
      }
    },
    accesoInvitados: false,
    // Sin fecha límite para contestar: el formulario está abierto hasta que se
    // cierre la boda (Gabriel, 2026-11-30).
    fechaLimite: false,
    acompanantes: false,
    // «Lugares» solo enlaza a «Cómo llegar», que ya es una pestaña.
    lugares: false,
    categoriasFaq: false,
    // Regalos: la cuenta sí, la lista no (Gabriel, 2026-11-30).
    listaDeRegalos: false,
    // Dos Bizum, el de cada novio (Gabriel, 2026-11-30).
    dosBizum: true,
    // Nunca en Google (V-04, cambiada el 2026-12-03): no hay nada que elegir.
    buscadores: false,
    // El título de cada sección, a la vista o no: a veces va dibujado en la
    // acuarela (Gabriel, 2026-12-17).
    ocultarTitulos: true,
    // Lo manda Carmen a los novios, una vez, con la web publicada: plegado.
    compartirWeb: {
      plegado: true,
      plantilla: MENSAJE_A_LOS_NOVIOS,
      enlace: (slug) => webDeLaBoda(ubicacion.protocol, ubicacion.host, slug),
    },
  };
}

/**
 * Las respuestas, vistas desde el panel: ninguna. Están cifradas y solo las
 * abren los novios (regla de oro 2 de Veta). El editor del formulario las usa
 * para avisar de cuántas hay antes de cambiar el tipo de una pregunta; con
 * esto no avisa, que es lo correcto: Carmen no debe saber ni cuántas hay (V-08).
 */
export const RESPUESTAS_CERRADAS: PuertaRespuestas = {
  async leer() {
    return { ok: false, fallo: { tipo: 'sin-permiso' } };
  },
  async guardar() {
    return { ok: false, fallo: { tipo: 'sin-permiso' } };
  },
  async guardarEnLote() {
    return { ok: false, fallo: { tipo: 'sin-permiso' } };
  },
};
