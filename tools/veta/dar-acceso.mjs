#!/usr/bin/env node
/**
 * Da o quita acceso al panel de Veta poniendo los custom claims en el proyecto
 * `veta-webs` (docs/veta/REQUISITOS.md §3).
 *
 * Los claims solo los puede poner el Admin SDK: ni la consola de Firebase ni el
 * navegador. Por eso este script, que se ejecuta a mano y una vez por persona.
 *
 * Uso, desde la raíz del repo (vale igual en Git Bash, PowerShell o cmd):
 *
 *   node tools/veta/dar-acceso.mjs gabriel@correo.es superadmin
 *   node tools/veta/dar-acceso.mjs carmen@correo.es estudio
 *   node tools/veta/dar-acceso.mjs alguien@correo.es ver
 *   node tools/veta/dar-acceso.mjs alguien@correo.es quitar
 *
 * La clave de servicio es la de **veta-webs** (Configuración del proyecto →
 * Cuentas de servicio → Generar nueva clave privada). Nunca dentro del repo. El
 * script la busca solo, en este orden:
 *
 *   1. `--clave=<ruta>` en la línea de órdenes;
 *   2. la variable `GOOGLE_APPLICATION_CREDENTIALS`;
 *   3. el `veta-webs-*.json` más reciente de la carpeta Descargas (o Downloads).
 *
 * La cuenta tiene que existir antes: que la persona entre una vez en el panel
 * (con Google, o con la cuenta importada de Veta) y después se le da acceso.
 * Al volver a entrar, o en menos de una hora, el panel la deja pasar.
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';

const PROYECTO = 'veta-webs';
const ROLES = ['estudio', 'superadmin', 'quitar', 'ver'];

// firebase-admin está en los paquetes de funciones: así no se añade al de la
// raíz. Vale el de cualquiera de los dos que esté instalado.
const require = (() => {
  for (const paquete of ['../../functions-veta/package.json', '../../functions/package.json']) {
    const r = createRequire(new URL(paquete, import.meta.url));
    try {
      r.resolve('firebase-admin/app');
      return r;
    } catch {
      // Ese no está instalado; se prueba el siguiente.
    }
  }
  console.error(
    'No encuentro firebase-admin. Ejecuta antes `npm run functions-veta:install` (o `npm run functions:install`).',
  );
  process.exit(1);
})();
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const argumentos = process.argv.slice(2);
const opcion = argumentos.find((a) => a.startsWith('--clave='));
const [email, rol] = argumentos.filter((a) => !a.startsWith('--'));

if (!email || !ROLES.includes(rol)) {
  console.error(
    'Uso: node tools/veta/dar-acceso.mjs <correo> <estudio|superadmin|quitar|ver> [--clave=<ruta>]',
  );
  process.exit(1);
}

/** La clave: la que se diga, o la última `veta-webs-*.json` de Descargas. */
function buscarClave() {
  if (opcion) return opcion.slice('--clave='.length);
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  for (const carpeta of ['Downloads', 'Descargas'].map((c) => join(homedir(), c))) {
    if (!existsSync(carpeta)) continue;
    const candidatas = readdirSync(carpeta)
      .filter((f) => /^veta-webs.*\.json$/i.test(f))
      .map((f) => join(carpeta, f))
      .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
    if (candidatas[0]) return candidatas[0];
  }
  return null;
}

const ruta = buscarClave();
if (!ruta || !existsSync(ruta)) {
  console.error(
    `No encuentro la clave de servicio${ruta ? ` en ${ruta}` : ''}.\n` +
      'Pásala con --clave="C:/Users/<tú>/Downloads/veta-webs-xxxx.json" ' +
      '(con barras normales, entre comillas).',
  );
  process.exit(1);
}

let clave;
try {
  clave = JSON.parse(readFileSync(ruta, 'utf8'));
} catch {
  console.error(`${ruta} no es un JSON válido. ¿Es la clave de servicio que descargaste?`);
  process.exit(1);
}
if (clave.project_id !== PROYECTO || clave.type !== 'service_account') {
  console.error(
    `${ruta} es una clave de «${clave.project_id ?? '¿?'}», no de ${PROYECTO}.\n` +
      'Descárgala desde la consola de Firebase de veta-webs → Configuración → Cuentas de servicio.',
  );
  process.exit(1);
}
console.log(`Usando la clave ${ruta}`);

initializeApp({ credential: cert(clave), projectId: PROYECTO });
const auth = getAuth();

let usuario;
try {
  usuario = await auth.getUserByEmail(email);
} catch (error) {
  if (error?.code !== 'auth/user-not-found') {
    console.error('Firebase no ha aceptado la petición:', error?.message ?? error);
    process.exit(1);
  }
  console.error(
    `No hay ninguna cuenta con ${email} en ${PROYECTO}.\n` +
      'Que entre una vez en el panel (o importa su cuenta) y vuelve a ejecutar esto.',
  );
  process.exit(1);
}

const actuales = usuario.customClaims ?? {};

if (rol === 'ver') {
  console.log(`${email} (${usuario.uid}):`, actuales);
  process.exit(0);
}

// Solo se tocan los claims de Veta; cualquier otro que hubiera se conserva.
const { estudio: _e, superadmin: _s, ...resto } = actuales;
const nuevos = rol === 'quitar' ? resto : { ...resto, [rol]: true };

await auth.setCustomUserClaims(usuario.uid, nuevos);
// Obliga a renovar el token: sin esto, quien pierde el acceso lo conservaría
// hasta una hora con el token que ya tiene.
if (rol === 'quitar') await auth.revokeRefreshTokens(usuario.uid);

console.log(`Hecho. ${email} en ${PROYECTO}:`, nuevos);
