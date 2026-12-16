import { inject } from '@angular/core';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';

import type { PuertaPaletas, ResultadoEscrituraPaleta } from '../paletas/paletas-gateway';
import { normalizarHex, type PaletaDelEstudio } from '../../dominio/paletas';

/** La biblioteca de paletas de Carmen en Firestore (`paletas/{id}`). */
export function crearPuertaPaletasFirestore(): PuertaPaletas {
  const db = inject(FIRESTORE);
  const paletas = collection(db, 'paletas');

  return {
    async listar() {
      try {
        const snap = await getDocs(paletas);
        const lista = snap.docs
          .map((d) => aPaleta(d.id, d.data()))
          .filter((p): p is PaletaDelEstudio => p !== null)
          .sort((a, b) => a.orden - b.orden);
        return { ok: true, paletas: lista };
      } catch (error) {
        return { ok: false, fallo: traducir(error) };
      }
    },
    async guardar(datos) {
      return escribir(async () => {
        const ref = datos.id ? doc(paletas, datos.id) : doc(paletas);
        await setDoc(ref, {
          nombre: datos.nombre,
          colores: [...datos.colores],
          orden: datos.orden,
        });
      });
    },
    async borrar(id) {
      return escribir(() => deleteDoc(doc(paletas, id)));
    },
    async reordenar(ids) {
      return escribir(async () => {
        const lote = writeBatch(db);
        ids.forEach((id, i) => lote.update(doc(paletas, id), { orden: i + 1 }));
        await lote.commit();
      });
    },
  };
}

/** Frontera de confianza: un color que no se lee se queda fuera, no rompe la pantalla. */
export function aPaleta(id: string, d: DocumentData): PaletaDelEstudio | null {
  const nombre = typeof d['nombre'] === 'string' ? d['nombre'] : '';
  const colores = Array.isArray(d['colores'])
    ? d['colores']
        .map((c) => (typeof c === 'string' ? normalizarHex(c) : null))
        .filter((c): c is string => c !== null)
    : [];
  if (!nombre || colores.length === 0) return null;
  return { id, nombre, colores, orden: typeof d['orden'] === 'number' ? d['orden'] : 0 };
}

async function escribir(accion: () => Promise<void>): Promise<ResultadoEscrituraPaleta> {
  try {
    await accion();
    return { ok: true };
  } catch (error) {
    return { ok: false, fallo: traducir(error) };
  }
}

function traducir(error: unknown): 'sin-permiso' | 'red' | 'error' {
  // En la consola, con su código: es lo que hay que mirar cuando Carmen dice
  // que algo no se guarda.
  console.error('[paletas]', error);
  const codigo = (error as { code?: string } | null)?.code;
  if (codigo === 'permission-denied' || codigo === 'unauthenticated') return 'sin-permiso';
  if (codigo === 'unavailable' || codigo === 'deadline-exceeded') return 'red';
  return 'error';
}
