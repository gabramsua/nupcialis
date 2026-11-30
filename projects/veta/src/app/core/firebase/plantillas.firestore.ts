import { inject } from '@angular/core';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  writeBatch,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';

import { faqsVeta, preguntasVeta } from '../../dominio/semillas';

/**
 * Las plantillas del estudio (REQUISITOS de Veta §6.1 y §6.2): las preguntas
 * del formulario y las FAQ con las que **nace** cada boda.
 *
 * - `plantillasFormulario/{id}` y `plantillasFaq/{id}`, con la misma forma que
 *   `formQuestions` y `faqs` de una boda: las edita el mismo editor de Nupcialis.
 * - `ajustes/plantillas` dice si ya se sembraron con las de fábrica. Así una
 *   plantilla que Carmen vacía a propósito se queda vacía, y no vuelve a
 *   llenarse sola.
 */
export type TipoPlantilla = 'formulario' | 'faqs';

export const COLECCION_PLANTILLA: Record<TipoPlantilla, string> = {
  formulario: 'plantillasFormulario',
  faqs: 'plantillasFaq',
};

export function coleccionDePlantilla(tipo: TipoPlantilla) {
  return (db: Firestore) => collection(db, COLECCION_PLANTILLA[tipo]);
}

function deFabrica(tipo: TipoPlantilla): { id: string | null; datos: DocumentData }[] {
  return tipo === 'formulario'
    ? preguntasVeta().map(({ key, ...p }) => ({
        id: key,
        datos: { ...p, options: [...p.options] },
      }))
    : faqsVeta().map((f) => ({ id: null, datos: { ...f } }));
}

/** Siembra la plantilla con las de fábrica la primera vez que se abre. */
export async function iniciarPlantilla(db: Firestore, tipo: TipoPlantilla): Promise<void> {
  const marca = doc(db, 'ajustes', 'plantillas');
  if ((await getDoc(marca)).get(tipo) === true) return;
  const col = collection(db, COLECCION_PLANTILLA[tipo]);
  const lote = writeBatch(db);
  // Si ya había algo (de antes de la marca), se respeta.
  if ((await getDocs(col)).empty) {
    for (const { id, datos } of deFabrica(tipo)) lote.set(id ? doc(col, id) : doc(col), datos);
  }
  lote.set(marca, { [tipo]: true }, { merge: true });
  await lote.commit();
}

/**
 * Lo que se copia en una boda nueva: la plantilla tal y como esté, o las de
 * fábrica si nunca se ha abierto. Copia, no referencia (§4.1).
 */
export async function leerPlantilla(
  db: Firestore,
  tipo: TipoPlantilla,
): Promise<{ id: string | null; datos: DocumentData }[]> {
  const iniciada = (await getDoc(doc(db, 'ajustes', 'plantillas'))).get(tipo) === true;
  if (!iniciada) return deFabrica(tipo);
  const snap = await getDocs(collection(db, COLECCION_PLANTILLA[tipo]));
  return snap.docs.map((d) => ({ id: d.id, datos: d.data() }));
}

/** Para las pantallas: siembra con el Firestore del inyector. */
export function crearIniciadorDePlantillas(): (tipo: TipoPlantilla) => Promise<void> {
  const db = inject(FIRESTORE);
  return (tipo) => iniciarPlantilla(db, tipo);
}
