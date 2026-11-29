import { inject } from '@angular/core';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { ref, uploadBytesResumable } from 'firebase/storage';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';
import { FIREBASE_STORAGE } from '@nupcialis/core/firebase/storage.providers';

import type { FalloGaleria, PuertaGaleria, Resultado } from '../galeria/galeria-gateway';
import {
  TIPOS_ORIGINAL,
  leerVariantes,
  rutaOriginal,
  type Carpeta,
  type Imagen,
  type TipoOriginal,
  type UsoDeImagen,
} from '../../dominio/galeria';

/** La galería en Firestore y Storage del proyecto veta-webs. */
export function crearPuertaGaleriaFirebase(): PuertaGaleria {
  const db = inject(FIRESTORE);
  const storage = inject(FIREBASE_STORAGE);
  const carpetas = collection(db, 'carpetas');
  const galeria = collection(db, 'galeria');

  async function intentar<T>(trabajo: () => Promise<T>): Promise<Resultado<T>> {
    try {
      return { ok: true, valor: await trabajo() };
    } catch (error) {
      return { ok: false, fallo: traducir(error) };
    }
  }

  return {
    escuchar(alCambiar, alFallar) {
      let listaCarpetas: Carpeta[] | null = null;
      let listaImagenes: Imagen[] | null = null;
      const emitir = () => {
        if (listaCarpetas && listaImagenes) {
          alCambiar({ carpetas: listaCarpetas, imagenes: listaImagenes });
        }
      };
      const fallo = (e: unknown) => alFallar(traducir(e));
      const quitarA = onSnapshot(
        carpetas,
        (snap) => {
          listaCarpetas = snap.docs
            .map((d) => aCarpeta(d.id, d.data()))
            .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
          emitir();
        },
        fallo,
      );
      const quitarB = onSnapshot(
        galeria,
        (snap) => {
          listaImagenes = snap.docs
            .map((d) => aImagen(d.id, d.data()))
            .filter((i): i is Imagen => i !== null)
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
          emitir();
        },
        fallo,
      );
      return () => {
        quitarA();
        quitarB();
      };
    },

    crearCarpeta: (nombre, id) =>
      intentar(async () => {
        const r = id ? doc(carpetas, id) : doc(carpetas);
        await setDoc(r, { nombre, orden: Date.now() }, { merge: true });
        return r.id;
      }),

    renombrarCarpeta: (id, nombre) =>
      intentar(async () => {
        await updateDoc(doc(carpetas, id), { nombre });
        return null;
      }),

    borrarCarpeta: (id) =>
      intentar(async () => {
        await deleteDoc(doc(carpetas, id));
        return null;
      }),

    subir: (fichero, datos, alProgreso) =>
      intentar(async () => {
        // Primero la ficha, luego el fichero: cuando el servidor termine las
        // variantes, ya tiene dónde apuntarlas.
        const ficha = doc(galeria);
        await setDoc(ficha, {
          carpetaId: datos.carpetaId,
          nombre: datos.nombre,
          tipo: datos.tipo,
          bytes: fichero.size,
          variantes: {},
          fallida: false,
          creadaEn: serverTimestamp(),
        });
        try {
          await new Promise<void>((listo, mal) => {
            const tarea = uploadBytesResumable(
              ref(storage, rutaOriginal(ficha.id, datos.tipo)),
              fichero,
              { contentType: datos.tipo },
            );
            tarea.on(
              'state_changed',
              (s) => alProgreso(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0),
              mal,
              () => listo(),
            );
          });
        } catch (error) {
          // Sin fichero, la ficha no sirve: no se deja una imagen fantasma.
          await deleteDoc(ficha).catch(() => undefined);
          throw error;
        }
        return ficha.id;
      }),

    renombrar: (id, nombre) =>
      intentar(async () => {
        await updateDoc(doc(galeria, id), { nombre });
        return null;
      }),

    mover: (id, carpetaId) =>
      intentar(async () => {
        await updateDoc(doc(galeria, id), { carpetaId });
        return null;
      }),

    borrar: (id) =>
      intentar(async () => {
        await deleteDoc(doc(galeria, id));
        return null;
      }),

    usos: (id) =>
      intentar(async () => {
        const snap = await getDocs(
          query(collection(db, 'weddings'), where('veta.imagenesUsadas', 'array-contains', id)),
        );
        return snap.docs.map((d) => aUso(d.id, d.data()));
      }),
  };
}

function aCarpeta(id: string, d: DocumentData): Carpeta {
  return {
    id,
    nombre: typeof d['nombre'] === 'string' ? d['nombre'] : '',
    orden: typeof d['orden'] === 'number' ? d['orden'] : 0,
  };
}

function aImagen(id: string, d: DocumentData): Imagen | null {
  const tipo = d['tipo'];
  if (!(TIPOS_ORIGINAL as readonly unknown[]).includes(tipo)) return null;
  const num = (v: unknown) => (typeof v === 'number' && v > 0 ? v : null);
  return {
    id,
    carpetaId: typeof d['carpetaId'] === 'string' ? d['carpetaId'] : '',
    nombre: typeof d['nombre'] === 'string' ? d['nombre'] : id,
    ancho: num(d['ancho']),
    alto: num(d['alto']),
    bytes: num(d['bytes']) ?? 0,
    tipo: tipo as TipoOriginal,
    variantes: leerVariantes(d['variantes']),
    fallida: d['fallida'] === true,
  };
}

function aUso(weddingId: string, d: DocumentData): UsoDeImagen {
  const pareja = (d['couple'] ?? {}) as Record<string, unknown>;
  const nombres = [pareja['partnerA'], pareja['partnerB']]
    .filter((n): n is string => typeof n === 'string' && n !== '')
    .join(' & ');
  const fecha = d['weddingDate'] instanceof Timestamp ? d['weddingDate'].toDate() : null;
  const status = d['status'];
  return {
    weddingId,
    nombres: nombres || weddingId,
    fecha: fecha ? fecha.toISOString().slice(0, 10) : null,
    status: status === 'active' || status === 'archived' ? status : 'draft',
  };
}

function traducir(error: unknown): FalloGaleria {
  const codigo = (error as { code?: string } | null)?.code ?? '';
  if (/permission-denied|unauthenticated|unauthorized/.test(codigo)) return 'sin-permiso';
  if (/unavailable|deadline-exceeded|retry-limit|network/.test(codigo)) return 'red';
  return 'error';
}
