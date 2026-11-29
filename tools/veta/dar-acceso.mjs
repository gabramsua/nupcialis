#!/usr/bin/env node
/**
 * Da o quita acceso al panel de Veta poniendo los custom claims en el proyecto
 * `veta-webs` (docs/veta/REQUISITOS.md §3).
 *
 * Los claims solo los puede poner el Admin SDK: ni la consola de Firebase ni el
 * navegador. Por eso este script, que se ejecuta a mano y una vez por persona.
 *
 * Uso (PowerShell):
 *
 *   $env:GOOGLE_APPLICATION_CREDENTIALS = "C:\ruta\fuera\del\repo\veta-webs.json"
 *   node tools/veta/dar-acceso.mjs carmen@correo.es estudio
 *   node tools/veta/dar-acceso.mjs gabriel@correo.es superadmin
 *   node tools/veta/dar-acceso.mjs alguien@correo.es quitar
 *   node tools/veta/dar-acceso.mjs alguien@correo.es ver
 *
 * La clave de servicio es la de **veta-webs** (Configuración del proyecto →
 * Cuentas de servicio → Generar nueva clave privada). Nunca dentro del repo.
 *
 * La cuenta tiene que existir antes: que la persona entre una vez en el panel
 * (con Google, o con la cuenta importada de Veta) y después se le da acceso.
 * Al volver a entrar, o en menos de una hora, el panel la deja pasar.
 */

import { createRequire } from 'node:module';

const PROYECTO = 'veta-webs';
const ROLES = ['estudio', 'superadmin', 'quitar', 'ver'];

// firebase-admin vive en el paquete de functions: así no se añade al de la raíz.
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const [email, rol] = process.argv.slice(2);

if (!email || !ROLES.includes(rol)) {
  console.error('Uso: node tools/veta/dar-acceso.mjs <correo> <estudio|superadmin|quitar|ver>');
  process.exit(1);
}

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error(
    'Falta GOOGLE_APPLICATION_CREDENTIALS con la clave de servicio de veta-webs.\n' +
      'Ver el comentario al principio de este fichero.',
  );
  process.exit(1);
}

initializeApp({ credential: applicationDefault(), projectId: PROYECTO });
const auth = getAuth();

let usuario;
try {
  usuario = await auth.getUserByEmail(email);
} catch {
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
