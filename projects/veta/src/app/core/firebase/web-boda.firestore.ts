import { inject } from '@angular/core';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';

import type { PuertaWebBoda } from '../bodas/web-boda-gateway';
import { leerFuentesDeBoda } from '../../dominio/fuentes';
import { imagenesUsadas, leerWebVeta } from '../../dominio/web-veta';

/**
 * `weddings/{id}.veta.*` con rutas con punto: no pisa el resto de `veta` (la
 * fecha de lanzamiento, la hacienda…). La portada va además a `theme`, que es
 * de donde la lee la plantilla de Nupcialis; `heroImagePath` se vacía porque
 * en Veta la imagen es de la galería, no un fichero suelto de la boda.
 */
export function crearPuertaWebBodaFirestore(): PuertaWebBoda {
  const db = inject(FIRESTORE);
  return {
    async leerDiseno(weddingId) {
      try {
        const snap = await getDoc(doc(db, 'weddings', weddingId));
        const p = snap.get('veta.paleta') as Record<string, unknown> | undefined;
        const paleta =
          p && typeof p['id'] === 'string' && Array.isArray(p['colores'])
            ? {
                id: p['id'],
                nombre: typeof p['nombre'] === 'string' ? p['nombre'] : '',
                colores: (p['colores'] as unknown[]).filter(
                  (c): c is string => typeof c === 'string',
                ),
              }
            : null;
        return { paleta, fuentes: leerFuentesDeBoda(snap.get('veta.fuentes')) };
      } catch {
        return null;
      }
    },
    async guardarDiseno(weddingId, diseno) {
      try {
        const { titulos, texto } = diseno.fuentes;
        await updateDoc(doc(db, 'weddings', weddingId), {
          'veta.paleta': diseno.paleta
            ? { ...diseno.paleta, colores: [...diseno.paleta.colores] }
            : null,
          'veta.fuentes': { titulos, texto },
          'veta.fuentesUsadas': [...new Set([titulos, texto].filter((x): x is string => !!x))],
        });
        return true;
      } catch {
        return false;
      }
    },
    async leer(weddingId) {
      try {
        return leerWebVeta((await getDoc(doc(db, 'weddings', weddingId))).get('veta'));
      } catch {
        return null;
      }
    },
    async guardar(weddingId, web, portada) {
      try {
        await updateDoc(doc(db, 'weddings', weddingId), {
          'veta.portadaId': web.portadaId,
          'veta.programa': { ...web.programa },
          'veta.comoLlegar': JSON.parse(JSON.stringify(web.comoLlegar)) as object,
          'veta.imagenesUsadas': [...imagenesUsadas(web)],
          'theme.heroImageUrl': portada.url,
          'theme.heroImagePath': null,
        });
        return true;
      } catch {
        return false;
      }
    },
  };
}
