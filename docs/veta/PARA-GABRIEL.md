# Veta — Para Gabriel

Lo que solo puedes hacer tú: crear cuentas, desplegar, mirar y decidir. En orden.

## 1. Proyecto de Firebase de Veta

1. En la consola de Firebase, **proyecto nuevo** (p. ej. `veta-webs`). Plan **Blaze**:
   Functions y Storage lo necesitan.
2. Activa **Firestore** (modo producción, región `europe-southwest1` —Madrid— o
   `europe-west1`, la misma que uses para Functions), **Storage**, **Authentication**
   (correo/contraseña y Google) y **App Check** con reCAPTCHA Enterprise.
3. Registra una **app web** y pega su configuración en
   `projects/veta/src/environments/environment.ts` y `environment.prod.ts` (la
   configuración web no es un secreto). La clave de App Check va en `appCheckSiteKey`.
4. Añade el alias en `.firebaserc`: `"veta": "<id-del-proyecto>"`.
5. Dominios autorizados de Auth: `localhost` y el dominio del panel cuando exista. Las
   webs de los novios **no** necesitan estar: nadie inicia sesión en ellas.

## 2. Proyecto de Vercel de Veta

1. **Add New → Project** sobre el mismo repositorio de GitHub.
2. **Root Directory**: `projects/veta`. Deja marcado «Include source files outside of
   the Root Directory» (viene así por defecto): Veta compila con el código de `src/`.
3. Framework: _Other_. Los comandos los pone `projects/veta/vercel.json`.
4. Rama de producción: `main`.
5. Dominio: cuando Carmen lo decida (V-02), `dominio.com` y `*.dominio.com` (el
   comodín necesita que los DNS del dominio estén en Vercel).

## 3. La cuenta de Carmen sin contraseña nueva

Si Carmen entra hoy en algo de Veta con Firebase Auth (el proyecto de la web
`vetaec.com`):

1. Exporta: `firebase auth:export usuarios.json --project <proyecto-de-la-web-de-veta>`.
2. En la consola de ese proyecto: _Authentication → Usuarios → ⋮ → Parámetros de hash
   de la contraseña_. Copia `base64_signer_key`, `base64_salt_separator`, `rounds` y
   `mem_cost`.
3. Importa en el proyecto nuevo:
   `firebase auth:import usuarios.json --hash-algo=SCRYPT --hash-key=<signer_key> --salt-separator=<salt_separator> --rounds=<rounds> --mem-cost=<mem_cost> --project <veta-webs>`
4. **No commitees `usuarios.json`**: lleva los hashes de las contraseñas. Bórralo al
   acabar.
5. Después, con la función que pondrá los claims (V0.8), Carmen recibe `estudio` y tú
   `superadmin`.

## 4. Redirección desde la web de Veta

Cuando haya dominio, en el `firebase.json` de la web de Veta (carpeta `APPS/Veta`),
dentro de `hosting`:

```json
"redirects": [
  { "source": "/webs", "destination": "https://<dominio>/webs", "type": 301 },
  { "source": "/webs/**", "destination": "https://<dominio>/webs", "type": 301 }
]
```

Firebase Hosting no puede servir la herramienta en `vetaec.com/webs` (no hace de proxy
hacia Vercel), pero sí redirigir.

## 5. Decisiones que te esperan

Están en `PENDIENTES.md`. Las que bloquean:

- **V-07**: quién genera el enlace de los novios. Recomiendo que lo activen ellos.
- **V-05** y **V-09**: preguntar a Carmen cuántos colores y qué papel tiene cada uno, y
  si le valen 60/30/30 días para los avisos.
- **V-02**: el dominio.

## 6. Contrato

Todo a nombre de Veta (responsable del tratamiento). Hace falta un **contrato de
encargado del tratamiento** entre Veta y tú, y una política de privacidad a nombre de
Veta para las webs.
