/**
 * La forma de lo que viaja en las confirmaciones cifradas, comprobada **sin
 * abrir nada** (REQUISITOS de Veta §7.2).
 *
 * Es lo único que el servidor puede comprobar de una respuesta, así que lo
 * usan las funciones de Veta (`functions-veta`) antes de guardar, y el
 * navegador antes de intentar abrir. Por eso no usa ninguna API del navegador
 * ni de Node: solo texto.
 */

export const VERSION_SOBRE = 1;

/** Un sobre más grande que esto no es una respuesta a un formulario de boda. */
export const MAX_BYTES_SOBRE = 32 * 1024;

/** 32 bytes en base64url sin relleno. Lo miden el id, el secreto y el código del QR. */
export const LARGO_TOKEN = 43;

const BASE64URL = /^[A-Za-z0-9_-]*$/;
const HEX64 = /^[0-9a-f]{64}$/;

/** Una clave pública ECDH P-256 en JWK, sin su parte privada. */
export interface JwkPublica {
  readonly kty: 'EC';
  readonly crv: 'P-256';
  readonly x: string;
  readonly y: string;
}

export interface FormaEnvoltorio {
  readonly sal: string;
  readonly iv: string;
  readonly ct: string;
}

export interface FormaSobre {
  readonly version: typeof VERSION_SOBRE;
  readonly epk: JwkPublica;
  readonly iv: string;
  readonly ct: string;
}

export interface FormaLlaves {
  readonly clavePublica: JwkPublica;
  readonly clavePrivadaEnvuelta: FormaEnvoltorio;
  readonly idHash: string;
}

function b64(valor: unknown, largo?: number, maximo = Infinity): valor is string {
  return (
    typeof valor === 'string' &&
    BASE64URL.test(valor) &&
    (largo === undefined || valor.length === largo) &&
    valor.length <= maximo
  );
}

/** Las coordenadas de P-256 son 32 bytes: 43 caracteres. Una `d` la descarta. */
export function leerJwkPublica(valor: unknown): JwkPublica | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const v = valor as Record<string, unknown>;
  if (v['kty'] !== 'EC' || v['crv'] !== 'P-256' || 'd' in v) return null;
  if (!b64(v['x'], LARGO_TOKEN) || !b64(v['y'], LARGO_TOKEN)) return null;
  return { kty: 'EC', crv: 'P-256', x: v['x'], y: v['y'] };
}

/**
 * La clave privada envuelta: sal de 16 bytes (22), iv de 12 (16) y el PKCS#8
 * de P-256 cifrado, que ronda los 200 caracteres. 1024 es margen de sobra.
 */
export function leerEnvoltorio(valor: unknown): FormaEnvoltorio | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const v = valor as Record<string, unknown>;
  if (!b64(v['sal'], 22) || !b64(v['iv'], 16) || !b64(v['ct'], undefined, 1024)) return null;
  if (v['ct'].length === 0) return null;
  return { sal: v['sal'], iv: v['iv'], ct: v['ct'] };
}

export function leerIdHash(valor: unknown): string | null {
  return typeof valor === 'string' && HEX64.test(valor) ? valor : null;
}

/** El id del enlace, el secreto o el código del QR: 32 bytes en base64url. */
export function leerToken(valor: unknown): string | null {
  return b64(valor, LARGO_TOKEN) ? valor : null;
}

export function leerLlaves(valor: unknown): FormaLlaves | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const v = valor as Record<string, unknown>;
  const clavePublica = leerJwkPublica(v['clavePublica']);
  const clavePrivadaEnvuelta = leerEnvoltorio(v['clavePrivadaEnvuelta']);
  const idHash = leerIdHash(v['idHash']);
  if (!clavePublica || !clavePrivadaEnvuelta || !idHash) return null;
  return { clavePublica, clavePrivadaEnvuelta, idHash };
}

/** Se queda solo con los campos que conoce; lo que sobre se descarta. */
export function leerSobre(valor: unknown): FormaSobre | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const v = valor as Record<string, unknown>;
  const epk = leerJwkPublica(v['epk']);

  if (v['version'] !== VERSION_SOBRE || !epk) return null;
  if (!b64(v['iv'], 16)) return null;
  if (!b64(v['ct'], undefined, Math.ceil((MAX_BYTES_SOBRE * 4) / 3)) || v['ct'].length === 0) {
    return null;
  }

  return { version: VERSION_SOBRE, epk, iv: v['iv'], ct: v['ct'] };
}
