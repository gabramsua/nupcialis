import { inject } from '@angular/core';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';

import type { PuertaWebBoda } from '../bodas/web-boda-gateway';
import { leerFuentesDeBoda, type FuentesDeBoda } from '../../dominio/fuentes';
import { fuentesDeTextos, leerTextosBoda, type TextosBoda } from '../../dominio/textos-boda';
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
        const ref = doc(db, 'weddings', weddingId);
        const snap = await getDoc(ref);
        const textos = leerTextosBoda(snap.get('veta.textos'), snap.get('veta.comoLlegar.texto'));
        await updateDoc(ref, {
          'veta.paleta': diseno.paleta
            ? { ...diseno.paleta, colores: [...diseno.paleta.colores] }
            : null,
          'veta.fuentes': { titulos, texto },
          'veta.fuentesUsadas': usadas(diseno.fuentes, textos),
        });
        return true;
      } catch {
        return false;
      }
    },
    async leerTextos(weddingId) {
      try {
        const snap = await getDoc(doc(db, 'weddings', weddingId));
        // El texto de «Cómo llegar» de antes, si aún no tiene el nuevo.
        return leerTextosBoda(snap.get('veta.textos'), snap.get('veta.comoLlegar.texto'));
      } catch {
        return null;
      }
    },
    async guardarTextos(weddingId, textos) {
      try {
        const ref = doc(db, 'weddings', weddingId);
        const fuentes = leerFuentesDeBoda((await getDoc(ref)).get('veta.fuentes'));
        await updateDoc(ref, {
          'veta.textos': JSON.parse(JSON.stringify(textos)) as object,
          'veta.fuentesUsadas': usadas(fuentes, textos),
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
          'veta.portada': { ...web.portada },
          'veta.fondo': { ...web.fondo },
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

/** Todas las fuentes que usa la boda: diseño y textos, sin repetir. */
function usadas(fuentes: FuentesDeBoda, textos: TextosBoda): string[] {
  return [
    ...new Set(
      [fuentes.titulos, fuentes.texto, ...fuentesDeTextos(textos)].filter((x): x is string => !!x),
    ),
  ].sort();
}
