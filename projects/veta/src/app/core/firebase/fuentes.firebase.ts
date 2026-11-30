import { inject } from '@angular/core';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getCountFromServer,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, ref, uploadBytes } from 'firebase/storage';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';
import { FIREBASE_STORAGE } from '@nupcialis/core/firebase/storage.providers';

import type { FalloFuentes, PuertaFuentes, ResultadoFuentes } from '../fuentes/fuentes-gateway';
import { leerFuenteGuardada, rutaOriginalFuente } from '../../dominio/fuentes';

/** `fuentes/{id}` en Firestore y sus ficheros en Storage. */
export function crearPuertaFuentesFirebase(): PuertaFuentes {
  const db = inject(FIRESTORE);
  const storage = inject(FIREBASE_STORAGE);
  const coleccion = collection(db, 'fuentes');

  async function intentar<T>(trabajo: () => Promise<T>): Promise<ResultadoFuentes<T>> {
    try {
      return { ok: true, valor: await trabajo() };
    } catch (error) {
      return { ok: false, fallo: traducir(error) };
    }
  }

  return {
    escuchar(alCambiar, alFallar) {
      return onSnapshot(
        coleccion,
        (snap) =>
          alCambiar(
            snap.docs
              .map((d) => leerFuenteGuardada(d.id, d.data()))
              .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
          ),
        (e) => alFallar(traducir(e)),
      );
    },

    subir: (nombre, archivos, fuenteId) =>
      intentar(async () => {
        const ficha = fuenteId ? doc(coleccion, fuenteId) : doc(coleccion);
        // Primero las entradas (peso y estilo, sin URL), luego los ficheros: el
        // servidor solo tiene que apuntar la URL de cada uno al convertirlo.
        const entradas = archivos.map((a) => ({ archivo: a, id: doc(coleccion).id }));
        const ficheros = Object.fromEntries(
          entradas.map((e) => [
            e.id,
            { peso: e.archivo.peso, estilo: e.archivo.estilo, url: null, fallido: false },
          ]),
        );
        await setDoc(
          ficha,
          fuenteId ? { ficheros } : { nombre, ficheros, creadaEn: serverTimestamp() },
          { merge: true },
        );
        await Promise.all(
          entradas.map((e) =>
            uploadBytes(
              ref(storage, rutaOriginalFuente(ficha.id, e.id, e.archivo.ext)),
              e.archivo.fichero,
              { contentType: 'application/octet-stream' },
            ),
          ),
        );
        return ficha.id;
      }),

    renombrar: (id, nombre) =>
      intentar(async () => {
        await updateDoc(doc(coleccion, id), { nombre });
        return null;
      }),

    cambiarFichero: (id, archivoId, cambio) =>
      intentar(async () => {
        await updateDoc(doc(coleccion, id), {
          [`ficheros.${archivoId}.peso`]: cambio.peso,
          [`ficheros.${archivoId}.estilo`]: cambio.estilo,
        });
        return null;
      }),

    quitarFichero: (id, archivoId) =>
      intentar(async () => {
        await updateDoc(doc(coleccion, id), { [`ficheros.${archivoId}`]: deleteField() });
        // El WOFF2 publicado lo borra quien pueda (no el estudio: es solo
        // lectura); el original, sí. Lo que quede se va al borrar la fuente.
        for (const ext of ['ttf', 'otf', 'woff', 'woff2'] as const) {
          await deleteObject(ref(storage, rutaOriginalFuente(id, archivoId, ext))).catch(
            () => undefined,
          );
        }
        return null;
      }),

    borrar: (id) =>
      intentar(async () => {
        await deleteDoc(doc(coleccion, id));
        return null;
      }),

    usos: (id) =>
      intentar(async () => {
        const snap = await getCountFromServer(
          query(collection(db, 'weddings'), where('veta.fuentesUsadas', 'array-contains', id)),
        );
        return snap.data().count;
      }),
  };
}

function traducir(error: unknown): FalloFuentes {
  const codigo = (error as { code?: string } | null)?.code ?? '';
  if (/permission-denied|unauthenticated|unauthorized/.test(codigo)) return 'sin-permiso';
  if (/unavailable|deadline-exceeded|retry-limit|network/.test(codigo)) return 'red';
  return 'error';
}
