import { readFileSync } from 'node:fs';
import { RulesTestEnvironment, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import type { Firestore } from 'firebase/firestore';

/**
 * Batería de reglas de Veta (`projects/veta/firebase/firestore.rules`).
 *
 * Mismo montaje que la de Nupcialis (`tests/rules`), con su propio emulador en
 * el 8081 y su propio id de usar y tirar: no toca `veta-webs`.
 */
export const PROJECT_ID = 'veta-rules-test';

export const BODA = 'boda-pablo-ana';
export const SLUG = 'pabloyana';

function asFirestore(db: unknown): Firestore {
  return db as Firestore;
}

export async function crearEntorno(): Promise<RulesTestEnvironment> {
  return initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync('projects/veta/firebase/firestore.rules', 'utf8'),
      host: '127.0.0.1',
      port: 8081,
    },
  });
}

/** Carmen. */
export function estudio(env: RulesTestEnvironment): Firestore {
  return asFirestore(env.authenticatedContext('carmen', { estudio: true }).firestore());
}

/** Gabriel. */
export function superadmin(env: RulesTestEnvironment): Firestore {
  return asFirestore(env.authenticatedContext('gabriel', { superadmin: true }).firestore());
}

/** Un invitado o cualquiera con el enlace: sin sesión. */
export function anonimo(env: RulesTestEnvironment): Firestore {
  return asFirestore(env.unauthenticatedContext().firestore());
}

/**
 * Alguien con cuenta en el Auth de Veta pero sin claim. Importa: cualquiera
 * puede crearse una cuenta con correo y contraseña si el proveedor está activo.
 */
export function conCuentaSinClaim(env: RulesTestEnvironment): Firestore {
  return asFirestore(env.authenticatedContext('desconocido', {}).firestore());
}

/** Alguien con un claim de Nupcialis: no vale aquí. */
export function parejaDeNupcialis(env: RulesTestEnvironment): Firestore {
  return asFirestore(
    env.authenticatedContext('pareja', { weddingId: BODA, role: 'owner' }).firestore(),
  );
}

/** Siembra una boda con su slug saltándose las reglas. */
export async function sembrarBoda(env: RulesTestEnvironment): Promise<void> {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc(`weddings/${BODA}`).set({ slug: SLUG, status: 'draft' });
    await db.doc(`slugs/${SLUG}`).set({ weddingId: BODA, status: 'active' });
    await db.doc(`weddings/${BODA}/public/site`).set({ status: 'active' });
    await db.doc(`weddings/${BODA}/sobres/s1`).set({ ct: 'cifrado' });
    await db.doc(`weddings/${BODA}/privado/respuestas`).set({ idHash: 'x' });
    await db.doc(`weddings/${BODA}/faqs/f1`).set({ question: '¿Hay parking?' });
    await db.doc('paletas/olivo').set({ nombre: 'Olivo' });
  });
}
