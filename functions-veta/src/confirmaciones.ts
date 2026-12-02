/**
 * Las confirmaciones de Veta: abiertas, cifradas y activadas por los novios con
 * un QR (REQUISITOS de Veta §7).
 *
 * Lo que este fichero **no puede hacer**, a propósito: leer una respuesta. Solo
 * maneja sobres cerrados, la clave pública y la privada **envuelta**. El
 * secreto que la abre vive detrás del `#` del enlace de los novios y no llega
 * nunca aquí (regla de oro 2 de Veta).
 *
 * Seis funciones:
 *
 * - `vetaCrearActivacion` (estudio): un código de un solo uso para el QR.
 * - `vetaActivarRespuestas` (novios, sin sesión): canjea el código por las
 *   claves que ha creado su navegador.
 * - `vetaFormularioAbierto` (invitado, sin sesión): las preguntas y la clave
 *   pública con la que sellar.
 * - `vetaEnviarRespuesta` (invitado, sin sesión): guarda un sobre.
 * - `vetaLeerRespuestas` (novios, con el id de su enlace): los sobres y la
 *   clave envuelta, para abrirlos en su navegador.
 * - `vetaRegenerarEnlace` (novios, con el id viejo): cambia el envoltorio.
 *
 * Todas con App Check. Las públicas, con límite por IP y respuestas de fallo
 * genéricas: no se distingue «no existe» de «no coincide».
 */

import { createHash, randomBytes } from 'node:crypto';

import { FieldValue, Timestamp, type DocumentReference } from 'firebase-admin/firestore';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';

import { preguntasPara } from '../../functions/src/dominio/formulario';
import { EXIGIR_APP_CHECK, db } from '../../functions/src/firebase';
import { leerPreguntas } from '../../functions/src/infra/formulario';
import { claveIntentos, ipDe } from '../../functions/src/infra/ip';
import {
  leerEnvoltorio,
  leerIdHash,
  leerLlaves,
  leerSobre,
  leerToken,
} from '../../projects/veta/src/app/dominio/forma-cifrado';
import {
  estadoAdmite,
  type UsoPublico,
} from '../../projects/veta/src/app/dominio/estado-para-los-novios';
import {
  LIMITES,
  decidir,
  leerVentana,
  type Limite,
} from '../../projects/veta/src/app/dominio/limite';
import { REGION } from './region';

/** El QR caduca a los 30 días: si los novios no lo han usado, Carmen genera otro. */
const VIGENCIA_ACTIVACION_MS = 30 * 24 * 60 * 60 * 1000;

/** Una boda no recibe más sobres que esto. Ninguna boda tiene tantos invitados. */
const MAX_SOBRES = 3000;

const OPCIONES = { region: REGION, enforceAppCheck: EXIGIR_APP_CHECK } as const;

// ── Para el estudio ──────────────────────────────────────────────────────────

interface EntradaActivacion {
  readonly weddingId?: unknown;
  /**
   * Nuevo código aunque ya esté activada (V-12). **No borra nada**: las llaves de
   * antes se archivan y sus respuestas siguen abriéndose con el enlace de antes.
   */
  readonly reiniciar?: unknown;
}

export const vetaCrearActivacion = onCall<EntradaActivacion>(OPCIONES, async (peticion) => {
  exigirEstudio(peticion);
  const weddingId = typeof peticion.data?.weddingId === 'string' ? peticion.data.weddingId : '';
  const boda = db().collection('weddings').doc(weddingId);
  if (!weddingId || !(await boda.get()).exists) {
    throw new HttpsError('not-found', 'No existe esa boda.');
  }

  const respuestas = boda.collection('privado').doc('respuestas');
  if ((await respuestas.get()).exists) {
    if (peticion.data?.reiniciar !== true) {
      throw new HttpsError('failed-precondition', 'ya-activada');
    }
    // Reiniciar (V-12) **nunca pierde respuestas**: las llaves de ahora se
    // archivan en `privado/llaves-<generación>` y los sobres se quedan donde
    // están, marcados con su generación. Si los novios encuentran el enlace
    // viejo, sigue abriendo las suyas.
    await db().runTransaction(async (tx) => {
      const actuales = await tx.get(respuestas);
      if (!actuales.exists) return;
      const gen = generacionDe(actuales.data());
      tx.set(boda.collection('privado').doc(`llaves-${gen}`), {
        ...actuales.data(),
        archivadaEn: FieldValue.serverTimestamp(),
      });
      tx.delete(respuestas);
      tx.update(boda, { 'veta.respuestasActivadasEn': FieldValue.delete() });
    });
  }
  const siguiente = (await ultimaGeneracion(boda)) + 1;

  const codigo = randomBytes(32).toString('base64url');
  const caducaEn = Timestamp.fromMillis(Date.now() + VIGENCIA_ACTIVACION_MS);
  await boda
    .collection('privado')
    .doc('activacion')
    .set({
      codigoHash: sha256(codigo),
      caducaEn,
      usadoEn: null,
      generacion: siguiente,
      creadoEn: FieldValue.serverTimestamp(),
    });

  // El código sale una vez, para pintar el QR. No se guarda en claro.
  return { codigo, caducaEn: caducaEn.toDate().toISOString() };
});

// ── Para los novios ──────────────────────────────────────────────────────────

interface EntradaActivar {
  readonly slug?: unknown;
  readonly codigo?: unknown;
  readonly llaves?: unknown;
}

export const vetaActivarRespuestas = onCall<EntradaActivar>(OPCIONES, async (peticion) => {
  const boda = await bodaDelSlug(peticion.data?.slug, 'activar');
  await limitar(peticion, boda, 'activar', LIMITES.activar);

  const codigo = leerToken(peticion.data?.codigo);
  const llaves = leerLlaves(peticion.data?.llaves);
  if (!codigo || !llaves) throw noVale();

  const activacion = boda.collection('privado').doc('activacion');
  const respuestas = boda.collection('privado').doc('respuestas');

  const activadoEn = await db().runTransaction(async (tx) => {
    const [a, r] = await Promise.all([tx.get(activacion), tx.get(respuestas)]);
    const datos = a.data();
    const caduca = datos?.['caducaEn'];
    if (
      !datos ||
      datos['codigoHash'] !== sha256(codigo) ||
      datos['usadoEn'] != null ||
      !(caduca instanceof Timestamp) ||
      caduca.toMillis() < Date.now() ||
      r.exists
    ) {
      throw noVale();
    }

    const ahora = Timestamp.now();
    tx.set(respuestas, { ...llaves, activadoEn: ahora, generacion: generacionDe(datos) });
    tx.update(activacion, { usadoEn: ahora });
    tx.update(boda, { 'veta.respuestasActivadasEn': ahora });
    return ahora;
  });

  return { activadoEn: activadoEn.toDate().toISOString() };
});

interface EntradaEnlace {
  readonly slug?: unknown;
  /** El id del enlace de los novios (la mitad que sí viaja). */
  readonly id?: unknown;
}

export const vetaLeerRespuestas = onCall<EntradaEnlace>(OPCIONES, async (peticion) => {
  const boda = await bodaDelSlug(peticion.data?.slug, 'leer');
  await limitar(peticion, boda, 'leer', LIMITES.leer);
  const { datos: llaves } = await llavesSiElIdVale(boda, peticion.data?.id);
  const generacion = generacionDe(llaves);

  const [todos, preguntas] = await Promise.all([
    boda.collection('sobres').orderBy('creadoEn').get(),
    leerPreguntas(boda.id),
  ]);
  // Solo los de su generación: con otra llave no se abrirían.
  const sobres = todos.docs.filter((d) => generacionDe(d.data()) === generacion);

  return {
    // La pública no es secreta, y hace falta para regenerar el enlace.
    clavePublica: llaves['clavePublica'],
    clavePrivadaEnvuelta: llaves['clavePrivadaEnvuelta'],
    activadoEn: fechaIso(llaves['activadoEn']),
    // Todas las preguntas, también las apagadas: hacen falta para poner
    // nombre a las columnas de respuestas que se dieron antes de apagarlas.
    preguntas: preguntas.map((p) => ({
      id: p.id,
      label: p.label,
      type: p.type,
      options: p.options,
      order: p.order,
      // Qué papel tiene (asistencia, menú, autobús…): el explorador de los
      // novios lo usa para destacarlas.
      mapsTo: p.mapsTo ?? null,
    })),
    sobres: sobres.map((d) => ({
      id: d.id,
      creadoEn: fechaIso(d.get('creadoEn')),
      sobre: leerSobre(d.data()),
    })),
  };
});

interface EntradaRegenerar extends EntradaEnlace {
  readonly nuevo?: unknown;
}

export const vetaRegenerarEnlace = onCall<EntradaRegenerar>(OPCIONES, async (peticion) => {
  const boda = await bodaDelSlug(peticion.data?.slug, 'leer');
  await limitar(peticion, boda, 'leer', LIMITES.leer);
  const { ref } = await llavesSiElIdVale(boda, peticion.data?.id);

  const nuevo = peticion.data?.nuevo as Record<string, unknown> | undefined;
  const clavePrivadaEnvuelta = leerEnvoltorio(nuevo?.['clavePrivadaEnvuelta']);
  const idHash = leerIdHash(nuevo?.['idHash']);
  if (!clavePrivadaEnvuelta || !idHash) throw noVale();

  // La clave pública no se toca: los invitados siguen sellando igual y las
  // respuestas viejas siguen abriéndose con la misma privada.
  // También vale con un enlace de una generación archivada: se cambia esa.
  await ref.update({ clavePrivadaEnvuelta, idHash });
  return { ok: true };
});

// ── Para los invitados ───────────────────────────────────────────────────────

interface EntradaFormulario {
  readonly slug?: unknown;
}

export const vetaFormularioAbierto = onCall<EntradaFormulario>(OPCIONES, async (peticion) => {
  const boda = await bodaDelSlug(peticion.data?.slug, 'invitados');
  const respuestas = await boda.collection('privado').doc('respuestas').get();
  if (!respuestas.exists) return { abierto: false, preguntas: [], clavePublica: null };

  const preguntas = preguntasPara(await leerPreguntas(boda.id), false);
  return {
    abierto: true,
    clavePublica: respuestas.get('clavePublica') as unknown,
    preguntas: preguntas.map((p) => ({
      id: p.id,
      label: p.label,
      helpText: p.helpText,
      type: p.type,
      options: p.options,
      required: p.required,
      visibleIf: p.visibleIf,
      order: p.order,
    })),
  };
});

interface EntradaEnviar {
  readonly slug?: unknown;
  readonly sobre?: unknown;
}

export const vetaEnviarRespuesta = onCall<EntradaEnviar>(OPCIONES, async (peticion) => {
  const boda = await bodaDelSlug(peticion.data?.slug, 'invitados');
  await limitar(peticion, boda, 'enviar', LIMITES.enviar);

  const sobre = leerSobre(peticion.data?.sobre);
  if (!sobre) throw new HttpsError('invalid-argument', 'La respuesta no tiene la forma esperada.');

  // Sin activar no hay clave con la que se haya podido sellar: no se admite.
  const actuales = await boda.collection('privado').doc('respuestas').get();
  if (!actuales.exists) throw noVale();

  const cuantos = await boda.collection('sobres').count().get();
  if (cuantos.data().count >= MAX_SOBRES) {
    throw new HttpsError('resource-exhausted', 'Esta boda no admite más respuestas.');
  }

  await boda.collection('sobres').add({
    ...sobre,
    generacion: generacionDe(actuales.data()),
    creadoEn: FieldValue.serverTimestamp(),
  });
  return { ok: true };
});

// ── Por dentro ───────────────────────────────────────────────────────────────

function exigirEstudio(peticion: CallableRequest<unknown>): void {
  const token = peticion.auth?.token;
  if (!token) throw new HttpsError('unauthenticated', 'Hay que iniciar sesión.');
  if (token['estudio'] !== true && token['superadmin'] !== true) {
    throw new HttpsError('permission-denied', 'No tienes permiso para esta operación.');
  }
}

/**
 * La boda por su slug, como la resuelve la web. Por defecto solo publicadas:
 * a un formulario de una boda en borrador o archivada no se contesta. Los
 * novios sí pueden leer y activar antes de publicar (la activación es
 * justamente lo que permite publicar).
 */
async function bodaDelSlug(valor: unknown, uso: UsoPublico): Promise<DocumentReference> {
  const slug = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) throw noVale();

  const indice = await db().collection('slugs').doc(slug).get();
  const weddingId = indice.get('weddingId') as unknown;
  if (typeof weddingId !== 'string') throw noVale();

  const boda = db().collection('weddings').doc(weddingId);
  if (!estadoAdmite((await boda.get()).get('status'), uso)) throw noVale();
  return boda;
}

/**
 * Las llaves a las que abre este enlace: las de ahora o las de una generación
 * archivada al reiniciar (V-12). Un enlace viejo nunca deja de abrir lo suyo.
 */
async function llavesSiElIdVale(
  boda: DocumentReference,
  valor: unknown,
): Promise<{ ref: DocumentReference; datos: Record<string, unknown> }> {
  const id = leerToken(valor);
  if (!id) throw noVale();
  const hash = sha256(id);
  const actual = boda.collection('privado').doc('respuestas');
  const datos = (await actual.get()).data();
  if (datos && datos['idHash'] === hash) return { ref: actual, datos };

  const archivadas = await boda.collection('privado').where('idHash', '==', hash).limit(1).get();
  const vieja = archivadas.docs[0];
  if (!vieja) throw noVale();
  return { ref: vieja.ref, datos: vieja.data() };
}

/** La generación de unas llaves, una activación o un sobre. Sin campo, la 1: la de antes de V-12. */
function generacionDe(datos: Record<string, unknown> | undefined): number {
  const g = datos?.['generacion'];
  return typeof g === 'number' && Number.isInteger(g) && g > 0 ? g : 1;
}

/** La mayor generación que ha existido: la actual, o la última archivada. */
async function ultimaGeneracion(boda: DocumentReference): Promise<number> {
  const privado = await boda.collection('privado').get();
  let mayor = 0;
  for (const d of privado.docs) {
    if (d.id === 'respuestas' || d.id.startsWith('llaves-')) {
      mayor = Math.max(mayor, generacionDe(d.data()));
    }
  }
  return mayor;
}

/** Una ventana por boda, por función y por IP (con la IP en hash, como Nupcialis). */
async function limitar(
  peticion: CallableRequest<unknown>,
  boda: DocumentReference,
  accion: string,
  limite: Limite,
): Promise<void> {
  const ref = boda.collection('privado').doc(`limite-${accion}-${claveIntentos(ipDe(peticion))}`);
  const ahora = Date.now();
  const decision = decidir(leerVentana((await ref.get()).data()), ahora, limite);
  if (!decision.permitido) {
    throw new HttpsError('resource-exhausted', 'Demasiadas peticiones.', {
      esperaMs: decision.esperaMs,
    });
  }
  await ref.set(decision.siguiente);
}

function sha256(texto: string): string {
  return createHash('sha256').update(texto).digest('hex');
}

function fechaIso(valor: unknown): string | null {
  return valor instanceof Timestamp ? valor.toDate().toISOString() : null;
}

/** El fallo genérico: no dice si la boda, el código o el enlace no existen o no coinciden. */
function noVale(): HttpsError {
  return new HttpsError('permission-denied', 'No vale.');
}
