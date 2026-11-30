# Veta — Decisiones pendientes

Lo que se ha supuesto para poder avanzar y espera la validación de Gabriel. **No se
resuelve por cuenta propia**: se pregunta. Al validarse, se pasa a `REQUISITOS.md` y
se marca aquí como cerrada.

| Id   | Asunto                                      | Estado                        |
| ---- | ------------------------------------------- | ----------------------------- |
| V-01 | Mención a Nupcialis en las webs             | Apagada, en standby           |
| V-02 | Dominio definitivo                          | **Esperando a Carmen**        |
| V-03 | Gestión del catálogo de haciendas/iglesias  | Cerrada: desde el popup       |
| V-04 | Indexación en buscadores                    | Cerrada: sí salen en Google   |
| V-05 | Número de colores y papel de cada uno       | **Esperando a Carmen**        |
| V-06 | Tamaño de las imágenes                      | Cerrada: 3000 px, PNG o JPG   |
| V-07 | Quién genera el enlace de los novios        | Cerrada: QR de activación     |
| V-08 | Carmen ve cuántas respuestas hay            | Cerrada: no ve nada           |
| V-09 | Umbrales de los avisos por defecto          | Cerrada: 60/30/30, editables  |
| V-10 | Cuándo salta el aviso de acuarelas          | **Gabriel lo piensa**         |
| V-11 | Fuentes por plantilla o elegidas            | Cerrada: Carmen las elige     |
| V-12 | Reiniciar si los novios pierden el enlace   | Supuesto, a validar           |
| V-13 | `vercel.json` de Nupcialis                  | Cambiado, a validar           |
| V-14 | Publicar sin confirmaciones                 | Cerrada: se puede publicar    |
| V-15 | Volver a las respuestas sin el enlace       | Cerrada: el móvil lo recuerda |
| V-16 | Botones de Google Maps en las composiciones | Supuesto, a validar           |
| V-17 | Programa en imagen sin imagen elegida       | Supuesto, a validar           |
| V-18 | Dónde salen los textos de iglesia/hacienda  | Supuesto, a validar           |

---

### V-01 · Mención a Nupcialis — **en standby**

Marca blanca total por ahora (respuesta 4). Quedará un interruptor de configuración,
apagado, para poner un «hecho con Nupcialis» en el pie si algún día se acuerda. No se
construye hasta que haga falta.

### V-02 · Dominio — **esperando a Carmen**

Carmen está decidiéndolo (respuesta 34). Mientras, `environment.prod.ts` lleva
`dominio-veta-pendiente.com`. Hace falta antes de V4.5 y para la redirección de
`vetaec.com/webs`.

### V-03 · Haciendas e iglesias — **cerrada**

Se dan de alta desde el popup de la boda, sin entrada propia en el menú (Gabriel,
2026-11-29).

### V-04 · Indexación — **cerrada: sí salen en Google**

Gabriel quiere que las webs salgan en Google (2026-11-29). Como en Nupcialis, la
etiqueta `noindex` viene en el HTML servido y **la quita la web solo cuando la boda está
publicada**: un borrador no se indexa nunca, y una **archivada tampoco** («Esta boda ya
se celebró» no debería ser lo primero al buscar sus nombres un año después). Sin
interruptor por boda.

### V-05 · Paletas: cuántos colores y qué papel tiene cada uno — **esperando a Carmen**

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

### V-10 · Cuándo salta «empezar acuarelas» — **Gabriel lo piensa**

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

### V-12 · Si los novios pierden el enlace — **a validar**

Con el cifrado, nadie puede recuperar las respuestas sin el enlace: es el precio de que
nadie más pueda leerlas. Supuesto: Carmen puede **reiniciar** las claves de una boda
(nuevo enlace de activación); las respuestas anteriores quedan **ilegibles para
siempre** y el panel lo dice antes con todas las letras. Conviene decírselo a los
novios al darles el enlace: «guardadlo bien».

### V-13 · El «Ignored Build Step» de Nupcialis — **cambiado, a validar**

Para que un cambio solo de Veta no despliegue Nupcialis, el `ignoreCommand` de la raíz
pasa de «solo `main`» a «solo `main` **y** si cambia algo fuera de `projects/veta` y
`docs/veta`». Compara con el último despliegue (`VERCEL_GIT_PREVIOUS_SHA`); si git no
puede comparar, construye, que es el fallo seguro. Si prefieres no tocar el despliegue
de Nupcialis ahora, se revierte esa línea y Nupcialis seguirá construyendo en cada push
a `main`.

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

### V-16 · Botones de Google Maps en las composiciones — **supuesto, a validar**

El encargo pone los botones a Google Maps solo bajo la opción A (una imagen). En las
composiciones 1–4 no hay botones: las imágenes, el texto y el autobús. **Pregunta para
Carmen**: ¿los quiere también en las composiciones? Es quitar una condición.

### V-17 · Programa en imagen sin imagen — **supuesto, a validar**

Si Carmen deja el programa en «imagen» pero aún no ha elegido ninguna (o se está
procesando), la web enseña la cronología de Nupcialis (vacía: «el programa llegará
pronto») en vez de un hueco. Lo mismo con «Cómo llegar» incompleto: sale el mapa.

### V-18 · Dónde salen los textos de la iglesia y la hacienda — **supuesto, a validar**

El encargo pide un texto propio de la hacienda y otro de la iglesia, con Jodit y fuente,
pero no dice dónde se ven. Los he puesto en «Cómo llegar», debajo de las imágenes y los
botones: primero la iglesia y luego la hacienda, y después el texto general. Solo salen
cuando «Cómo llegar» de Carmen está completo (si no, se ve el mapa de Nupcialis).
**Pregunta para Carmen**: ¿ahí, o en otro sitio?
