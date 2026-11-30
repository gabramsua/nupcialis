import { inject } from '@angular/core';
import { Router, type UrlTree } from '@angular/router';

import type { PuertaRespuestas } from '@nupcialis/core/rsvp/respuestas-gateway';
import type { VariantePanel } from '@nupcialis/features/panel/variante';

/**
 * Cómo se comportan los módulos de Nupcialis dentro del detalle de una boda de
 * Veta: sin acceso de invitados ni acompañantes, y los enlaces internos
 * apuntando a la sección de esta misma boda.
 */
export function varianteVeta(bodaId: string): VariantePanel {
  const router = inject(Router);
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
    acompanantes: false,
    // «Lugares» solo enlaza a «Cómo llegar», que ya es una pestaña.
    lugares: false,
    categoriasFaq: false,
    // Regalos: la cuenta sí, la lista no (Gabriel, 2026-11-30).
    listaDeRegalos: false,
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
