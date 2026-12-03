# Veta — Decisiones pendientes

Lo que se ha supuesto para poder avanzar y espera la validación de Gabriel. **No se
resuelve por cuenta propia**: se pregunta. Al validarse, se pasa a `REQUISITOS.md` y
se marca aquí como cerrada.

| Id   | Asunto                                      | Estado                        |
| ---- | ------------------------------------------- | ----------------------------- |
| V-01 | Mención a Nupcialis en las webs             | Apagada, en standby           |
| V-02 | Dominio                                     | Cerrada: ecveta.com           |
| V-03 | Gestión del catálogo de haciendas/iglesias  | Cerrada: desde el popup       |
| V-04 | Indexación en buscadores                    | Cerrada: nunca en Google      |
| V-05 | Número de colores y papel de cada uno       | Cerrada: hasta 6, automático  |
| V-06 | Tamaño de las imágenes                      | Cerrada: 3000 px, PNG o JPG   |
| V-07 | Quién genera el enlace de los novios        | Cerrada: QR de activación     |
| V-08 | Carmen ve cuántas respuestas hay            | Cerrada: no ve nada           |
| V-09 | Umbrales de los avisos por defecto          | Cerrada: 60/30/30, editables  |
| V-10 | Cuándo salta el aviso de acuarelas          | Cerrada: se queda como está   |
| V-11 | Fuentes por plantilla o elegidas            | Cerrada: Carmen las elige     |
| V-12 | Reiniciar si los novios pierden el enlace   | Cerrada: nunca se borran      |
| V-13 | `vercel.json` de Nupcialis                  | Cerrada: rama por proyecto    |
| V-14 | Publicar sin confirmaciones                 | Cerrada: se puede publicar    |
| V-15 | Volver a las respuestas sin el enlace       | Cerrada: el móvil lo recuerda |
| V-16 | Botones de Google Maps en las composiciones | Cerrada: bajo cada imagen     |
| V-17 | Programa en imagen sin imagen elegida       | Cerrada: esqueleto            |
| V-18 | Dónde salen los textos de iglesia/hacienda  | Cerrada: en «Cómo llegar»     |
| V-19 | Llave de emergencia de las respuestas       | **Abierta**: decide Gabriel   |
| V-20 | Qué acuarelas salen al filtrar por lugar    | Cerrada: como está            |

---

### V-01 · Mención a Nupcialis — **en standby**

Marca blanca total por ahora (respuesta 4). Quedará un interruptor de configuración,
apagado, para poner un «hecho con Nupcialis» en el pie si algún día se acuerda. No se
construye hasta que haga falta.

### V-02 · Dominio — **cerrada**

`ecveta.com` (Gabriel, 2026-11-30): el panel en `ecveta.com/webs`, las bodas en
`<slug>.ecveta.com`, y `ecveta.com` sigue enseñando la web de Carmen
(`veta-estudio-creativo.web.app`) a través de Vercel. Aún sin comprar. Los pasos, en
`PARA-GABRIEL.md` §4. `environment.prod.ts` ya lleva `ecveta.com`.

### V-03 · Haciendas e iglesias — **cerrada**

Se dan de alta desde el popup de la boda, sin entrada propia en el menú (Gabriel,
2026-11-29).

### V-04 · Indexación — **cerrada: nunca en Google** (cambiada el 2026-12-03)

Gabriel y Carmen (2026-12-03): las webs pueden llevar números de cuenta o fechas en
que la casa está vacía, se reparten por WhatsApp y nadie quiere salir en un buscador.
El `noindex` del HTML no se quita nunca (Veta sustituye `Indexacion` en su web), las
bodas nuevas nacen con `indexable: false` y el panel no ofrece el interruptor.

Lo que sigue es la decisión anterior, que ya no vale:

Gabriel quiere que las webs salgan en Google (2026-11-29). Como en Nupcialis, la
etiqueta `noindex` viene en el HTML servido y **la quita la web solo cuando la boda está
publicada**: un borrador no se indexa nunca, y una **archivada tampoco** («Esta boda ya
se celebró» no debería ser lo primero al buscar sus nombres un año después). Sin
interruptor por boda.

### V-05 · Paletas: cuántos colores y qué papel tiene cada uno — **cerrada**

Carmen (2026-12-03): con 6 colores sobra, y le vale el reparto automático de abajo.
No se cambia nada.

Respuesta 22: entre 3 y 6, a confirmar con Carmen. Lo que hace falta saber además es
**cómo los asigna**: la plantilla pinta seis papeles (principal, secundario, fondo,
superficie, texto y acento). Provisional (`repartirPapeles` en `dominio/paletas.ts`):

- el primero es el **principal**;
- el más claro, el **fondo**; el más oscuro, el **texto**;
- los demás, **secundario** y **acento** en su orden;
- la **superficie**, el fondo aclarado hacia el blanco.

Si Carmen prefiere asignarlos ella (p. ej. arrastrando cada muestra a su papel), se
añade al formulario de la paleta sin cambiar el modelo.

### V-06 · Tamaño de las imágenes — **cerrada**

Carmen entrega a **3000 px en el lado largo**, en **PNG o JPG** (ella usa PNG; se
admiten los dos). Máximo 25 MB. El servidor genera WebP a 480, 960, 1600 y 2400 px y
la web nunca sirve el original.

### V-07 · Quién genera el enlace de los novios — **cerrada**

Lo activan los novios **escaneando un QR** que genera Carmen desde la boda. Hasta que no
lo activan, el formulario no admite respuestas y **la web no se puede publicar**; el
panel lo avisa. Detalle en `REQUISITOS.md` §7.2.

### V-08 · Carmen ve cuántas respuestas hay — **cerrada**

No. Carmen no ve nada de las respuestas, ni el número. Solo si la boda está activada.

### V-09 · Umbrales por defecto — **cerrada**

60 días (acuarelas), 30 (web) y 30 (archivar). Carmen los cambia cuando quiera desde
la pantalla de avisos, y se guardan en `ajustes/avisos`.

### V-10 · Cuándo salta «empezar acuarelas» — **cerrada: se queda como está**

Gabriel (2026-12-03): sin módulo central de subidas por ahora; el aviso sigue
saltando en toda boda en borrador dentro del umbral. A cambio, publicar sin la
casilla de info completa pregunta antes (REQUISITOS §4.3).

Gabriel está pensando en **centralizar todas las subidas de imágenes en un módulo
pequeño**, en vez de que cada pantalla tenga la suya. Cuando lo decida, el aviso podrá
saltar mirando si la boda tiene acuarelas en ese módulo. Mientras tanto salta en toda
boda en borrador dentro del umbral.

Mi opinión, para cuando lo decidas: un **módulo central** («Acuarelas de la boda»,
con las imágenes de esa boda) y que portada, programa y cómo llegar **elijan** de ahí
en vez de subir cada una la suya. Es lo más simple para Carmen (sube todo de una vez
al empezar) y para el aviso (una sola pregunta: ¿hay imágenes?). Un componente de
subida reutilizable en cada pantalla es más rápido de hacer, pero deja las imágenes
repartidas.

### V-11 · Fuentes — **cerrada**

La plantilla pone su pareja de fuentes por defecto y Carmen puede cambiar la de
títulos y la de texto en «Diseño», y la de los textos con Jodit (portada, hacienda,
iglesia). Cada fuente se ve escrita en su propia letra al elegirla.

### V-12 · Las respuestas no se pierden nunca — **cerrada**

Gabriel (2026-11-30): «en ningún caso podemos perder las respuestas; no es
negociable». Por eso **nada borra sobres**: reiniciar la activación archiva las llaves
de antes (`privado/llaves-<generación>`) y deja los sobres donde están, marcados con
su generación. Un enlace viejo sigue abriendo sus respuestas para siempre, y se puede
cambiar igual que el nuevo. Lo único que sigue siendo verdad es lo que pide el
cifrado: si los novios pierden **todas** las copias de su enlace, nadie puede abrirlas
(ni Carmen ni Gabriel), aunque sigan guardadas.

**Abierto** (ver V-19): si eso tampoco puede pasar, hace falta una llave de
emergencia, y eso cambia quién puede leer.

### V-13 · Vercel: Nupcialis y Veta no se pisan — **cerrada**

Lo que importa (Gabriel): un cambio en Nupcialis no afecta a Veta ni al revés. Cada
proyecto de Vercel tiene su rama de producción: Nupcialis `main`, Veta `veta/webs`.
Además, Nupcialis no construye si solo cambia `projects/veta` o `docs/veta`, y Veta no
construye en otras ramas. Qué tocar en Vercel: `PARA-GABRIEL.md` §2.

### V-14 · Publicar sin confirmaciones — **cerrada**

Si la sección Confirmación está oculta, se publica sin activar nada (Gabriel,
2026-11-29). Si está visible, hace falta la activación por QR.

### V-15 · Volver a las respuestas sin el enlace a mano — **cerrada**

Gabriel (2026-11-29): el móvil de los novios recuerda su enlace (almacenamiento del
navegador, solo en ese subdominio) al activar o al abrirlo. Al entrar en la web de la
boda desde ese móvil sale abajo «Ver las confirmaciones», que un invitado no ve nunca;
y si vuelven a escanear el QR de Carmen, en vez de «Este código ya no vale» se les
lleva a sus respuestas. Riesgo asumido: quien tenga su móvil desbloqueado puede verlas,
igual que su WhatsApp. Si el enlace recordado deja de valer (lo cambió el otro), se
olvida solo.

### V-16 · Botones de Google Maps en las composiciones — **cerrada**

Debajo de cada imagen (Gabriel): bajo la primera, la ceremonia; bajo la segunda, la
celebración (en una civil, la primera es la celebración). Se agruparán si no queda
bien.

**Cambio, 2026-12-01 (Gabriel)**: cada sitio en su ficha (como las del mapa de
Nupcialis), con el texto de Carmen y su botón «Cómo llegar» debajo. Bajo las imágenes,
ninguno.

### V-17 · Programa en imagen sin imagen — **cerrada**

Un esqueleto con la forma de una acuarela (Gabriel), nunca el timeline. La proyección
lo marca como `pendiente`.

### V-18 · Dónde salen los textos de la iglesia y la hacienda — **cerrada**

En «Cómo llegar», de momento (Gabriel). Moverlos es fácil.

### V-19 · ¿Llave de emergencia para las respuestas? — **abierta, decide Gabriel**

Con V-12 ya no se borra nada. Queda un caso: que los novios pierdan **todas** las
copias de su enlace (los dos móviles, el WhatsApp, el QR descargado). Entonces las
respuestas siguen guardadas pero nadie puede abrirlas. Dos caminos, y no hay un
tercero que dé las dos cosas:

1. **Como ahora**: solo los novios pueden leerlas, nunca nadie más. Para que perderlas
   sea casi imposible ya hay varias copias (el móvil lo recuerda, el QR para la
   pareja, «Enviar»). Se podría añadir un PDF con el enlace al activar.
2. **Llave de emergencia**: al activar, la llave se guarda también cifrada para una
   llave de recuperación que custodias tú, fuera de internet (un fichero en un USB).
   Si los novios lo pierden todo, tú puedes recuperarla. A cambio, **tú podrías leer
   las respuestas**, lo que hoy no es posible y contradice «ni Carmen ni yo».

### V-20 · Qué acuarelas salen al filtrar la galería por lugar — **cerrada: como está**

Se probó la opción 3 («asociar la acuarela a este lugar») y Gabriel la retiró el
mismo día (2026-12-03): no convencía. Si Carmen quiere reutilizar una imagen de otra
boda, la busca en la galería y la elige. El filtro por sitio sigue enseñando las
imágenes de las carpetas de sus bodas.

Hoy (2026-12-02), filtrar la galería por una hacienda o una iglesia enseña **todas**
las imágenes de las carpetas de las bodas celebradas allí: también las del programa
del día, los mapas o los QR, que casi nunca se reutilizan. Lo que se busca de verdad
es la acuarela **del lugar** (la fachada de la iglesia, la hacienda).

Gabriel lo pregunta a Carmen. Caminos posibles, de menos a más trabajo:

1. **Solo las que se usaron en «Cómo llegar»** de esas bodas: las de la ficha de la
   iglesia o la hacienda. No pide nada a Carmen; se deduce de dónde se usó cada imagen.
2. **Marcar la imagen** al subirla o después: «iglesia», «hacienda», «programa»,
   «otra». Exacto, pero es un paso más para Carmen.
3. **Guardar la acuarela en el catálogo del lugar** (como ya se guardan su texto y su
   ubicación): «Usar la acuarela guardada de San Andrés». La más directa al crear una
   boda, pero solo guarda una por lugar.

Mientras tanto se queda como está.
