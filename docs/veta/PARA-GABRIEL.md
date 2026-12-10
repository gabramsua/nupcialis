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

   **Cada subdominio es otro origen** y guarda su propio token: `ecveta.localhost`
   (el panel) y `ana-y-pablo.localhost` (la web de una boda) no lo comparten. Si la
   web de una boda dice «No hemos podido verificar el navegador», ábrela una vez con
   el uuid registrado en la URL, antes del `#`:
   `http://<slug>.localhost:4300/activar?appcheck=<uuid>#<código>`. Se queda
   guardado para ese subdominio.

4. **Clave de servicio** de veta-webs: _Configuración del proyecto_ → _Cuentas de
   servicio_ → _Generar nueva clave privada_. Guárdala **fuera del repositorio** (el
   `.gitignore` ya ignora `veta-webs*.json` y `*-firebase-adminsdk-*.json` por si
   acaso).

5. **Darte acceso**. Con la clave en Descargas (el nombre empieza por `veta-webs`),
   desde la raíz del repo, en Git Bash, PowerShell o cmd, da igual:

   ```bash
   npm run veta:acceso -- tu-correo@gmail.com superadmin
   ```

   El script busca solo la clave más reciente de Descargas y comprueba que es de
   `veta-webs`. Si está en otro sitio: `--clave="C:/ruta/a/la/clave.json"` (con
   barras normales). Antes de nada tienes que haber entrado una vez en el panel con
   esa cuenta. Sal y vuelve a entrar: ya estás dentro. Para comprobarlo:
   `npm run veta:acceso -- tu-correo@gmail.com ver`.

   Lo que fallaba antes: el `$env:...=` del paso anterior es de PowerShell, y en Git
   Bash no hace nada.

6. **Carmen**: importa su cuenta (§3) y después
   `npm run veta:acceso -- <correo-de-carmen> estudio`.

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

## 1e. CORS del bucket: **ya**, no esperes al dominio

Sin esto, las fuentes que sube Carmen no se pintan en su letra (ni en el panel ni en
la web): el navegador descarga el WOFF2 de Storage, ve que el bucket no lo permite y
usa la de reserva sin decir nada. En la consola del navegador sale un aviso
`[veta] No se ha podido cargar la fuente…`.

Una vez, en la carpeta del repo (con `gcloud` instalado y la sesión de la cuenta de
Firebase):

```bash
gcloud storage buckets update gs://veta-webs.firebasestorage.app --cors-file=projects/veta/firebase/cors.json
```

Sin `gcloud` en el ordenador: en console.cloud.google.com, proyecto `veta-webs`, abre
**Cloud Shell** (el icono `>_` de arriba a la derecha) y pega:

```bash
echo '[{"origin":["*"],"method":["GET","HEAD"],"responseHeader":["Content-Type","Cache-Control"],"maxAgeSeconds":3600}]' > cors.json
gcloud storage buckets update gs://veta-webs.firebasestorage.app --cors-file=cors.json
```

Recarga la pantalla de Fuentes con Ctrl+Shift+R: sus nombres salen en su letra.

## 1d. Mirar la web sin Firebase: `/dev/web`

Con `ng serve veta --port 4300`, `http://localhost:4300/dev/web` enseña la web de
una boda con todo relleno (programa, «Cómo llegar», textos, autobuses, formulario,
preguntas y regalos), sin Firebase. Solo existe en desarrollo. Parámetros:

- `?plantilla=acuarela` (cualquiera de las ocho).
- `&composicion=3` (`imagen`, `1`, `2`, `3` o `4`).
- `&nombres=Juandiego,Maricarmen` para probar nombres largos.
- `&marco=390` para verla dentro de un marco como el de la vista previa.

Abre las herramientas del navegador en modo móvil (360–430 px) para lo que verán
los invitados.

`http://localhost:4300/dev/respuestas` enseña la página de respuestas de los novios
con cuarenta respuestas inventadas (también sin Firebase). Y `/dev/galeria`, la galería con
su buscador y el selector «Elegir» de una boda.

## 1f. El panel del superadmin (2026-12-10)

Entrada «Superadmin» en el menú, solo para cuentas con el claim `superadmin`:
actividad, accesos, bodas y técnica. Para que funcione:

1. Despliega reglas e índices (`actividad/` y `accesos/` solo los lee el
   superadmin; hay un índice nuevo para los accesos):
   ```
   npm run deploy:veta:rules
   ```
2. Despliega las funciones: diez disparadores `vetaActividad*` y las llamables
   `vetaRegistrarAcceso` y `vetaEstadisticas`.
   ```
   npm run deploy:veta:functions
   ```
3. Comprueba que tu cuenta es superadmin:
   `npm run veta:acceso -- gabramsua@gmail.com ver`. Si no lo es, con `superadmin`
   en vez de `ver`, y vuelve a entrar.

La actividad y los accesos **empiezan a apuntarse al desplegar**: lo anterior no
está. Lo que escribe el servidor (proyecciones, variantes de imágenes y las
respuestas de los invitados) no se apunta nunca. Para verlo sin Firebase:
`localhost:4300/dev/superadmin`.

La batería de reglas lleva los tests nuevos (`tests/veta-rules`), pero aquí no
puedo levantar el emulador: corre en el CI.

## 2. Vercel: Veta y Nupcialis, sin pisarse (V-13)

La regla: **un cambio en Nupcialis no despliega Veta, y uno en Veta no despliega
Nupcialis.** Se consigue con una rama de producción para cada una:

| Proyecto de Vercel | Rama de producción | Se despliega cuando…                                        |
| ------------------ | ------------------ | ----------------------------------------------------------- |
| Nupcialis          | `main`             | hay un push a `main` que toca algo fuera de `projects/veta` |
| Veta               | `veta/webs`        | hay un push a `veta/webs` que toca Veta o el código común   |

Lo de Nupcialis no llega a Veta hasta que tú hagas `git merge main` en `veta/webs`, y
lo de Veta no llega a Nupcialis salvo que lo fusiones en `main` (no hace falta).

**En el proyecto de Nupcialis de Vercel** (lo único que tienes que mirar):

1. _Settings → Git → Production Branch_: `main`. (Ya debería estarlo.)
2. _Settings → Build and Deployment → Ignored Build Step_: déjalo en **Automatic**. Lo
   manda el `ignoreCommand` del `vercel.json` de la raíz; si ahí hay un script escrito
   a mano, bórralo.

Nada más. Mientras Veta no esté fusionada en `main`, Nupcialis ni la ve.

**El proyecto de Veta**, al crearlo:

1. **Add New → Project** sobre el mismo repositorio de GitHub.
2. **Root Directory**: `projects/veta`, con «Include source files outside of the Root
   Directory» marcado (viene así): Veta compila con el código de `src/`.
3. Framework: _Other_. Los comandos los pone `projects/veta/vercel.json`.
4. _Settings → Git → Production Branch_: **`veta/webs`**.
5. Los pushes a otras ramas no construyen Veta (lo hace su `ignoreCommand`).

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

## 4. El dominio: ecveta.com (V-02)

Así queda cuando esté hecho:

| Dirección           | Qué sale                                                      |
| ------------------- | ------------------------------------------------------------- |
| `ecveta.com`        | La web de Carmen de siempre (`veta-estudio-creativo.web.app`) |
| `ecveta.com/webs`   | El panel de la herramienta                                    |
| `<slug>.ecveta.com` | La web de cada boda                                           |
| `www.ecveta.com`    | Redirige a `ecveta.com`                                       |

**Cómo**: el dominio entero va a Vercel (proyecto de Veta), que sirve `/webs` y los
subdominios, y **hace de proxy** hacia Firebase Hosting para todo lo demás de
`ecveta.com`. Firebase Hosting no puede hacer de proxy hacia Vercel, pero Vercel sí
hacia Firebase; por eso es en este sentido. La web de Carmen no se toca: sigue en su
proyecto de Firebase y se sigue publicando igual. Las reglas están en
`projects/veta/vercel.json` (`rewrites` con `has: host`), y por eso el `index.html` de
la herramienta se publica como `veta.html`: si no, `ecveta.com/` sería la herramienta.
La portada (`/`) lleva su propia regla: `/:ruta*` no la recoge en Vercel, y sin ella
`ecveta.com` enseñaba la herramienta en blanco en vez de la web de Carmen.

`Referrer-Policy` es `strict-origin-when-cross-origin`, como en Nupcialis, y no
`no-referrer`: los servidores de mapas de OpenStreetMap rechazan las teselas que
llegan sin `Referer` («Access blocked»). Así solo se manda el origen
(`https://ecveta.com`), nunca la ruta ni lo que va tras el `#`.

Pasos, cuando lo compres:

1. **Comprar `ecveta.com`** y, en el registrador, poner los **servidores DNS de
   Vercel** (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`). El subdominio comodín solo
   funciona así.
2. **Vercel → proyecto de Veta → Settings → Domains**: añade `ecveta.com`,
   `*.ecveta.com` y `www.ecveta.com` (este último como redirección a `ecveta.com`).
3. **Firebase (veta-webs) → Authentication → Settings → Authorized domains**: añade
   `ecveta.com` (el panel entra con Google desde ahí). Los subdominios no hacen falta:
   ahí no entra nadie.
4. **App Check**: en la clave de reCAPTCHA de veta-webs (consola de Google Cloud →
   reCAPTCHA), añade el dominio `ecveta.com` (cubre los subdominios).
5. **CORS del bucket** (sin esto, las fuentes subidas no cargan en las webs: el
   navegador las pide con CORS, las imágenes no):

   ```bash
   gcloud storage buckets update gs://veta-webs.firebasestorage.app --cors-file=projects/veta/firebase/cors.json
   ```

6. Prueba: `ecveta.com` enseña la web de Carmen, `ecveta.com/webs` el panel, y
   `<slug>.ecveta.com` una boda publicada.

Si la web de Carmen tuviera ficheros en `/i18n/`, `/icons/` o `/vendor/`, chocarían
con los de la herramienta (ganan los de la herramienta). Hoy no los tiene; si un día
los tiene, se cambian de sitio los nuestros.

## 5. Decisiones que te esperan

Están en `PENDIENTES.md`. Las que bloquean:

- **V-07**: quién genera el enlace de los novios. Recomiendo que lo activen ellos.
- **V-05** y **V-09**: preguntar a Carmen cuántos colores y qué papel tiene cada uno, y
  si le valen 60/30/30 días para los avisos.

## 6. Contrato

Todo a nombre de Veta (responsable del tratamiento). Hace falta un **contrato de
encargado del tratamiento** entre Veta y tú, y una política de privacidad a nombre de
Veta para las webs.

**La política ya está montada** (2026-12-03): página `/privacidad` en cada web de boda
y enlace «Privacidad» en el pie. **No sale hasta que rellenes
`projects/veta/src/app/dominio/datos-legales.ts`**: titular, NIF, domicilio, correo y
cuánto se guardan las respuestas («hasta un año después de la boda», por ejemplo).
Son los mismos datos que pide el `DATOS-LEGALES.md` de la web de Carmen. El texto
está en `veta.privacidad` de `es.json`: que lo lea su gestor antes de la primera boda
real. Ojo con las alergias: son datos de salud, y la política dice que se comparten
solo si el invitado quiere.
