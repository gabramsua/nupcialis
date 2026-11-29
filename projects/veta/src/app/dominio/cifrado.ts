/**
 * Cifrado de las confirmaciones (REQUISITOS de Veta §7.2).
 *
 * Lo pidió Gabriel: **ni Carmen ni él deben poder leer las respuestas de los
 * invitados.** Así que el servidor no las ve nunca en claro:
 *
 * 1. Cada boda tiene un par de claves ECDH P-256. La pública se guarda en la
 *    boda; la privada solo existe **envuelta** con AES-GCM bajo una clave que
 *    sale (HKDF) de un secreto que solo está en el enlace de los novios.
 * 2. El invitado **sella** su respuesta en el navegador: clave efímera ECDH
 *    contra la pública de la boda → HKDF-SHA-256 → AES-GCM. El servidor guarda
 *    un sobre que no puede abrir.
 * 3. El enlace de los novios es `…/respuestas#<id>.<secreto>`. Todo va detrás
 *    del `#`, que el navegador no manda nunca: ni Vercel ni los logs lo ven. Al
 *    servidor solo llega el `id`, y el servidor solo guarda su hash.
 * 4. **Regenerar** el enlace se hace con el viejo: se desenvuelve la privada y
 *    se vuelve a envolver con un secreto nuevo. No se pierde ninguna respuesta.
 *
 * Solo Web Crypto, sin dependencias: está en todos los navegadores que abren
 * una web de boda y en Node, donde corren los tests. Nada de criptografía
 * escrita a mano.
 *
 * Este fichero es puro: no habla con Firebase. Lo usan la activación de los
 * novios, el formulario del invitado y la página de respuestas.
 */

/** Bytes sobre un `ArrayBuffer` normal, que es lo que acepta Web Crypto. */
type Bytes = Uint8Array<ArrayBuffer>;

export const VERSION_SOBRE = 1;

/** Bytes de azar de cada mitad del enlace. 32 bytes = 43 caracteres base64url. */
export const BYTES_DEL_ENLACE = 32;

/** Un sobre más grande que esto no es una respuesta a un formulario de boda. */
export const MAX_BYTES_SOBRE = 32 * 1024;

const CURVA: EcKeyGenParams = { name: 'ECDH', namedCurve: 'P-256' };
const INFO_ENVOLTORIO = texto('veta/envoltorio/v1');
const INFO_SOBRE = texto('veta/sobre/v1');

/** La clave privada de la boda, cifrada. Lo que se guarda en Firestore. */
export interface Envoltorio {
  readonly sal: string;
  readonly iv: string;
  readonly ct: string;
}

/** Lo que la boda guarda para poder recibir y entregar respuestas. */
export interface LlavesDeBoda {
  readonly clavePublica: JsonWebKey;
  readonly clavePrivadaEnvuelta: Envoltorio;
  /** SHA-256 en hexadecimal del `id` del enlace. El `id` no se guarda. */
  readonly idHash: string;
}

/** Las dos mitades del enlace de los novios, en base64url. */
export interface EnlaceNovios {
  /** Lo único que llega al servidor, para pedir los sobres. */
  readonly id: string;
  /** No sale nunca del navegador de los novios. */
  readonly secreto: string;
}

/** Una respuesta sellada. Es lo que guarda el servidor. */
export interface Sobre {
  readonly version: typeof VERSION_SOBRE;
  /** Clave pública efímera del invitado. */
  readonly epk: JsonWebKey;
  readonly iv: string;
  readonly ct: string;
}

// ── Las claves de la boda ────────────────────────────────────────────────────

/**
 * Crea las claves de una boda y su primer enlace.
 *
 * Tiene que llamarse **en el navegador de los novios** (activación, V-07): si
 * se llamara en el de Carmen, ella habría tenido el secreto delante.
 */
export async function crearLlavesDeBoda(): Promise<{ llaves: LlavesDeBoda; enlace: EnlaceNovios }> {
  const par = (await subtle().generateKey(CURVA, true, ['deriveBits'])) as CryptoKeyPair;
  const clavePublica = await subtle().exportKey('jwk', par.publicKey);
  const privada = new Uint8Array(await subtle().exportKey('pkcs8', par.privateKey));

  const enlace = enlaceNuevo();
  const llaves: LlavesDeBoda = {
    clavePublica: soloPublica(clavePublica),
    clavePrivadaEnvuelta: await envolver(privada, enlace.secreto),
    idHash: await hashDeId(enlace.id),
  };
  privada.fill(0);

  return { llaves, enlace };
}

/**
 * Un enlace nuevo para las mismas claves. El viejo deja de valer (su `idHash`
 * ya no está) y todas las respuestas siguen legibles.
 *
 * Falla si el enlace viejo no abre estas llaves: con un enlace equivocado no se
 * puede regenerar nada, y es mejor decirlo que dejar la boda sin enlace válido.
 */
export async function regenerarEnlace(
  llaves: LlavesDeBoda,
  viejo: EnlaceNovios,
): Promise<{ llaves: LlavesDeBoda; enlace: EnlaceNovios }> {
  if ((await hashDeId(viejo.id)) !== llaves.idHash) throw new ErrorDeCifrado('enlace-no-vale');

  const privada = await desenvolver(llaves.clavePrivadaEnvuelta, viejo.secreto);
  const enlace = enlaceNuevo();
  const nuevas: LlavesDeBoda = {
    clavePublica: llaves.clavePublica,
    clavePrivadaEnvuelta: await envolver(privada, enlace.secreto),
    idHash: await hashDeId(enlace.id),
  };
  privada.fill(0);

  return { llaves: nuevas, enlace };
}

/** La clave privada de la boda, lista para abrir sobres. No es exportable. */
export async function abrirLlaves(envoltorio: Envoltorio, secreto: string): Promise<CryptoKey> {
  const privada = await desenvolver(envoltorio, secreto);
  try {
    return await subtle().importKey('pkcs8', privada, CURVA, false, ['deriveBits']);
  } finally {
    privada.fill(0);
  }
}

// ── Sellar y abrir respuestas ────────────────────────────────────────────────

/** Lo que hace el navegador del invitado antes de enviar. */
export async function sellar(clavePublica: JsonWebKey, datos: unknown): Promise<Sobre> {
  const destino = await subtle().importKey('jwk', soloPublica(clavePublica), CURVA, false, []);
  const efimera = (await subtle().generateKey(CURVA, true, ['deriveBits'])) as CryptoKeyPair;
  const epk = soloPublica(await subtle().exportKey('jwk', efimera.publicKey));

  const clave = await claveDeSobre(efimera.privateKey, destino, epk);
  const iv = azar(12);
  const claro = texto(JSON.stringify(datos));

  const ct = await subtle().encrypt(
    { name: 'AES-GCM', iv: iv, additionalData: aad(epk) },
    clave,
    claro,
  );

  return { version: VERSION_SOBRE, epk, iv: aBase64url(iv), ct: aBase64url(new Uint8Array(ct)) };
}

/** Lo que hace la página de los novios con cada sobre. */
export async function abrirSobre(clavePrivada: CryptoKey, sobre: Sobre): Promise<unknown> {
  try {
    const origen = await subtle().importKey('jwk', soloPublica(sobre.epk), CURVA, false, []);
    const clave = await claveDeSobre(clavePrivada, origen, sobre.epk);
    const claro = await subtle().decrypt(
      {
        name: 'AES-GCM',
        iv: deBase64url(sobre.iv),
        additionalData: aad(sobre.epk),
      },
      clave,
      deBase64url(sobre.ct),
    );
    return JSON.parse(new TextDecoder().decode(claro)) as unknown;
  } catch {
    throw new ErrorDeCifrado('sobre-ilegible');
  }
}

/**
 * La forma de un sobre, comprobada sin abrirlo.
 *
 * La usa el servidor antes de guardar —es lo único que puede comprobar de una
 * respuesta— y la página de los novios antes de intentar abrirlo.
 */
export function leerSobre(valor: unknown): Sobre | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const v = valor as Record<string, unknown>;
  const epk = v['epk'] as Record<string, unknown> | undefined;

  if (v['version'] !== VERSION_SOBRE) return null;
  if (typeof v['iv'] !== 'string' || !BASE64URL.test(v['iv']) || v['iv'].length !== 16) return null;
  if (typeof v['ct'] !== 'string' || !BASE64URL.test(v['ct'])) return null;
  if (v['ct'].length > Math.ceil((MAX_BYTES_SOBRE * 4) / 3)) return null;
  if (!epk || epk['kty'] !== 'EC' || epk['crv'] !== 'P-256') return null;
  if (typeof epk['x'] !== 'string' || typeof epk['y'] !== 'string') return null;
  if ('d' in epk) return null;

  return {
    version: VERSION_SOBRE,
    epk: { kty: 'EC', crv: 'P-256', x: epk['x'], y: epk['y'] },
    iv: v['iv'],
    ct: v['ct'],
  };
}

// ── El enlace ────────────────────────────────────────────────────────────────

/** `<id>.<secreto>`: lo que va detrás del `#`. */
export function enlaceATexto(enlace: EnlaceNovios): string {
  return `${enlace.id}.${enlace.secreto}`;
}

/** El fragmento de la URL, con o sin `#`. `null` si no tiene la forma. */
export function textoAEnlace(fragmento: string): EnlaceNovios | null {
  const partes = fragmento.replace(/^#/, '').split('.');
  if (partes.length !== 2) return null;
  const [id, secreto] = partes as [string, string];
  const largo = Math.ceil((BYTES_DEL_ENLACE * 4) / 3);
  if (id.length !== largo || secreto.length !== largo) return null;
  if (!BASE64URL.test(id) || !BASE64URL.test(secreto)) return null;
  return { id, secreto };
}

export async function hashDeId(id: string): Promise<string> {
  const resumen = new Uint8Array(await subtle().digest('SHA-256', texto(id)));
  return [...resumen].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export type MotivoErrorCifrado = 'enlace-no-vale' | 'sobre-ilegible';

export class ErrorDeCifrado extends Error {
  constructor(readonly motivo: MotivoErrorCifrado) {
    super(motivo);
    this.name = 'ErrorDeCifrado';
  }
}

// ── Por dentro ───────────────────────────────────────────────────────────────

function enlaceNuevo(): EnlaceNovios {
  return { id: aBase64url(azar(BYTES_DEL_ENLACE)), secreto: aBase64url(azar(BYTES_DEL_ENLACE)) };
}

async function claveDeEnvoltorio(secreto: string, sal: Bytes): Promise<CryptoKey> {
  const base = await subtle().importKey('raw', deBase64url(secreto), 'HKDF', false, ['deriveKey']);
  return subtle().deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: sal,
      info: INFO_ENVOLTORIO,
    },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function envolver(privada: Bytes, secreto: string): Promise<Envoltorio> {
  const sal = azar(16);
  const iv = azar(12);
  const clave = await claveDeEnvoltorio(secreto, sal);
  const ct = await subtle().encrypt({ name: 'AES-GCM', iv: iv }, clave, privada);
  return { sal: aBase64url(sal), iv: aBase64url(iv), ct: aBase64url(new Uint8Array(ct)) };
}

async function desenvolver(envoltorio: Envoltorio, secreto: string): Promise<Bytes> {
  try {
    const clave = await claveDeEnvoltorio(secreto, deBase64url(envoltorio.sal));
    const claro = await subtle().decrypt(
      { name: 'AES-GCM', iv: deBase64url(envoltorio.iv) },
      clave,
      deBase64url(envoltorio.ct),
    );
    return new Uint8Array(claro);
  } catch {
    // AES-GCM falla si el secreto no es el bueno: es la comprobación.
    throw new ErrorDeCifrado('enlace-no-vale');
  }
}

/**
 * La clave AES de un sobre: ECDH entre la efímera del invitado y la de la
 * boda, pasado por HKDF con la pública efímera como sal. Así cada sobre tiene
 * su propia clave y no se puede reutilizar entre sobres.
 */
async function claveDeSobre(
  privada: CryptoKey,
  publica: CryptoKey,
  epk: JsonWebKey,
): Promise<CryptoKey> {
  const compartido = await subtle().deriveBits({ name: 'ECDH', public: publica }, privada, 256);
  const base = await subtle().importKey('raw', compartido, 'HKDF', false, ['deriveKey']);
  return subtle().deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: aad(epk),
      info: INFO_SOBRE,
    },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Ata el texto cifrado a su versión y a su clave efímera. */
function aad(epk: JsonWebKey): Bytes {
  return texto(`v${VERSION_SOBRE}.${epk.x ?? ''}.${epk.y ?? ''}`);
}

/** Solo lo público de una JWK: nunca viaja una `d` por despiste. */
function soloPublica(jwk: JsonWebKey): JsonWebKey {
  return { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y };
}

function subtle(): SubtleCrypto {
  const c = globalThis.crypto;
  if (!c?.subtle) throw new Error('Web Crypto no está disponible en este navegador');
  return c.subtle;
}

function azar(bytes: number): Bytes {
  return globalThis.crypto.getRandomValues(new Uint8Array(bytes));
}

function texto(cadena: string): Bytes {
  return new TextEncoder().encode(cadena);
}

const BASE64URL = /^[A-Za-z0-9_-]*$/;

export function aBase64url(bytes: Uint8Array): string {
  let binario = '';
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function deBase64url(cadena: string): Bytes {
  const b64 = cadena.replace(/-/g, '+').replace(/_/g, '/');
  const binario = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(binario, (c) => c.charCodeAt(0));
}
