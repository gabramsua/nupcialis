/**
 * Lo que el panel del superadmin no puede leer por su cuenta (Gabriel,
 * 2026-12-10):
 *
 * - `vetaRegistrarAcceso`: el panel la llama una vez por sesión del navegador
 *   y deja una línea en `accesos/`, con el tipo de dispositivo. Para el
 *   estudio y el superadmin. Carmen no ve este registro.
 * - `vetaEstadisticas`: cuántas respuestas tiene cada boda (solo el número:
 *   los sobres están cifrados y nadie los puede leer) y quién tiene acceso al
 *   panel, con su último acceso según Firebase Auth. Solo el superadmin.
 */

import { getAuth } from 'firebase-admin/auth';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';

import { EXIGIR_APP_CHECK, db } from '../../functions/src/firebase';
import { dispositivoDe, type Dispositivo } from '../../projects/veta/src/app/dominio/accesos';
import { REGION } from './region';

const OPCIONES = { region: REGION, enforceAppCheck: EXIGIR_APP_CHECK } as const;

/** Dos accesos de la misma persona a menos de esto son el mismo. */
const MISMO_ACCESO_MS = 10 * 60_000;

function sesion(peticion: CallableRequest<unknown>, soloSuperadmin: boolean) {
  const token = peticion.auth?.token;
  if (!peticion.auth || !token) throw new HttpsError('unauthenticated', 'Hay que iniciar sesión.');
  const esSuper = token['superadmin'] === true;
  if (soloSuperadmin ? !esSuper : !esSuper && token['estudio'] !== true) {
    throw new HttpsError('permission-denied', 'No tienes permiso para esta operación.');
  }
  return {
    uid: peticion.auth.uid,
    email: typeof token.email === 'string' ? token.email : '',
    rol: esSuper ? 'superadmin' : 'estudio',
  };
}

export const vetaRegistrarAcceso = onCall(OPCIONES, async (peticion) => {
  const quien = sesion(peticion, false);
  const agente = String(peticion.rawRequest.headers['user-agent'] ?? '');
  const dispositivo: Dispositivo = dispositivoDe(agente);

  const ultimo = await db()
    .collection('accesos')
    .where('uid', '==', quien.uid)
    .orderBy('cuando', 'desc')
    .limit(1)
    .get();
  const anterior = ultimo.docs[0]?.get('cuando') as Timestamp | undefined;
  if (anterior && Date.now() - anterior.toMillis() < MISMO_ACCESO_MS) return { ok: true };

  await db().collection('accesos').add({
    cuando: FieldValue.serverTimestamp(),
    uid: quien.uid,
    email: quien.email,
    rol: quien.rol,
    dispositivo,
  });
  return { ok: true };
});

export const vetaEstadisticas = onCall(OPCIONES, async (peticion) => {
  sesion(peticion, true);

  const bodas = await db().collection('weddings').select().get();
  const respuestas: Record<string, number> = {};
  await Promise.all(
    bodas.docs.map(async (b) => {
      const cuenta = await b.ref.collection('sobres').count().get();
      respuestas[b.id] = cuenta.data().count;
    }),
  );

  // Quién tiene acceso al panel, con su último acceso. No hay muchos usuarios:
  // la lista entera cabe en una página.
  const usuarios: {
    email: string;
    rol: string;
    ultimoAcceso: string | null;
    creado: string | null;
  }[] = [];
  let pagina: string | undefined;
  do {
    const lista = await getAuth().listUsers(1000, pagina);
    for (const u of lista.users) {
      const claims = u.customClaims ?? {};
      const rol =
        claims['superadmin'] === true
          ? 'superadmin'
          : claims['estudio'] === true
            ? 'estudio'
            : null;
      if (!rol) continue;
      usuarios.push({
        email: u.email ?? '',
        rol,
        ultimoAcceso: u.metadata.lastRefreshTime ?? u.metadata.lastSignInTime ?? null,
        creado: u.metadata.creationTime ?? null,
      });
    }
    pagina = lista.pageToken;
  } while (pagina);

  return { respuestas, usuarios };
});
