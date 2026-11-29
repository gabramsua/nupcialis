# Veta — Decisiones pendientes

Lo que se ha supuesto para poder avanzar y espera la validación de Gabriel. **No se
resuelve por cuenta propia**: se pregunta. Al validarse, se pasa a `REQUISITOS.md` y
se marca aquí como cerrada.

| Id   | Asunto                                     | Estado                       |
| ---- | ------------------------------------------ | ---------------------------- |
| V-01 | Mención a Nupcialis en las webs            | Apagada, en standby          |
| V-02 | Dominio definitivo                         | **Esperando a Carmen**       |
| V-03 | Gestión del catálogo de haciendas/iglesias | **Pregunta a Gabriel**       |
| V-04 | Indexación en buscadores                   | **Pregunta a Gabriel**       |
| V-05 | Número de colores y papel de cada uno      | **Esperando a Carmen**       |
| V-06 | Tamaño de las imágenes                     | **Pregunta a Gabriel**       |
| V-07 | Quién genera el enlace de los novios       | Cerrada: QR de activación    |
| V-08 | Carmen ve cuántas respuestas hay           | Cerrada: no ve nada          |
| V-09 | Umbrales de los avisos por defecto         | Cerrada: 60/30/30, editables |
| V-10 | Cuándo salta el aviso de acuarelas         | **Gabriel lo piensa**        |
| V-11 | Fuentes por plantilla o elegidas           | Cerrada: Carmen las elige    |
| V-12 | Reiniciar si los novios pierden el enlace  | Supuesto, a validar          |
| V-13 | `vercel.json` de Nupcialis                 | Cambiado, a validar          |
| V-14 | Publicar sin confirmaciones                | Supuesto, a validar          |

---

### V-01 · Mención a Nupcialis — **en standby**

Marca blanca total por ahora (respuesta 4). Quedará un interruptor de configuración,
apagado, para poner un «hecho con Nupcialis» en el pie si algún día se acuerda. No se
construye hasta que haga falta.

### V-02 · Dominio — **esperando a Carmen**

Carmen está decidiéndolo (respuesta 34). Mientras, `environment.prod.ts` lleva
`dominio-veta-pendiente.com`. Hace falta antes de V4.5 y para la redirección de
`vetaec.com/webs`.

### V-03 · Haciendas e iglesias: dónde se gestionan — **pregunta a Gabriel**

El encargo no pone una pantalla de «Haciendas e iglesias» en el menú. Lo que he hecho:
se dan de alta **desde el propio popup de la boda** («+ Añadir una hacienda que no
está»), sin salir de él. **Pregunta**: ¿te vale así, o quieres una entrada más en el
menú para verlas todas, editarlas y borrarlas?

### V-04 · Que las webs no salgan en Google — **pregunta a Gabriel**

Lo que he hecho: **ninguna web de Veta aparece en Google** (llevan la etiqueta
`noindex`), sin opción de cambiarlo. Son webs que se reparten por enlace. **Pregunta**:
¿te vale, o hay novios que querrían salir al buscar sus nombres?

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

### V-06 · Tamaño de las imágenes — **pregunta a Gabriel**

Dijiste que lo eligiéramos nosotros. Lo que he propuesto:

- Carmen entrega cada acuarela a **3000 px en el lado largo**, en PNG (si tiene
  transparencia) o JPG. Máximo 25 MB por fichero.
- Se guarda ese original, y el servidor saca **cuatro copias ligeras** (WebP a 480,
  960, 1600 y 2400 px). Un invitado en el móvil descarga la de 960 (unos 200 kB), nunca
  el original.

**Pregunta**: ¿le paso a Carmen «3000 px en el lado largo, PNG o JPG»? Esto queda
pendiente también de cómo centralices las subidas (V-10).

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

### V-14 · Publicar sin confirmaciones — **a validar**

La regla es «sin activar no se publica». Supuesto: si Carmen **oculta la sección
Confirmación** porque esa boda no quiere formulario, no hace falta activar nada y se
puede publicar. Si prefieres que la activación sea obligatoria siempre, es quitar esa
excepción.
