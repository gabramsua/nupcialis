# Veta — Decisiones pendientes

Lo que se ha supuesto para poder avanzar y espera la validación de Gabriel. **No se
resuelve por cuenta propia**: se pregunta. Al validarse, se pasa a `REQUISITOS.md` y
se marca aquí como cerrada.

| Id   | Asunto                                               | Estado                  |
| ---- | ---------------------------------------------------- | ----------------------- |
| V-01 | Mención a Nupcialis en las webs                      | Apagada, en standby     |
| V-02 | Dominio definitivo                                   | **Esperando a Carmen**  |
| V-03 | Gestión del catálogo de haciendas/iglesias           | Supuesto, a validar     |
| V-04 | Indexación en buscadores                             | Supuesto, a validar     |
| V-05 | Número de colores y papel de cada uno                | **Esperando a Carmen**  |
| V-06 | Tamaño de las imágenes                               | Propuesta, a validar    |
| V-07 | Quién genera el enlace de los novios                 | **Decisión de Gabriel** |
| V-08 | Carmen ve cuántas respuestas hay                     | Supuesto, a validar     |
| V-09 | Umbrales de los avisos por defecto                   | Supuesto, a validar     |
| V-10 | Cuándo salta el aviso de acuarelas                   | Supuesto, a validar     |
| V-11 | Fuentes por plantilla o elegidas                     | Supuesto, a validar     |
| V-12 | Reiniciar las claves si los novios pierden el enlace | Supuesto, a validar     |
| V-13 | `vercel.json` de Nupcialis                           | Cambiado, a validar     |

---

### V-01 · Mención a Nupcialis — **en standby**

Marca blanca total por ahora (respuesta 4). Quedará un interruptor de configuración,
apagado, para poner un «hecho con Nupcialis» en el pie si algún día se acuerda. No se
construye hasta que haga falta.

### V-02 · Dominio — **esperando a Carmen**

Carmen está decidiéndolo (respuesta 34). Mientras, `environment.prod.ts` lleva
`dominio-veta-pendiente.com`. Hace falta antes de V4.5 y para la redirección de
`vetaec.com/webs`.

### V-03 · Haciendas e iglesias: dónde se gestionan — **a validar**

Supuesto: **sin pantalla propia en el menú** (el encargo no la pone). Se dan de alta
desde el propio selector del alta de boda («+ Añadir hacienda») y se editan desde el
detalle. Si Carmen acaba con muchas, una pantalla de catálogo es poco trabajo.

### V-04 · Indexación — **a validar**

Supuesto: **ninguna web de Veta se indexa**, sin interruptor (`noindex` en el HTML
servido, como Nupcialis por defecto). Son webs privadas que se reparten por enlace.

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

### V-06 · Tamaño de las imágenes — **propuesta, a validar**

Respuesta 27: lo elegimos nosotros. Propuesta:

- Carmen entrega **3000 px en el lado largo**, PNG (si lleva transparencia) o JPG.
  Máximo 25 MB por fichero.
- El original se guarda y no lo descarga ningún invitado.
- El servidor genera **WebP a 480, 960, 1600 y 2400 px**. La web usa `srcset`: un
  móvil descarga la de 960 (≈150–300 kB), no la de 25 MB.

Motivo de los 3000 px: cubre una portada a pantalla completa en un monitor 4K a la
mitad de su densidad y deja margen para recortar, sin subir ficheros de 100 MB.

### V-07 · Quién genera el enlace de los novios — **decisión de Gabriel**

Pediste que ni Carmen ni tú podáis leer las respuestas. Las primitivas están hechas
(`dominio/cifrado.ts`) y sirven para las dos opciones:

**A. Lo genera Carmen** desde el panel y se lo pasa a los novios. Simple, y el
formulario funciona desde el primer día. Pero **Carmen tiene el enlace delante**: si
se lo guarda, puede leerlo todo. La garantía queda en «no se lo guarda».

**B. Lo activan los novios** (lo que he supuesto). Carmen les manda un enlace de
activación de un solo uso; al abrirlo, **el navegador de los novios** crea las claves
y les enseña su enlace privado para guardarlo. Carmen nunca ve el secreto. A cambio:
el formulario **no admite respuestas hasta que los novios activan**, y el panel de
Carmen tiene que enseñarle «pendiente de activar por los novios».

Mi recomendación es **B**, porque es la única que cumple lo que pediste. Con A, «ni
Carmen ni yo» sería una promesa de buena fe.

### V-08 · Carmen ve el número de respuestas — **a validar**

Supuesto: el panel enseña **cuántas** respuestas hay (es un metadato, no contenido) y
nada más. Ni nombres, ni si vienen, ni menús. Si prefieres que tampoco vea el número,
se quita.

### V-09 · Umbrales por defecto — **a validar con Carmen**

Acuarelas **60 días** antes, web **30 días** antes, archivar **30 días** después. Se
cambian en la pantalla de avisos.

### V-10 · Cuándo salta «empezar acuarelas» — **a validar**

El panel no sabe si Carmen ya ha pintado. Supuesto: salta si la boda está **en
borrador y no tiene ninguna acuarela subida**. En cuanto sube una, se apaga. Alternativa:
una casilla «acuarelas hechas» en la boda, como la de info completa.

### V-11 · Fuentes: por plantilla o elegidas — **a validar**

En Nupcialis la tipografía la fija cada plantilla. Supuesto para Veta: la plantilla
pone su pareja por defecto y Carmen puede **cambiar la de títulos y la de texto** en
«Diseño» (y la del texto de la portada y de los textos de hacienda e iglesia). Sin
esto, sus fuentes subidas no tendrían dónde usarse.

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
