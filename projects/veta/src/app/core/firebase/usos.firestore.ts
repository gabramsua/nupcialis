import {
  Timestamp,
  collection,
  getDocs,
  query,
  where,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore';

import type { UsoEnBoda } from '../../dominio/usos';

/**
 * Las bodas que usan una imagen o una fuente, con su estado (`dominio/usos.ts`).
 * Las listas `veta.imagenesUsadas` y `veta.fuentesUsadas` las mantiene el panel
 * al guardar cada boda.
 */
export async function usosEnBodas(
  db: Firestore,
  campo: 'veta.imagenesUsadas' | 'veta.fuentesUsadas',
  id: string,
): Promise<UsoEnBoda[]> {
  const snap = await getDocs(query(collection(db, 'weddings'), where(campo, 'array-contains', id)));
  return snap.docs.map((d) => aUso(d.id, d.data()));
}

function aUso(weddingId: string, d: DocumentData): UsoEnBoda {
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
