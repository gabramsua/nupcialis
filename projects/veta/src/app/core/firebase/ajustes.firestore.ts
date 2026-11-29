import { inject } from '@angular/core';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';

import type { PuertaAjustes } from '../ajustes/ajustes-gateway';
import { UMBRALES_POR_DEFECTO, leerUmbrales } from '../../dominio/avisos';

/** `ajustes/avisos`. Si no existe o no se puede leer, los valores por defecto. */
export function crearPuertaAjustesFirestore(): PuertaAjustes {
  const ref = doc(inject(FIRESTORE), 'ajustes', 'avisos');
  return {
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
