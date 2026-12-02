import { inject } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { FIREBASE_FUNCTIONS } from '@nupcialis/core/firebase/functions.providers';
import { aPregunta } from '@nupcialis/core/firebase/rsvp-gateway.firebase';

import type {
  FalloPublico,
  PuertaConfirmacionPublica,
  Resultado,
  SobreGuardado,
} from '../confirmaciones/confirmacion-publica-gateway';
import { leerEnvoltorio, leerJwkPublica, leerSobre } from '../../dominio/forma-cifrado';

/**
 * Las invocables de las confirmaciones. Lo que vuelve se comprueba aquí con
 * las mismas funciones que usa el servidor: una clave que no es P-256, o una
 * envoltura con forma rara, no llega a WebCrypto.
 */
export function crearPuertaConfirmacionPublicaFirebase(): PuertaConfirmacionPublica {
  const functions = inject(FIREBASE_FUNCTIONS);

  async function llamar<T>(
    nombre: string,
    datos: Record<string, unknown>,
    /** `undefined` si la respuesta no tiene la forma esperada. */
    leer: (respuesta: Record<string, unknown>) => T | undefined,
  ): Promise<Resultado<T>> {
    try {
      const { data } = await httpsCallable(functions, nombre)(datos);
      const valor = leer((data ?? {}) as Record<string, unknown>);
      return valor === undefined ? { ok: false, fallo: 'error' } : { ok: true, valor };
    } catch (error) {
      return { ok: false, fallo: traducirPublico(error) };
    }
  }

  return {
    formulario: (slug) =>
      llamar('vetaFormularioAbierto', { slug }, (r) => ({
        abierto: r['abierto'] === true,
        clavePublica: leerJwkPublica(r['clavePublica']),
        preguntas: (Array.isArray(r['preguntas']) ? r['preguntas'] : []).flatMap(aPregunta),
      })),

    enviar: (slug, sobre) => llamar('vetaEnviarRespuesta', { slug, sobre }, () => null),

    activar: (slug, codigo, llaves) =>
      llamar('vetaActivarRespuestas', { slug, codigo, llaves }, () => null),

    leer: (slug, id) =>
      llamar('vetaLeerRespuestas', { slug, id }, (r) => {
        const clavePublica = leerJwkPublica(r['clavePublica']);
        const clavePrivadaEnvuelta = leerEnvoltorio(r['clavePrivadaEnvuelta']);
        if (!clavePublica || !clavePrivadaEnvuelta) return undefined;
        return {
          clavePublica,
          clavePrivadaEnvuelta,
          activadoEn: typeof r['activadoEn'] === 'string' ? r['activadoEn'] : null,
          preguntas: (Array.isArray(r['preguntas']) ? r['preguntas'] : []).flatMap(conCampo),
          sobres: (Array.isArray(r['sobres']) ? r['sobres'] : []).flatMap(aSobreGuardado),
        };
      }),

    regenerar: (slug, id, nuevo) => llamar('vetaRegenerarEnlace', { slug, id, nuevo }, () => null),
  };
}

function aSobreGuardado(crudo: unknown): readonly SobreGuardado[] {
  if (crudo === null || typeof crudo !== 'object') return [];
  const s = crudo as Record<string, unknown>;
  if (typeof s['id'] !== 'string') return [];
  return [
    {
      id: s['id'],
      creadoEn: typeof s['creadoEn'] === 'string' ? s['creadoEn'] : null,
      sobre: leerSobre(s['sobre']),
    },
  ];
}

export function traducirPublico(error: unknown): FalloPublico {
  const e = (error ?? {}) as { code?: string; message?: string };
  switch (e.code) {
    case 'functions/permission-denied':
      return 'no-vale';
    case 'functions/resource-exhausted':
      return e.message === 'Demasiadas peticiones.' ? 'demasiadas' : 'lleno';
    case 'functions/unauthenticated':
      return 'sin-verificar';
    case 'functions/unavailable':
    case 'functions/deadline-exceeded':
      return 'red';
    default:
      return 'error';
  }
}

/** `aPregunta` de Nupcialis, más el `mapsTo` que manda `vetaLeerRespuestas`. */
function conCampo(cruda: unknown) {
  const mapsTo =
    cruda !== null &&
    typeof cruda === 'object' &&
    typeof (cruda as { mapsTo?: unknown }).mapsTo === 'string'
      ? (cruda as { mapsTo: string }).mapsTo
      : null;
  return aPregunta(cruda).map((p) => ({ ...p, mapsTo }));
}
