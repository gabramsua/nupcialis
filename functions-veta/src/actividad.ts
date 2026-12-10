/**
 * El registro de actividad del superadmin (Gabriel, 2026-12-10): cada vez que
 * alguien con sesión cambia una boda, lo de dentro de una boda o el catálogo
 * del estudio, una línea en `actividad/`.
 *
 * Se hace aquí y no en el panel para que no se pueda saltar: con dos pestañas
 * abiertas, la conexión cortada o un cliente que no colabore, el disparador
 * salta igual. Lo que escribe el servidor (proyecciones, variantes de las
 * imágenes, las respuestas de los invitados) **no** se registra: no tiene
 * usuario, y además las respuestas no deben dejar rastro aquí.
 *
 * Qué operación fue lo decide el dominio compartido (`dominio/actividad.ts`).
 * `actividad/` solo la lee el superadmin (reglas) y no la escribe nadie más.
 */

import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import {
  onDocumentWrittenWithAuthContext,
  type FirestoreAuthEvent,
} from 'firebase-functions/v2/firestore';
import type { Change, DocumentSnapshot } from 'firebase-functions/v2/firestore';

import { db } from '../../functions/src/firebase';
import {
  CATALOGOS,
  MODULOS_DE_BODA,
  accion,
  cambioVacio,
  operacionesDeBoda,
  type Operacion,
} from '../../projects/veta/src/app/dominio/actividad';
import { REGION } from './region';

type Evento = FirestoreAuthEvent<Change<DocumentSnapshot> | undefined, Record<string, string>>;

/** Correos por uid, mientras la instancia viva: no hace falta preguntarlo cada vez. */
const correos = new Map<string, string | null>();

/**
 * Quién lo hizo, si fue una persona con sesión. `null` para el servidor, el
 * sistema o una escritura sin usuario: esas no se registran.
 */
async function quien(evento: Evento): Promise<{ uid: string; email: string } | null> {
  if (evento.authType === 'service_account' || evento.authType === 'system') return null;
  const uid = evento.authId;
  if (!uid) return null;
  if (!correos.has(uid)) {
    try {
      const usuario = await getAuth().getUser(uid);
      correos.set(uid, usuario.email ?? '');
    } catch {
      // No es un usuario de Firebase Auth (una clave de API, por ejemplo).
      correos.set(uid, null);
    }
  }
  const email = correos.get(uid);
  return email === null || email === undefined ? null : { uid, email };
}

function nombreDeBoda(datos: Record<string, unknown> | undefined): string {
  const pareja = (datos?.['couple'] ?? {}) as Record<string, unknown>;
  const a = typeof pareja['partnerA'] === 'string' ? pareja['partnerA'] : '';
  const b = typeof pareja['partnerB'] === 'string' ? pareja['partnerB'] : '';
  return [a, b].filter(Boolean).join(' y ');
}

/** El nombre que se enseña de un documento del catálogo o de un módulo. */
function nombreDe(datos: Record<string, unknown> | undefined, id: string): string {
  for (const campo of ['nombre', 'name', 'label', 'question', 'title', 'titulo']) {
    const v = datos?.[campo];
    if (typeof v === 'string' && v.trim() !== '') return v.trim().slice(0, 120);
  }
  return id;
}

async function apuntar(
  persona: { uid: string; email: string },
  ops: readonly Operacion[],
  extra: { boda: { id: string; nombre: string } | null; objeto: Record<string, string> | null },
): Promise<void> {
  if (ops.length === 0) return;
  const lote = db().batch();
  for (const op of ops) {
    lote.set(db().collection('actividad').doc(), {
      cuando: FieldValue.serverTimestamp(),
      uid: persona.uid,
      email: persona.email,
      tipo: op.tipo,
      detalle: op.detalle,
      boda: extra.boda,
      objeto: extra.objeto,
    });
  }
  await lote.commit();
}

/** Las bodas: crear, publicar, cambiar de plantilla, de textos… */
export const vetaActividadBoda = onDocumentWrittenWithAuthContext(
  { document: 'weddings/{weddingId}', region: REGION },
  async (evento) => {
    const persona = await quien(evento);
    if (!persona) return;
    const antes = evento.data?.before.data();
    const despues = evento.data?.after.data();
    await apuntar(persona, operacionesDeBoda(antes, despues), {
      boda: { id: evento.params.weddingId, nombre: nombreDeBoda(despues ?? antes) },
      objeto: null,
    });
  },
);

/** Lo de dentro de una boda: preguntas frecuentes, mapa, formulario, regalos… */
export const vetaActividadModulo = onDocumentWrittenWithAuthContext(
  { document: 'weddings/{weddingId}/{modulo}/{id}', region: REGION },
  async (evento) => {
    const { weddingId, modulo, id } = evento.params;
    if (!(MODULOS_DE_BODA as readonly string[]).includes(modulo)) return;
    const persona = await quien(evento);
    if (!persona) return;
    const antes = evento.data?.before.data();
    const despues = evento.data?.after.data();
    if (cambioVacio(antes, despues)) return;
    const boda = (await db().collection('weddings').doc(weddingId).get()).data();
    await apuntar(persona, [{ tipo: 'modulo', detalle: {} }], {
      boda: { id: weddingId, nombre: nombreDeBoda(boda) },
      objeto: {
        coleccion: modulo,
        id,
        nombre: nombreDe(despues ?? antes, id),
        accion: accion(antes, despues),
      },
    });
  },
);

/** El catálogo del estudio: galería, carpetas, iglesias y haciendas, paletas… */
function deCatalogo(coleccion: (typeof CATALOGOS)[number]) {
  return onDocumentWrittenWithAuthContext(
    { document: `${coleccion}/{id}`, region: REGION },
    async (evento) => {
      const persona = await quien(evento);
      if (!persona) return;
      const antes = evento.data?.before.data();
      const despues = evento.data?.after.data();
      if (cambioVacio(antes, despues)) return;
      const id = evento.params['id'] ?? '';
      await apuntar(persona, [{ tipo: 'catalogo', detalle: {} }], {
        boda: null,
        objeto: {
          coleccion,
          id,
          nombre: nombreDe(despues ?? antes, id),
          accion: accion(antes, despues),
        },
      });
    },
  );
}

export const vetaActividadGaleria = deCatalogo('galeria');
export const vetaActividadCarpetas = deCatalogo('carpetas');
export const vetaActividadLugares = deCatalogo('lugares');
export const vetaActividadPaletas = deCatalogo('paletas');
export const vetaActividadFuentes = deCatalogo('fuentes');
export const vetaActividadPlantillasFormulario = deCatalogo('plantillasFormulario');
export const vetaActividadPlantillasFaq = deCatalogo('plantillasFaq');
export const vetaActividadAjustes = deCatalogo('ajustes');
