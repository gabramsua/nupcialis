# Veta — Para Gabriel

Lo que solo puedes hacer tú: crear cuentas, desplegar, mirar y decidir. En orden.

## 1. Proyecto de Firebase de Veta — **hecho** (2026-11-29)

Comprobado desde fuera: Auth responde (`localhost`, `veta-webs.firebaseapp.com` y
`veta-webs.web.app` autorizados), Firestore existe y está cerrado al público, Storage
existe, y la configuración está en los `environment` y en `.firebaserc` (`veta`).

## 1b. Poner en marcha el panel con datos de verdad

En este orden, desde la raíz del repositorio y en la rama `veta/webs`:

1. **Desplegar las reglas** de Veta (sin ellas Firestore lo rechaza todo, que es lo
   que hace ahora):

   ```powershell
   npm run deploy:veta:rules
   ```

   Usa `firebase.veta.json` y el alias `veta`: no toca las reglas de Nupcialis.

2. **Entrar una vez** en `npm run start:veta` → `http://localhost:4300/webs`, con
   Google. Te dirá «Esta cuenta no es del estudio»: es lo esperado, todavía no tienes
   el claim.

3. **Token de depuración de App Check**. En local, reCAPTCHA no funciona y la app usa
   un token de depuración. La consola del navegador lo enseña al arrancar (como en
   Nupcialis). Regístralo en la consola de Firebase de **veta-webs** → _App Check_ →
   _Apps_ → ⋮ → _Administrar tokens de depuración_. Es otro proyecto: el de Nupcialis
   no vale aquí. Si no has puesto App Check en modo obligatorio para Firestore, esto
   puede esperar; si lo has puesto, sin el token no carga nada.

4. **Clave de servicio** de veta-webs: _Configuración del proyecto_ → _Cuentas de
   servicio_ → _Generar nueva clave privada_. Guárdala **fuera del repositorio** (el
   `.gitignore` ya ignora `veta-webs*.json` y `*-firebase-adminsdk-*.json` por si
   acaso).

5. **Darte acceso** (hace falta `npm run functions:install` una vez, porque el script
   usa el `firebase-admin` de `functions/`):

   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS = "C:\ruta\fuera\del\repo\veta-webs.json"
   node tools/veta/dar-acceso.mjs tu-correo@gmail.com superadmin
   ```

   Sal y vuelve a entrar en el panel: ya estás dentro.

6. **Carmen**: importa su cuenta (§3) y después
   `node tools/veta/dar-acceso.mjs <correo-de-carmen> estudio`.

## 1c. Desplegar las funciones de Veta

Hacen falta para la web pública (preparan y sanean lo que se publica), para borrar
del todo una boda y para el QR y las confirmaciones. Desde la raíz:

```powershell
npm run deploy:veta:functions
```

Usa `firebase.veta.json`, el codebase `veta` y el alias `veta`: no toca nada de
Nupcialis. La primera vez Firebase activará APIs (Cloud Functions, Cloud Build,
Artifact Registry, Eventarc) y tarda unos minutos; si pregunta, acepta. Van a
`europe-west1`, como las de Nupcialis. Todas se llaman `veta…`.

Las funciones exigen App Check: en local hace falta el token de depuración que ya
registraste.

**Despliegue del 2026-11-30 (fuentes)**: otra dependencia nueva, `wawoff2`
(`npm run functions-veta:install`), y dos funciones más: `vetaConvertirFuente` (en
`europe-central2`, la región del bucket, como la de las imágenes) y
`vetaLimpiarFuenteBorrada`. Si el primer despliegue de una función de Storage dice que
los permisos de Eventarc «aún se están propagando», espera un par de minutos y repite.

**Despliegue del 2026-11-30 (galería e imágenes)**: reglas de Firestore **y de
Storage** (`npm run deploy:veta:rules`) y funciones (`npm run deploy:veta:functions`).
Antes, `npm run functions-veta:install`: hay una dependencia nueva, `sharp`, que saca
las variantes WebP. Las funciones nuevas son `vetaVariantesImagen` (se dispara al
subir un original) y `vetaLimpiarImagenBorrada`. Las reglas cambian porque el slug
ahora nace con `status: 'active'`: las bodas de prueba que ya tenías se arreglan solas
la próxima vez que guardes algo en ellas.

**Vuelve a desplegarlas** aunque ya lo hubieras hecho (2026-11-29, noche): hay una
nueva (`vetaRegalosAbiertos`, los regalos de la web sin sesión) y dos que devuelven un
campo más (`vetaFormularioAbierto` y `vetaLeerRespuestas`).

Para probar la web en local entra por subdominio, como en Nupcialis:
`<slug>.localhost:4300`. Con la boda en borrador verás «todavía no está publicada»,
pero `/activar` ya funciona: genera el QR en el panel, ábrelo en el móvil o copia el
enlace cambiando el dominio por `<slug>.localhost:4300`.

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
