import { inject } from '@angular/core';
import { doc, getDoc } from 'firebase/firestore';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';

import { leerWebVetaPublica, type WebVetaPublica } from '../../dominio/web-veta';

/** Lee `weddings/{id}/public/veta`. Se llama en un contexto de inyección. */
export function crearLectorWebVeta(): (weddingId: string) => Promise<WebVetaPublica> {
  const db = inject(FIRESTORE);
  return async (weddingId) =>
    leerWebVetaPublica((await getDoc(doc(db, 'weddings', weddingId, 'public', 'veta'))).data());
}
