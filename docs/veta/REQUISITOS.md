# Veta — Documento de requisitos

**Producto:** herramienta interna de **Veta Estudio Creativo** (Carmen) para montar y
mantener las webs de boda de sus clientes, con sus acuarelas, su papelería y sus
paletas. Los novios **no** tienen panel: la web la monta Veta.
**Base:** el plan básico de Nupcialis, reutilizado desde el mismo repositorio (§2).
**Fecha del documento:** 2026-11-29
**Fuente:** `docs/veta/ENCARGO.md` (el encargo y las 35 respuestas). Lo que no está ahí
y se ha decidido para poder avanzar está marcado con su `V-xx` de `PENDIENTES.md`.

---

## 1. Visión y actores

Carmen vende a cada pareja papelería, acuarelas y, ahora, la web. Para ella la web
tiene que ser **un paso más del encargo, no un proyecto**: dar de alta la boda con
cuatro datos, subir las acuarelas que contrataron, elegir plantilla y paleta, ordenar
las secciones al gusto de los novios y publicar.

| Actor          | Quién                    | Acceso                                                            |
| -------------- | ------------------------ | ----------------------------------------------------------------- |
| **Estudio**    | Carmen (Veta)            | Panel en `<dominio>/webs`, correo y contraseña importados de Veta |
| **Superadmin** | Gabriel                  | El mismo panel, con Google. Ve y puede todo lo del estudio        |
| **Novios**     | La pareja                | **Sin panel.** Solo un enlace privado a sus confirmaciones (§7)   |
| **Invitado**   | Cualquiera con el enlace | Web pública en `<slug>.<dominio>`. Sin identificarse nunca        |

Hoy el estudio es **una sola cuenta**. El modelo admite más (§3), pero no se
construye pantalla de usuarios: si hace falta otra, la da de alta Gabriel.

**Cliente único.** Veta no es el primer caso de un «plan agencia»: no se construye
nada multi-estudio. Todo lo que sea de Veta vive en el proyecto de Veta.

**Marca blanca total**, con el interruptor preparado y apagado (`V-01`): ninguna web
de Veta dice «Nupcialis».

---

## 2. Arquitectura

### 2.1 Decisiones cerradas

| Área                 | Decisión                                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Repositorio          | **El de Nupcialis**, como segunda aplicación del workspace de Angular (`projects/veta`)                          |
| Código compartido    | Design system, módulos del panel del plan básico y componentes públicos: **los mismos ficheros**, no una copia   |
| Datos                | **Proyecto de Firebase propio** (Firestore, Auth, Storage, Functions, App Check). Nada se comparte con Nupcialis |
| Hosting              | **Proyecto de Vercel propio**, rama `veta/webs`; Nupcialis sigue en `main`. Ninguno despliega al otro (`V-13`)   |
| Dominio              | `<slug>.ecveta.com` para cada web y `ecveta.com/webs` para el panel (`V-02`)                                     |
| Web de Veta          | Sigue en su Firebase Hosting; `ecveta.com` la enseña con un proxy de Vercel (`PARA-GABRIEL.md` §4)               |
| Modelo de datos      | **El de Nupcialis** para todo lo que se reutiliza (`weddings/{id}`, `faqs`, `formQuestions`, proyección pública) |
| Mejoras de Nupcialis | Las de los módulos reutilizados llegan solas. Los módulos nuevos llegan **desconectados**                        |
| i18n                 | Transloco con ámbito `veta`. Español; todas las cadenas en fichero desde el primer commit                        |

### 2.2 Cómo se reparte el código

```
src/app/                    Nupcialis. La app de Veta importa de aquí lo compartido.
projects/veta/src/
  environments/             configuración de Firebase de Veta (sustituye a la de Nupcialis al compilar)
  app/
    dominio/                lógica pura de Veta: avisos, paletas, bodas, cifrado… con sus tests
    core/                   puertas y servicios propios (bodas, catálogos, galería, fuentes)
    features/
      panel/                el panel de Carmen: shell, bodas, avisos, paletas, fuentes…
      web/                  la web pública de Veta (portada, programa, cómo llegar…)
      respuestas/           la página privada de los novios
  public/i18n/veta/es.json  las cadenas de Veta (ámbito `veta`)
```

**La configuración de Firebase se sustituye al compilar** (`fileReplacements` de
`angular.json`): el código compartido importa `environments/environment`, y en el
build de Veta ese fichero es el de Veta. Así ningún componente de Nupcialis tiene
que saber para quién compila.

### 2.3 La boda que se edita: `BODA_ACTIVA`

Los stores del panel de Nupcialis sacaban el `weddingId` del claim de la pareja
(regla 1 de Nupcialis). En Veta no hay pareja con sesión: Carmen abre una boda de su
lista. Los stores lo piden ahora a `injectBodaActiva()` (`src/app/core/boda-activa`):
si alguien provee `BODA_ACTIVA`, esa boda; si no, la de la sesión. Nupcialis no lo
provee y no nota nada. Veta lo provee en la ruta del detalle, con el id de la ruta.

**Eso no es sacar permisos de la URL.** El permiso sale del claim `estudio` y lo
deciden las reglas del proyecto de Veta (§3); la URL solo dice cuál de sus bodas
quiere ver. La regla de oro 1 de Veta queda así: **ningún permiso sale de la URL ni
de un campo que mande el cliente**.

---

## 3. Autenticación y autorización

- **Claims**: `{ estudio: true }` para Carmen y `{ superadmin: true }` para Gabriel.
  Los pone una función con el Admin SDK; el cliente no los escribe nunca.
- **Métodos**: correo y contraseña, y Google. **Solo en el dominio del panel**: las
  webs de los novios no tienen acceso de nadie, así que no hay que autorizar un
  dominio por boda (la regla 8 de Nupcialis no aplica en Veta).
- **Importar a Carmen sin contraseña nueva**: si su cuenta está en el Firebase Auth
  del proyecto de la web de Veta, se exporta con sus hashes
  (`firebase auth:export`) y se importa en el proyecto nuevo (`auth:import` con los
  parámetros de hash del proyecto de origen). Lo hace Gabriel (`PARA-GABRIEL.md`).
- **Lo que puede el estudio**: todo lo del panel. **Lo que no puede nadie** desde el
  navegador: los campos de sistema (`status`, `slug`, `ownerUids`, contadores), que
  los mueve el servidor, y **leer las respuestas de los invitados** (§7).

---

## 4. Bodas

### 4.1 El alta

Popup con el mínimo:

| Campo                | Dónde se guarda                     | Notas                                                   |
| -------------------- | ----------------------------------- | ------------------------------------------------------- |
| Nombre del novio     | `couple.partnerA`                   | Mismo campo que Nupcialis: la portada lo pinta ya       |
| Nombre de la novia   | `couple.partnerB`                   | Ídem. Las etiquetas «novio»/«novia» son solo del panel  |
| Fecha de la boda     | `weddingDate`                       | Medianoche UTC del día, como en Nupcialis               |
| Fecha de lanzamiento | `veta.launchDate`                   | **Solo referencia** para los avisos. Publicar es manual |
| Hacienda             | `veta.venueId` + `veta.venueText`   | Del catálogo, y además texto propio (§4.4)              |
| Iglesia              | `veta.churchId` + `veta.churchText` | Ídem. Sin iglesia = ceremonia civil                     |
| Info completa        | `veta.infoCompleta`                 | Casilla de Carmen. **No impide publicar nunca**         |
| Subdominio (slug)    | `slug`                              | Propuesto desde los nombres; Carmen lo cambia (§4.5)    |

Al crear la boda el servidor:

1. Reserva el slug en `slugs/{slug}` por transacción.
2. Crea `weddings/{id}` en **borrador** con el plan básico de Veta (§5).
3. **Copia** las preguntas precargadas del formulario (§6.1) y las FAQ precargadas
   (§6.2) en la boda. Copia, no referencia: lo que se cambie después en la plantilla
   no toca las bodas ya creadas.
4. Recuerda los ajustes que Carmen dejó en la boda anterior cuando el encargo lo
   pide (el autobús de «Cómo llegar», §5.4).

### 4.2 El listado

- Tabla con todas las bodas: nombres, fecha, lanzamiento, hacienda, iglesia, estado,
  info completa y aviso (§8).
- **Ordenado por fecha de la boda**, de la más cercana a la más lejana.
- **Filtros por todos los campos**: texto (nombres, slug), rango de fechas de boda y
  de lanzamiento, hacienda, iglesia, estado e info completa. El de estado tiene
  además «En borrador y publicadas» (las vigentes), que es con lo que abre el
  listado; «Quitar filtros» vuelve a él.
- **Agrupar** por hacienda, iglesia o info completa.
- CRUD: crear (popup), abrir el detalle, editar los datos del alta y borrar.
- **Revisar cómo se ve**, para hacer seguimiento de defectos: «Ver la web» (en otra
  pestaña) si está publicada, y «Vista previa» si no, que abre el detalle con la
  vista previa encima.
- **Borrar** pide escribir el slug para confirmar y borra datos, slug y ficheros
  propios de la boda (no las imágenes de la galería, que son de Carmen). Archivar
  (§4.3) es lo normal; borrar es para errores.

### 4.3 Estados

`draft` (**Borrador**) → `active` (**Publicada**) → `archived` (**Archivada**), los
mismos valores que Nupcialis.

- Toda boda nace en borrador. Un borrador **no se ve**: su subdominio responde como
  inexistente.
- Publicar y volver a borrador: botón en el detalle. No exige la casilla de info
  completa, pero **sí que las confirmaciones estén activadas** por los novios si la
  sección Confirmación está visible (§7.2). Si la casilla no está marcada, publicar
  pregunta antes: esperar, publicar sin marcarla, o «Está todo: marcar y publicar»
  (Gabriel, 2026-12-03).
- **Archivar**: botón en el detalle, y aviso cuando toca (§8). No borra ninguna
  imagen, texto ni dato.
- **Una archivada dice «Esta boda ya se celebró»** con los nombres. Es distinto de
  Nupcialis, donde una boda en cuarentena se comporta como inexistente, y es lo que
  pidió Gabriel. Las respuestas siguen accesibles para los novios.
- **Reactivar** una archivada: botón, aunque no se espere usarlo.

### 4.4 Haciendas e iglesias

Catálogo `lugares/{id}` reutilizable entre bodas:

```
lugares/{lugarId}
  tipo: 'hacienda' | 'iglesia'
  nombre: string
  direccion: string
  coords: { lat, lng } | null      // para el botón de Google Maps
  texto: string                    // HTML de Jodit, saneado en servidor
  ubicacion: { lat, lng, direccion } | null
```

Y en cada boda, **además**, un texto propio de la hacienda y de la iglesia
(`veta.venueText`, `veta.churchText`), con Jodit y fuente a elegir: Carmen lo pidió
expresamente. Al elegir un lugar del catálogo, su texto se copia como punto de
partida y se edita en la boda.

Gestión del catálogo: desde el propio selector del alta y del detalle («añadir
hacienda»), sin pantalla de menú propia (`V-03`, cerrada). En el alta, primero la
iglesia y luego la hacienda; junto a cada una, una papelera la borra del catálogo
tras confirmar, diciendo qué bodas la tienen y en qué estado (esas bodas conservan su
texto y su ubicación, que son copias). El texto del catálogo se
escribe desde una boda: bajo el texto de la iglesia o de la hacienda, «Guardar este
texto en <sitio> para las próximas bodas». Una boda vacía puede «empezar con el
texto guardado». Guardarlo no cambia las bodas que ya lo copiaron.

### 4.5 El subdominio

Lo decide Veta al crear o editar la boda (lo habla antes con los novios). Mismas
reglas que Nupcialis: minúsculas, dígitos y guiones, 3–40 caracteres, únicos por
transacción, y la lista de reservados más `webs`. Cambiarlo libera el anterior; los
enlaces viejos dejan de funcionar y el panel lo avisa antes: al guardar una boda
ya creada con otra dirección, un popup explica qué se rompe (dirección vieja,
invitaciones impresas, enlace privado de los novios, QR sin usar) y pide confirmarlo,
con más fuerza si está publicada o con las confirmaciones activadas. Se deja cambiar
siempre (Gabriel, 2026-12-03).

---

## 5. El detalle de una boda

Es **el panel del plan básico de Nupcialis**, con sus pantallas y su estética,
abierto sobre la boda elegida. Lo que entra:

Las pestañas de la boda, en este orden: **Datos, Diseño, Web, Portada, Acuarelas,
Programa, Cómo llegar, Autobuses, Formulario, Regalos y Preguntas frecuentes**.

| Pantalla de Nupcialis        | En Veta                                                                                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Datos de la boda             | Sí, **sin** «Cómo entran los invitados», «Acompañantes» ni «Lugares» (tienen pestaña)                                               |
| Diseño                       | Plantillas de Nupcialis y **paletas de Carmen** (§6.3). Sin foto de portada                                                         |
| La Web (secciones)           | Sí: ordenar y ocultar secciones, igual que Nupcialis, y **ocultar el título** de cada una (va dibujado en la acuarela)              |
| Portada                      | **Nuevo**: la acuarela o foto de portada y su texto                                                                                 |
| Acuarelas de la boda         | **Nuevo**: galería pequeña con las imágenes de esta boda (§6.5)                                                                     |
| Timeline                     | Sí. Se publica como «Programa» solo si Carmen lo elige (§5.3)                                                                       |
| Cómo llegar (mapa)           | Sí, y además las plantillas de imágenes de Veta (§5.4)                                                                              |
| Autobuses                    | Sí, íntegro                                                                                                                         |
| Formulario de confirmaciones | Sí, sobre las preguntas copiadas al crear la boda (§6.1). Sin preguntas por invitado ni fecha límite; con vista previa que no envía |
| Regalos                      | La cuenta, **dos Bizum** (el de cada novio, con su nombre) y la visibilidad. **Sin lista de regalos**                               |
| Preguntas frecuentes         | Sí, sobre las copiadas al crear la boda (§6.2)                                                                                      |

**Mandar la web a los novios**: en «La web», plegado. Un mensaje de Carmen a los
novios con el enlace de su boda, para cuando esté publicada; por WhatsApp o
copiándolo.

El visor de «La web» (junto a la lista de secciones) pinta lo mismo que la vista
previa: la plantilla con las piezas de Veta, no las de Nupcialis.

**Vista previa**: desde la cabecera de la boda, Carmen ve la web tal como va
(móvil u ordenador), con lo guardado hasta ese momento. Es solo para mirar: no se
puede pulsar nada dentro. Con «Exportar a PDF», la web tal como se ve en el marco,
en una sola hoja larga, desde el diálogo de imprimir del navegador.

Los avisos de lo que bloquea la boda (p. ej. «faltan las confirmaciones por activar»)
salen plegados: se abren al pulsar.

Todo lo demás de Nupcialis (invitados, mesas, quiz, galería de invitados, playlist,
libro, presupuesto…) **no existe** en Veta. Si un día se reutiliza algo más, llega
desconectado.

### 5.1 La web pública

Muy parecida al plan básico de Nupcialis, pero **en una sola página**: todo se ve
bajando, y nada se abre en otra pantalla (ni el formulario ni un mapa aparte).
Secciones, en el orden por defecto:

1. **Portada**: acuarela o foto (la sube Veta), nombres y cuenta atrás. Puede llevar
   un texto con Jodit, y fuente y tamaño a elegir. O, en su lugar, la **portada tipo
   invitación** (§5.1.1).
2. **Programa** (§5.3).
3. **Cómo llegar** (§5.4).
4. **Autobuses**: el componente de Nupcialis, con cada ruta en su ficha: «Ida» o
   «Vuelta» y la hora en la misma fila, la salida a un lado y el destino al otro, y
   la nota algo separada debajo.
5. **Confirmación**: el formulario de Nupcialis, **abierto y cifrado** (§7), dentro de
   la página. `/confirmar` y `/mapa` de enlaces viejos llevan a la web.
6. **Preguntas frecuentes**: el componente de Nupcialis, **sin grupos**: son pocas, ni
   el panel pide categoría ni la web las agrupa.
7. **Regalos**: si su visibilidad lo indica.

Se ordenan y se ocultan desde «La Web». **Ninguna web sale en Google** (`V-04`,
cambiada el 2026-12-03): el `noindex` viene en el HTML servido y no se quita nunca, y
el panel no ofrece «Que nuestra web salga en Google».

#### 5.1.1 Portada tipo invitación y fondo de la web (Carmen, 2026-12-18)

- **Portada tipo invitación** (`veta.portada`): sustituye entera a la de la plantilla,
  como una invitación de papel. Mini acuarela opcional de la galería (pequeña, mediana
  o grande), nombres, fecha, el texto de la portada y, si se quiere, la cuenta atrás.
  **Cuatro disposiciones cerradas**, no piezas que se colocan a mano (no es un
  maquetador): acuarela arriba; nombres arriba; fecha en grande; en tarjeta con marco.
  El resto de la web sigue con la plantilla, y la invitación usa su tinta, su acento y
  sus fuentes. Nupcialis lo permite con la sustitución `portadaEntera`.
- **Fondo de la web** (`veta.fondo`): una imagen de la galería detrás de toda la web,
  quieta llenando la pantalla o repetida como textura. Sin imagen, el color de la
  paleta. Las plantillas dejan ver la imagen porque su fondo pasa a ser
  `--np-fondo-lienzo` (transparente).

Las dos se proyectan a `public/veta` (`invitacion`, `fondo`) y se eligen en la pestaña
«Portada».

### 5.2 Fuentes en la web

Donde hoy una plantilla de Nupcialis fija su tipografía, en Veta Carmen puede elegir
la de títulos y la de texto entre las precargadas y las suyas (§6.4). Se aplica con
variables CSS sobre la plantilla, igual que la paleta.

### 5.3 Programa

Dos modos, elegidos con un botón expreso:

- **Imagen** (lo normal): la sube Veta a cada boda.
- **Timeline de la herramienta**: la cronología del día de Nupcialis.

### 5.4 Cómo llegar

Dos opciones:

- **A. Una imagen PNG** que sube Veta. Debajo, **dos botones** a Google Maps
  (ceremonia y celebración) si la ceremonia es religiosa, o **uno** si es civil.

**La ceremonia y la celebración** (en las dos opciones), debajo del texto general:
cada una en su **ficha, como las del mapa de Nupcialis** (icono, tipo, borde y fondo
suaves). Dentro, el texto de Carmen de la iglesia o la hacienda, en su fuente y su
tamaño; si no lo hay, el nombre y la dirección del mapa. Debajo, su botón, que dice
solo «Cómo llegar» y sale si el sitio tiene chincheta. Bajo las imágenes no hay
botones. La chincheta se guarda en el catálogo desde el propio popup de la
ubicación, debajo del pin («Guardar esta ubicación en… para las próximas bodas»;
«Usar la ubicación guardada de…» si la boda no tiene): las bodas nuevas con ese
sitio nacen con ella.

- **B. Una de cuatro plantillas fijas**, con las imágenes que sube Veta:

| Plantilla | Composición                                                                   |
| --------- | ----------------------------------------------------------------------------- |
| 1         | Dos imágenes en diagonal: una arriba a la izquierda y otra abajo a la derecha |
| 2         | Como la 1, con una tercera imagen ocupando **todo** el fondo                  |
| 3         | Tres imágenes en **V**. **En móvil la V se convierte en «>»**                 |
| 4         | Como la 3, con una cuarta imagen ocupando **todo** el fondo                   |

En las dos opciones:

- **Texto opcional** con Jodit, con su fuente y su tamaño como el de la portada,
  **siempre debajo** del banco de imágenes (`veta.textos.comoLlegar`; el
  `veta.comoLlegar.texto` de antes se lee como punto de partida y no se pierde).
- **Autobús**: al final, un icono de autobús con una etiqueta breve que lleva a la
  sección de Autobuses. Lo decide una casilla por boda **que se recuerda** para la
  siguiente boda que se cree (`ajustes/recordados.autobusEnComoLlegar`).

```
weddings/{id}.veta.comoLlegar
  modo: 'imagen' | 'plantilla'
  plantilla: 1 | 2 | 3 | 4
  imagenes: { [hueco: string]: imagenId }   // 'unica' | 'a' | 'b' | 'c' | 'fondo'
  texto: string                             // HTML saneado
  autobus: { mostrar: boolean, etiqueta: string }
```

### 5.5 Imágenes de la boda

Toda imagen de la web (portada, programa, cómo llegar) es **una referencia a una
imagen de la galería** (§6.5), no una copia: Carmen sube cada acuarela una vez y la
reutiliza. Subir desde el detalle de la boda la guarda en la galería, en una carpeta
de esa boda.

---

## 6. Las pantallas de Carmen

### 6.1 Formulario de confirmación (plantilla)

Las preguntas precargadas para todas las bodas, con el mismo editor de Nupcialis
(tipos, opciones, obligatoria, «solo a quien confirma que viene»). Se **copian** al
crear cada boda y después se editan o borran en la boda. Sin `target` de acompañante
ni `mapsTo`: no hay invitados en los que aterrizar.

### 6.2 Preguntas frecuentes (plantilla)

Exactamente igual que la anterior, con el editor de FAQ de Nupcialis.

### 6.3 Paletas

**Tiene que ser extraordinariamente sencilla.**

```
paletas/{paletaId}
  nombre: string
  colores: string[]     // 3–6 hexadecimales '#RRGGBB' (V-05: número exacto pendiente)
  orden: number
```

- Alta en una línea: nombre y los hexadecimales **pegados de una vez** (separados por
  espacios, comas o saltos de línea; con o sin `#`; de 3 o 6 cifras). Se ven las
  muestras al instante.
- **Ordenar por tonalidad** según el **color principal** (el primero), con los
  grises al final. También orden manual.
- Editar y borrar en el sitio. Borrar una paleta usada no toca ninguna boda: cada
  boda guarda **su copia**.
- **Del hex a la web**: la web de Nupcialis necesita seis colores con papel
  (`primary`, `secondary`, `background`, `surface`, `text`, `accent`). Mientras no se
  confirme con Carmen (`V-05`), se reparten por posición y lo que falta se deriva:
  el primero es el principal, el más claro hace de fondo, el más oscuro de texto. El
  panel avisa (sin bloquear) si texto y fondo no alcanzan el contraste AA.

### 6.4 Fuentes

- Precargadas: las de las plantillas de Nupcialis.
- Subidas: **se acepta cualquier formato** (TTF, OTF, WOFF, WOFF2) y se convierte a
  WOFF2 en el servidor. Las licencias las asume Carmen. **Cada fichero es una
  fuente**, sin grosores ni cursivas que elegir: Carmen sube la que quiere usar y
  el trabajo tipográfico lo hace fuera de Veta. Se listan como las de las
  plantillas (el nombre escrito en su fuente), con «Renombrar» y «Borrar».
- **Todo selector de fuente enseña cada nombre escrito en su fuente.** El `<select>`
  nativo no lo permite en móvil ni en Safari, así que es un componente propio
  (`np-selector-fuente`) que carga cada fuente al dibujar la lista.

```
fuentes/{fuenteId}                       // solo las subidas; familia CSS: 'veta-<id>'
  nombre: string
  ficheros: { <archivoId>: { peso, estilo: 'normal' | 'italic', url | null, fallido } }
                                         // desde 2026-12-01, uno por fuente: 400 normal
                                         // url: WOFF2 en fuentes/web/<id>/<archivo>.woff2
weddings/{id}.veta
  paleta: { id, nombre, colores } | null // la copia; los seis papeles van en theme.palette
  fuentes: { titulos, texto }            // id de fuente o null (la de la plantilla)
  fuentesUsadas: string[]                // para avisar al borrar una fuente
```

Las precargadas no están en Firestore: salen del catálogo de plantillas de Nupcialis.
El original se sube a `fuentes/originales/<id>__<archivo>.<ext>` y el servidor lo
convierte. Cada fichero es un peso y un estilo, que se adivinan por el nombre y Carmen
corrige si hace falta.

Las plantillas de Nupcialis declaran sus fuentes como `var(--np-fuente-titulos, <la
suya>)` y `var(--np-fuente-texto, <la suya>)`; la web de Veta pone esas dos variables
cuando la boda tiene otras elegidas. Nupcialis no las pone nunca.

### 6.5 Galería

Carpetas **de un solo nivel** («esto no es Drive»): crear, renombrar, borrar
(vacía) y mover imágenes entre ellas. Las imágenes se reutilizan entre bodas
(acuarelas de iglesias, haciendas…).

**Las imágenes son de muy alta calidad y pesan mucho.** Decisión (`V-06`):

| Qué                   | Valor                                                                          |
| --------------------- | ------------------------------------------------------------------------------ |
| Lo que entrega Carmen | **3000 px en el lado largo**, PNG (con transparencia si la lleva) o JPG        |
| Máximo por fichero    | 25 MB                                                                          |
| Original              | Se guarda tal cual en Storage. Nunca lo descarga un invitado                   |
| Variantes             | WebP a **480, 960, 1600 y 2400 px** en el lado largo, generadas en el servidor |
| En la web             | `srcset` con las variantes: un móvil descarga la de 960                        |

**Qué forma tiene que tener cada una para verse entera** (2026-12-03). El
redimensionado no recorta (`fit: 'inside'`); lo que recorta es el hueco donde se
pinta. El panel lo dice bajo cada hueco (`dominio/medidas-imagenes.ts`):

| Hueco                                  | Cómo se pinta                           | Medida                                          |
| -------------------------------------- | --------------------------------------- | ----------------------------------------------- |
| Portada, plantilla Acuarela            | Arco vertical 3:4                       | 2250 × 3000 px: entera                          |
| Portada, plantilla Cottage             | Marco vertical 4:5                      | 2400 × 3000 px: entera                          |
| Portada, plantilla Sevillana           | Dentro del arco, que crece con el texto | 2000 × 3000 px, lo importante al centro         |
| Portada, las otras cinco               | Pantalla completa, detrás del texto     | 1500 × 3000 px (móvil), lo importante al centro |
| Programa, «Cómo llegar» con una imagen | A lo ancho, a su tamaño                 | Cualquier forma: entera                         |
| Composiciones de «Cómo llegar»         | Cada una a su tamaño                    | Entera; todas con la misma forma                |
| Fondo de una composición               | Rellena el recuadro                     | 3000 × 2250 px; se recortan los bordes          |

Desde el 2026-12-03 **todas las imágenes se ven siempre enteras**: en Veta la portada
de las ocho plantillas y el fondo de las composiciones se pintan con `contain`
(entera, centrada, y lo que sobra con el color de fondo de la boda), en lugar del
`cover` de Nupcialis (`projects/veta/src/styles.scss`). Las medidas de arriba son
las que llenan mejor el hueco, no las que evitan el recorte.

```
galeria/{imagenId}                          // original en galeria/originales/<id>.<png|jpg>
  carpetaId: string
  nombre: string
  tipo: 'image/png' | 'image/jpeg'
  bytes: number
  ancho, alto: number | null                // del original; los pone el servidor
  variantes: { 480, 960, 1600, 2400 }       // URLs WebP; aparecen cuando el servidor termina
  fallida: boolean                          // el servidor no ha podido sacar variantes
carpetas/{carpetaId}                        // la de una boda: boda-<weddingId>
  nombre: string
  orden: number

weddings/{id}.veta
  portadaId, programa { modo, imagenId }, comoLlegar { modo, plantilla, imagenes, texto, autobus }
  imagenesUsadas: string[]                  // las que se ven en su web; para avisar al borrar
  textos: { portada, iglesia, hacienda }    // cada uno { html (Jodit), fuenteId | null }
weddings/{id}/public/veta                   // la proyección: srcset y texto saneado
```

Los usos se apuntan **en la boda** (`imagenesUsadas`) y no en la imagen: así los
escribe quien edita la boda, sin tocar la ficha de la galería, y se buscan con una
consulta `array-contains`. Solo cuentan las imágenes que **se ven**: una imagen que se
quedó en un hueco de una composición que ya no se usa no avisa al borrarla.

**Borrar una imagen usada**: se avisa con los datos de cada boda que la usa —
nombres, fecha y estado—, separando **archivadas** y **en uso**, y se pregunta
igualmente.

---

### 6.x El panel del superadmin (2026-12-10)

Solo para el claim `superadmin` (Gabriel); Carmen no ve la entrada del menú ni
puede leer nada de esto. Cuatro pestañas:

- **Actividad**: `actividad/{id}` = `{ cuando, uid, email, tipo, detalle, boda, objeto }`.
  La escriben disparadores con contexto de usuario (`functions-veta/src/actividad.ts`)
  en `weddings/{id}`, en sus módulos (faqs, formulario, mapa, cronología, regalos,
  alojamientos, cortejo) y en el catálogo (galería, carpetas, lugares, paletas,
  fuentes, plantillas, ajustes). Lo que escribe el servidor no se apunta, y las
  respuestas de los invitados nunca. Qué operación es lo decide
  `dominio/actividad.ts`; el panel agrupa las seguidas (misma persona, operación y
  boda, a menos de media hora). Filtros por texto, boda, tipo, persona y fechas;
  Excel de lo filtrado.
- **Accesos**: `accesos/{id}` = `{ cuando, uid, email, rol, dispositivo }`, uno por
  sesión del navegador (`vetaRegistrarAcceso`; dos en menos de 10 minutos son uno).
  Último acceso de cada usuario según Firebase Auth, accesos por semana y los
  últimos. Carmen no sabe que se registran (decisión de Gabriel).
- **Bodas**: recuento por estado, próximas a 30 y 60 días, por mes, las que
  necesitan atención (celebradas sin archivar; en borrador a ≤21 días; formulario
  sin activar a ≤60 días; sin info completa a ≤30 días) y **cuántas respuestas
  tiene cada una**, solo el número (`vetaEstadisticas`; el contenido sigue cifrado).
- **Técnica**: imágenes, carpetas, lo que ocupan los originales, las que no se
  pudieron preparar y las más pesadas.

`actividad/` y `accesos/`: lectura solo superadmin, escritura nadie (solo el
servidor). Con test en `tests/veta-rules`.

## 7. Confirmaciones: abiertas y cifradas

### 7.1 El formulario

- **Abierto**: sin lista de invitados, sin acceso, sin dígitos. Cualquiera con el
  enlace puede contestar.
- **No se evitan duplicados ni respuestas de broma** (decidido). Sí hay límite por IP
  y App Check, para que nadie lo inunde con un script.
- El formulario de Nupcialis exige sesión de invitado verificada; en Veta se usa su
  pintura y su validación (tipos, obligatorias, visibilidad condicional), con una
  puerta distinta que no pide sesión.

### 7.2 Nadie más que los novios lee las respuestas

Pedido por Gabriel: **ni Carmen ni él deben poder leer las respuestas.** Se resuelve
con cifrado en el navegador, de forma que el servidor solo guarda texto cifrado:

1. **Cada boda tiene un par de claves** (ECDH P-256). La pública se guarda en la
   boda; la privada solo existe **envuelta** (AES-GCM) con un secreto que viaja en
   el enlace de los novios.
2. **El invitado cifra en su navegador** antes de enviar: clave efímera ECDH contra
   la pública de la boda, HKDF-SHA-256 y AES-GCM. El servidor recibe un sobre que no
   puede abrir.
3. **El enlace de los novios** es `https://<slug>.<dominio>/respuestas#<id>.<secreto>`:
   todo va **después del `#`**, que el navegador no manda nunca al servidor (ni a
   Vercel, ni a los logs). La página manda solo el `id` para pedir los sobres; el
   secreto desenvuelve la clave privada en el navegador, que descifra y enseña las
   respuestas y el Excel.
4. **Token superlargo**: `id` de 32 bytes y secreto de 32 bytes, en base64url
   (87 caracteres en total). El servidor guarda solo el hash SHA-256 del `id`.
5. **Regenerar** desde la propia página de los novios: con el secreto viejo
   desenvuelve la clave y la vuelve a envolver con uno nuevo y un `id` nuevo. El
   enlace viejo deja de valer y **no se pierde ninguna respuesta**.

**Quién genera el enlace: lo activan los novios con un QR** (`V-07`, decidido por
Gabriel el 2026-11-29). Carmen nunca tiene el secreto:

1. En el detalle de la boda, Carmen pulsa **«Generar QR de activación»**. Una función
   (`crearActivacion`) crea un **código de un solo uso** (32 bytes; se guarda solo su
   hash; caduca a los 30 días) y devuelve
   `https://<slug>.<dominio>/activar#<código>`. El panel lo pinta como **QR**, para
   enseñarlo en pantalla, descargarlo o imprimirlo con la papelería. El QR **no lleva
   el secreto de las respuestas**: solo da derecho a crearlo una vez.
2. Los novios lo **escanean con la cámara del móvil**. La página `/activar` explica qué
   va a pasar y tiene un botón **«Activar»**: su navegador crea las claves de la boda
   (`crearLlavesDeBoda`) y las manda a la función `activarRespuestas`, que comprueba
   el código (existe, no usado, no caducado), guarda la pública, la privada envuelta y
   el hash del `id`, **quema el código** y marca la fecha de activación.
3. La página les enseña **su enlace privado**, con tres formas de quedárselo:
   copiarlo, compartirlo (menú de compartir del móvil) y **un segundo QR** para que el
   otro miembro de la pareja lo escanee en ese momento. Hay **un solo QR de
   activación** y **un solo enlace privado para los dos**: el segundo QR es el mismo
   enlace, no otro. Y un aviso claro: _guardadlo:
   si lo perdéis, nadie puede recuperar las respuestas_.
4. **El móvil lo recuerda** (`V-15`): al activar o al abrir el enlace, ese navegador
   lo guarda en su almacenamiento (solo en ese subdominio, no sale del móvil). Así,
   meses después, en la web de la boda sale abajo **«Ver las confirmaciones»**, solo en
   los móviles de los novios; y si vuelven a escanear el QR de Carmen, en vez de «este
   código ya no vale» se les lleva a sus respuestas. Si el enlace recordado deja de
   valer (lo cambió el otro), se olvida solo y tienen que abrir el nuevo una vez.

**Hasta que no se activa, el formulario no admite respuestas y la web no se puede
publicar** (obligatorio, decidido por Gabriel). En concreto:

- El botón **Publicar** del detalle está desactivado mientras la sección
  Confirmación esté visible y sin activar, con el motivo dicho al lado y el botón
  para generar el QR. Si la boda no usa confirmaciones (sección oculta), se publica
  sin activar (`V-14`, cerrada).
- El **listado** enseña el chip «Confirmaciones sin activar».
- Los **avisos** añaden uno: «Confirmaciones sin activar», con el mismo umbral que
  «Web sin publicar».
- Si alguien intenta contestar en una boda sin activar (no debería poder llegar: no
  está publicada), la función lo rechaza.

**Lo que el QR no evita**, también con honestidad: quien lo escanee primero activa. Si
lo escaneara otra persona antes que los novios, se quedaría con el enlace. Por eso la
página de los novios dice **cuándo se activó**, y el panel también: si los novios no
reconocen la fecha, Carmen reinicia y genera otro QR antes de publicar (aún no habrá
respuestas que perder).

**Lo que esto no promete**, para decirlo con honestidad: quien controla el código
que se sirve (nosotros) podría cambiarlo para quedarse con el secreto. Lo que se
garantiza es que **los datos guardados no se pueden leer** sin el enlace, ni por
Carmen desde su panel, ni por nosotros desde la consola de Firebase. La confianza
en el código se cubre con el contrato de encargado del tratamiento (§9).

**Carmen no ve nada de las respuestas**, ni siquiera cuántas hay (`V-08`, decidido:
no hace falta). Solo si la boda está activada y cuándo.

**Las respuestas no se borran nunca** (`V-12`, no negociable). Carmen puede
**reiniciar** la activación (nuevo QR) si los novios pierden el enlace: las llaves de
antes se archivan y sus respuestas se siguen abriendo con el enlace de antes, que
también se puede cambiar. Si los novios pierden **todas** las copias, las respuestas
siguen guardadas pero nadie puede abrirlas; si eso tampoco puede pasar, ver `V-19`.

```
weddings/{id}/privado/respuestas        // solo Admin SDK
  clavePublica: JWK
  clavePrivadaEnvuelta: { iv, ct, sal }
  idHash: string                         // SHA-256 del id del enlace
  activadoEn: Timestamp | null
weddings/{id}/privado/activacion        // solo Admin SDK
  codigoHash: string                     // SHA-256 del código del QR
  caducaEn: Timestamp
  usadoEn: Timestamp | null
weddings/{id}/sobres/{sobreId}           // cerrada al cliente: entra y sale por función
  epk: JWK, iv: string, ct: string, version: 1, creadoEn: Timestamp
```

---

## 8. Avisos

Tres umbrales configurables en la propia pantalla de avisos, **en días contados
desde la fecha de la boda**:

| Aviso                      | Salta cuando                                                     | Por defecto |
| -------------------------- | ---------------------------------------------------------------- | ----------- |
| Empezar acuarelas          | Faltan ≤ N días para la boda y la boda está en borrador (`V-10`) | 60          |
| Web lista                  | Faltan ≤ N días y la boda **no** está publicada                  | 30          |
| Confirmaciones sin activar | Mismo umbral que «Web lista», y los novios no han activado       | 30          |
| Archivar                   | Han pasado ≥ N días desde la boda y sigue publicada              | 30          |

Los valores por defecto están validados con Carmen, y ella los cambia cuando quiera
desde la pantalla (`V-09`, cerrada).

- **Badge rojo** en el menú con cuántas bodas tienen algún aviso. De momento solo el
  badge: ni correo ni notificación.
- El color no viaja solo: el badge lleva número y la pantalla dice qué aviso es y de
  qué boda, con icono y texto.
- La pantalla lista las bodas con aviso, ordenadas por urgencia, con el botón que lo
  resuelve (abrir la boda, publicar, archivar).
- Ajustes en `ajustes/avisos { acuarelasDias, webDias, archivarDias }`.

---

## 9. Requisitos no funcionales

**Privacidad** (2026-12-03): cada web de boda tiene `/privacidad`, enlazada desde su
pie, con la política para los invitados. Responde Veta; sus datos están en
`dominio/datos-legales.ts` y, mientras falte alguno, ni el enlace ni la página salen.

- **Sistema visual**: el de los paneles de Nupcialis (tokens, iconos Phosphor, color
  - icono + texto). La web pública usa la paleta de la boda.
- **Rendimiento**: el presupuesto de la web pública de Nupcialis (200 kB de JS
  comprimido) vale igual. El invitado abre la web desde WhatsApp con datos móviles,
  y las acuarelas pesan: nunca se sirve un original.
- **Protección de datos**: todo a nombre de Veta (responsable del tratamiento).
  Nosotros somos encargados: contrato de encargado entre Veta y Gabriel. Política de
  privacidad de cada web a nombre de Veta. Las respuestas, cifradas (§7).
- **i18n**: todas las cadenas en ficheros, con interpolaciones, aunque hoy solo haya
  castellano.
- **Seguridad**: las reglas de oro de Nupcialis que aplican (saneado del HTML en
  servidor, campos de sistema solo desde el servidor) más las de Veta
  (`projects/veta/CLAUDE.md`). Toda regla nueva con su test de aislamiento.
