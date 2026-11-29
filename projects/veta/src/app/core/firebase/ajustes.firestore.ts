import { inject } from '@angular/core';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';

import type { PuertaAjustes } from '../ajustes/ajustes-gateway';
import { UMBRALES_POR_DEFECTO, leerUmbrales } from '../../dominio/avisos';

/** `ajustes/avisos` y `ajustes/recordados`. Si no existen o no se pueden leer, los valores por defecto. */
export function crearPuertaAjustesFirestore(): PuertaAjustes {
  const db = inject(FIRESTORE);
  const ref = doc(db, 'ajustes', 'avisos');
  const recordados = doc(db, 'ajustes', 'recordados');
  return {
    async leerAutobus() {
      try {
        return (await getDoc(recordados)).get('autobusEnComoLlegar') === true;
      } catch {
        return false;
      }
    },
    async guardarAutobus(mostrar) {
      try {
        await setDoc(recordados, { autobusEnComoLlegar: mostrar }, { merge: true });
        return true;
      } catch {
        return false;
      }
    },
    async leerUmbrales() {
      try {
        const snap = await getDoc(ref);
        return leerUmbrales(snap.data());
      } catch {
        return UMBRALES_POR_DEFECTO;
      }
    },
    async guardarUmbrales(umbrales) {
      try {
        await setDoc(ref, { ...umbrales });
        return true;
      } catch {
        return false;
      }
    },
  };
}
