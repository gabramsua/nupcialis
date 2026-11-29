import { inject } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { FIREBASE_FUNCTIONS } from '@nupcialis/core/firebase/functions.providers';

import type {
  FalloActivacion,
  PuertaActivacion,
  ResultadoActivacion,
} from '../confirmaciones/activacion-gateway';

export function crearPuertaActivacionFirebase(): PuertaActivacion {
  const functions = inject(FIREBASE_FUNCTIONS);
  const llamar = httpsCallable<
    { weddingId: string; reiniciar: boolean },
    { codigo: string; caducaEn: string }
  >(functions, 'vetaCrearActivacion');

  return {
    async crear(weddingId, reiniciar): Promise<ResultadoActivacion> {
      try {
        const { data } = await llamar({ weddingId, reiniciar });
        return { ok: true, codigo: data.codigo, caducaEn: data.caducaEn };
      } catch (error) {
        return { ok: false, fallo: traducirActivacion(error) };
      }
    },
  };
}

export function traducirActivacion(error: unknown): FalloActivacion {
  const e = (error ?? {}) as { code?: string; message?: string };
  if (e.code === 'functions/failed-precondition' && e.message === 'ya-activada') {
    return 'ya-activada';
  }
  if (e.code === 'functions/permission-denied' || e.code === 'functions/unauthenticated') {
    return 'sin-permiso';
  }
  if (e.code === 'functions/unavailable' || e.code === 'functions/deadline-exceeded') return 'red';
  return 'error';
}
