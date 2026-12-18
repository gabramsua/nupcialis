# Veta — Tareas

Lo que hay que hacer ahora. Se actualiza en cada sesión. El orden y las fases están en
`PLAN-IMPLEMENTACION.md`.

## Hecho

### 2026-11-29

- [x] Encargo y respuestas guardados en `ENCARGO.md`; requisitos, plan, pendientes y
      guía (`projects/veta/CLAUDE.md`).
- [x] `BODA_ACTIVA` / `injectBodaActiva()`: los 18 stores del panel de Nupcialis ya
      pueden trabajar sobre una boda que no es la de la sesión. Nupcialis sin cambios.
- [x] Iconos `text-aa` y `folder-simple` en el sprite del panel.
- [x] Workspace con la app `veta`: `angular.json`, `fileReplacements` del environment,
      alias `@nupcialis/*`, prefijo `veta` en eslint, scripts `*:veta`.
- [x] `projects/veta/vercel.json` y el «Ignored Build Step» de Nupcialis que ignora Veta
      (V-13).
- [x] Shell del panel en `/webs` con el menú del encargo y una pantalla «en camino» por
      entrada.
- [x] Dominio con tests: avisos, bodas (filtros, agrupación, slug), paletas (lectura,
      tonalidad, papeles, contraste) y **cifrado de las confirmaciones**.
- [x] Pantalla de paletas funcionando en memoria.
- [x] Listado de bodas (buscar, filtros, agrupar, editar, borrar escribiendo la
      dirección) y popup de alta con subdominio propuesto y hacienda/iglesia nueva sin
      salir. En memoria, con bodas de muestra.
- [x] Pantalla de avisos con umbrales editables y badge en el menú. En memoria.
- [x] Revisado en el navegador, en escritorio y en móvil.

### 2026-11-29 (tarde)

- [x] Comprobada la configuración de veta-webs y commiteada.
- [x] Reglas de Firestore y Storage de Veta + batería `tests/veta-rules` en el CI
      (aquí no se pueden ejecutar: el emulador no se descarga; corren en GitHub).
- [x] Acceso: claims `estudio`/`superadmin`, pantalla de entrada, guarda, salir.
- [x] Bodas, lugares, paletas y umbrales contra Firestore. Fuera las muestras.
- [x] `tools/veta/dar-acceso.mjs`.
- [x] Decisiones de Gabriel: QR de activación (V-07), Carmen no ve respuestas
      (V-08), umbrales validados (V-09), fuentes (V-11).

### 2026-11-29 (noche)

- [x] Reglas desplegadas por Gabriel y comprobadas desde fuera (slug público,
      lo del estudio cerrado).
- [x] `VARIANTE_PANEL` en Nupcialis: los módulos del panel se reutilizan sin
      acceso de invitados ni acompañantes y con los enlaces de Veta.
- [x] La boda nace sembrada (módulos, secciones, preguntas con «Nombre y
      apellidos», FAQ, iglesia y hacienda en el mapa).
- [x] Detalle `/webs/bodas/:id` con Datos, La web, Diseño (plantilla), Formulario,
      Cómo llegar, Regalos, Autobuses, Programa y Preguntas frecuentes.
- [x] Publicar, volver a borrador, archivar y reactivar, con el bloqueo por
      confirmaciones sin activar.

### 2026-11-29 (noche, 2)

- [x] `functions-veta/`: proyección pública con el saneado de Nupcialis, limpieza
      de subcolecciones al borrar una boda, y las seis funciones de las
      confirmaciones (crear activación, activar, formulario, enviar, leer,
      regenerar). Ninguna puede leer una respuesta.
- [x] QR de activación en el detalle (sección «Formulario»), con reinicio
      avisado.

## Ahora (V0)

- [ ] **Gabriel**: volver a desplegar las reglas (`npm run deploy:veta:rules`):
      ahora el editor de secciones lee `accommodations` y `weddingParty`.
- [ ] **Gabriel (pendiente, ahora no puede)**: darse acceso (`PARA-GABRIEL.md` §1b,
      pasos 4 y 5) y probar en el navegador: alta de una boda, abrirla y recorrer
      sus secciones.
- [ ] **Gabriel**: desplegar las funciones (`PARA-GABRIEL.md` §1c).
- [ ] **Gabriel**: crear el proyecto de Vercel de Veta (`PARA-GABRIEL.md` §2).
- [ ] **Gabriel**: contestar V-03, V-04 y V-06; decidir V-10 (módulo de subidas).
- [x] Acceso: `sesionDesdeClaims` de Veta con `estudio` y `superadmin`, guarda del
      panel, pantalla de entrada con correo/contraseña y Google.
- [x] Reglas de Firestore y Storage de Veta + batería de aislamiento (`tests/veta/`).
- [x] Puertas de Firestore para bodas, lugares, paletas y avisos; quitar las muestras
      (`bodas/muestras.ts`, `paletas/muestras.ts`).

## Después (V1)

- [x] `provisionWedding` de Veta: no hace falta. El alta es una transacción del panel
      (reglas) y no hay que autorizar subdominios en Auth: solo entra Carmen, por el
      dominio raíz.
- [x] Diseño: las paletas de Carmen en la boda (V2.4) y las fuentes (V2.5).
- [x] La web pública lee `public/site`, que escribe una función (proyección y
      saneado): sin ella la web de Veta no tiene qué enseñar. Paquete de funciones
      de Veta (V0.7), necesario ya en V3.
- [x] Borrar una boda borra también sus subcolecciones (`vetaLimpiarBodaBorrada`).
- [x] Detalle con `BODA_ACTIVA` y los módulos del plan básico.
- [x] «Datos de la boda» sin «Cómo entran los invitados» ni «Acompañantes», con la
      portada: ver cómo ocultarlas en el componente de Nupcialis sin romperlo (entrada
      opcional o configuración por token).

## V3 (confirmaciones)

- [x] `vetaCrearActivacion` + QR en el panel.
- [x] Funciones `vetaActivarRespuestas`, `vetaFormularioAbierto`,
      `vetaEnviarRespuesta`, `vetaLeerRespuestas`, `vetaRegenerarEnlace`.
- [x] Web pública de Veta: el `PublicShell` de Nupcialis detrás de un `canMatch` por
      subdominio; en el dominio raíz sale la página de Veta, nunca la HOME de Nupcialis.
- [x] Página `/activar` (novios): crear claves, activar, enseñar el enlace y su QR.
- [x] Formulario abierto en la web (`/confirmar`): las preguntas con el componente de
      Nupcialis (`NpCamposFormulario`), validación en el navegador con el dominio de las
      funciones, sellar y enviar.
- [x] Página `/respuestas` (novios): abrir, ver por pregunta y una a una, Excel,
      cambiar el enlace.
- [x] Aviso «Confirmaciones sin activar» y chip en el listado.
- [x] El móvil de los novios recuerda su enlace (V-15): «Ver las confirmaciones» al pie
      de la web solo en sus móviles, y volver a escanear el QR les lleva a las respuestas.
- [x] Prueba de punta a punta con un servidor en memoria (`features/web/flujo.spec.ts`):
      activar, contestar, comprobar que lo guardado no se lee, leer, cambiar el enlace
      y que el viejo deje de valer.
- [x] Textos de Veta encima de los de Nupcialis (`/i18n/sobre/es.json`): «Esta boda ya
      se celebró» y el formulario sin «se puede cambiar».
- [x] Regalos sin sesión: `vetaRegalosAbiertos` (el cuerpo de `getOpenGifts`, sin copiar).
- [x] Sin contador de visitas en Veta (`CONTAR_VISITAS`): `recordWebVisit` no existe allí.
- [x] Bodas nuevas con `indexable: true` (V-04). Las de prueba ya creadas siguen con
      `false`: se arregla al editarlas cuando exista el interruptor, o a mano.
- [x] Programa como imagen o timeline (V3.2) y «Cómo llegar» con las plantillas de
      Carmen (V3.3), pintados en lugar de los de Nupcialis con `SUSTITUTOS_DE_SECCION`.
- [x] Arreglado: el slug de las bodas de Veta no llevaba `status: 'active'` y la web de
      Nupcialis lo tomaba por cuarentena («no encontrada»). Ahora nace activo, las
      reglas lo exigen y la proyección arregla las bodas viejas en cuanto se tocan.

## V2 (imágenes)

- [x] Galería (V2.1): carpetas de un nivel, subir con botón o arrastrando, progreso,
      renombrar, mover y borrar; variantes WebP en servidor (`vetaVariantesImagen`,
      con `sharp`), y el original y las variantes se borran al borrar la ficha.
- [x] Borrar imagen usada (V2.2): aviso con nombres, fecha y estado, archivadas aparte.
- [x] Acuarelas de la boda (V2.3) y portada de la galería (V2.6, la imagen; la fuente
      va con V2.5): hueco de imagen que elige de la galería o sube a la carpeta de la boda.
- [x] Proyección `public/veta` (programa e imágenes de «Cómo llegar» como `srcset`,
      texto saneado) y reproyección cuando una imagen termina de procesarse.
- [x] Paletas de Carmen en la boda (V2.4): en «Diseño», la boda guarda su copia (los
      seis papeles en `theme.palette` y el origen en `veta.paleta`), con aviso de
      contraste.
- [x] Fuentes (V2.5): pantalla con las subidas (cualquier formato → WOFF2 en servidor,
      `vetaConvertirFuente` con `wawoff2`) y las precargadas de las plantillas;
      `veta-selector-fuente` con cada nombre en su fuente; títulos y texto por boda,
      que la web aplica con `--np-fuente-titulos` / `--np-fuente-texto`.
- [x] Textos de la boda con Jodit y su fuente (portada, iglesia, hacienda).
- [ ] Probar una subida real contra `veta-webs` (Gabriel): ver que las variantes llegan.
- [ ] Probar en el navegador contra `veta-webs` con las funciones desplegadas (Gabriel).

## Surgido

- [x] Portada tipo invitación (cuatro disposiciones, mini acuarela) y fondo de la web
      con imagen de la galería (2026-12-18, peticiones de Carmen). Hace falta desplegar
      `functions-veta`.
- [ ] **Gabriel**: probar las dos en el panel con una boda de prueba, en el móvil.

- [x] El título de cada sección se puede ocultar con un ojo en «La web» (2026-12-17): el
      texto se queda y la web lo deja solo para lectores de pantalla. Hace falta
      desplegar `functions-veta` (la proyección sanea las secciones).
- [x] Las paletas dicen si se han guardado y por qué no (2026-12-16).

- [x] La rama tenía un `.git/rebase-apply` vacío del 26 de noviembre: quitado con
      `git rebase --quit` (2026-11-30, a petición de Gabriel).
- [ ] `npm test` ahora es `ng test nupcialis`: con dos proyectos, `ng test` a secas
      corre solo el primero, pero mejor explícito.

## V4 (plantillas y prueba)

- [x] Plantillas del estudio (V4.2 y V4.3): «Formulario» y «Preguntas frecuentes» con el
      editor de Nupcialis sobre `plantillasFormulario` y `plantillasFaq`; se siembran
      con las de fábrica la primera vez (`ajustes/plantillas`) y cada boda nueva las
      **copia** al nacer.
- [x] Guion de la prueba completa: `docs/veta/PRUEBA-COMPLETA.md`.
- [ ] **Gabriel**: la prueba completa (V4.6).
- [ ] Redirección de la web de Veta (V4.4) y dominio definitivo (V4.5): esperan a que
      haya dominio (`PARA-GABRIEL.md` §2 y §4).
- [x] Textos de la boda (portada, iglesia y hacienda) con Jodit y fuente a elegir;
      saneados en la proyección. La portada los enseña con `np-portada-extra`, un hueco
      nuevo de Nupcialis debajo de la cuenta atrás (vacío en Nupcialis).
- [x] El catálogo de lugares tiene texto propio (§4.4): se copia al crear la boda y
      se guarda desde la boda para las siguientes.

## Iteración: vista previa y pestañas

- [x] «Vista previa» en la cabecera de la boda: la plantilla con la paleta, las
      fuentes, la portada, el programa y cómo llegar de Veta, en móvil u ordenador.
      Usa `usarDatosPrevia` (sacado del editor de secciones de Nupcialis) y una
      `DatosWeb` común a la web pública y a la previa.
- [x] Pestañas reordenadas; la antigua «Acuarelas» pasa a «Portada» y la nueva
      «Acuarelas» es la galería de la boda (subir y arrastrar).
- [x] Avisos de bloqueo como acordeón cerrado.
- [x] Sin «Lugares» en Datos ni lista de regalos (`VariantePanel.lugares` y
      `listaDeRegalos`, que en Nupcialis siguen a `true`).
- [ ] **Gabriel**: mirar la vista previa en el navegador con una boda de verdad.

## Iteración: una sola página

- [x] La web, en una sola página: el formulario de confirmación dentro de su sección
      (`'rsvp'` en `SUSTITUTOS_DE_SECCION`, cargado `on viewport`) y sin enlaces al
      mapa aparte (`OPCIONES_WEB.unaPagina`). Fuera las rutas `/confirmar` y `/mapa`.
- [x] Preguntas frecuentes sin grupos (`OPCIONES_WEB.faqsAgrupadas` y
      `VariantePanel.categoriasFaq`); las de fábrica nacen sin categoría.
- [x] «Cómo funciona» del QR, plegado.
- [x] En el listado, «Ver la web» si está publicada y «Vista previa» si no.
- [ ] **Gabriel**: revisar en el navegador el formulario dentro de la web publicada.

## Iteración: autobuses, regalos y tamaños

- [x] Autobuses en fila (`OPCIONES_WEB.autobusesEnFila`): sentido y hora en una fila,
      salida y destino a los lados, la nota separada.
- [x] Regalos dentro de la vista previa: la cuenta de «Regalos», sin cartel que lleve
      a otra pantalla (en la web publicada ya iban dentro).
- [x] «Mandar la web» plegado y reescrito para Carmen → novios, con el enlace de la
      boda (`VariantePanel.compartirWeb`).
- [x] Tamaño de los textos (pequeño, normal, grande, muy grande) y texto de «Cómo
      llegar» con fuente y tamaño.
- [x] Aviso de confirmaciones: dice que se gestiona en «Formulario» y lleva allí.
      Todos los desplegables de Veta con su flecha.
- [ ] **Gabriel**: desplegar functions (la proyección lleva el texto nuevo de «Cómo
      llegar») y mirar los autobuses en un móvil.

## Iteración: repaso de las ocho plantillas

- [x] `/dev/web`: la web de Veta con todo relleno, sin Firebase, para las capturas.
- [x] «Cómo llegar» a ancho cero en Acuarela (y Sevillana): la V/«>» se decide con
      `ResizeObserver` sobre la sección, no con `@container`, y los envoltorios de
      Nupcialis se estiran en Veta (`styles.scss`).
- [x] Botones bajo las imágenes por encima de la imagen siguiente y más compactos.
- [x] Nombres largos: las plantillas miden los títulos en `cqi` (en la web vale lo
      mismo que `vw`; en la vista previa, el ancho del marco) y parten un nombre que
      no cabe en vez de salirse. Moderna, algo más pequeña en móvil.
- [x] Autobuses en fila: salida y destino en dos columnas, alineados a la izquierda
      aunque la plantilla centre.
- [x] Repasadas las 8 plantillas a 360, 390/430 y 1280 px y en el marco de la vista
      previa: sin desbordes ni errores de consola.

## Iteración: dos Bizum

- [x] Regalos con un segundo Bizum y el nombre de quién es cada uno
      (`VariantePanel.dosBizum`; `content.gifts.segundoBizum`, `bizumDe`,
      `segundoBizumDe`). La web enseña «Bizum de Juan» y «Bizum de María».
- [ ] **Gabriel**: desplegar functions para que `vetaRegalosAbiertos` sirva los
      campos nuevos (el saneado de la aportación los incluye).

## Iteración: formulario y cabecera

- [x] Sin fecha límite de contestación en el formulario (`fechaLimite: false`).
- [x] Elegir la portada ya no devuelve la página arriba: la boda se refresca sin
      pasar por «cargando» (`BodaStore.recargar`). Lo mismo al publicar.
- [x] «Publicar» y el resto de cambios de estado, a la derecha de «Vista previa».
- [x] Vista previa del formulario: plegada bajo las preguntas, y también dentro de la
      vista previa de la web. Se rellena y se comprueba, pero no se envía.

## Iteración: formulario más limpio

- [x] Fuera el aviso «tu respuesta viaja cifrada» (el cifrado sigue igual) y la ayuda
      «Si venís varios…» del nombre: cada uno contesta el suyo. Las bodas que ya la
      tienen guardada dejan de enseñarla.
- [x] Se puede enviar más de una respuesta: tras enviar, «Enviar otra respuesta».
- [x] Vista previa del formulario completa (también las preguntas condicionadas) y sin
      el aviso de «vista previa».

## Iteración: PDF de la vista previa

- [x] «Exportar a PDF» en la vista previa: copia el marco (estilos, paleta, fuentes) a
      un iframe y abre el diálogo de imprimir («Guardar como PDF»). Una sola hoja del
      ancho del marco y tan larga como la web; las portadas de «100dvh» se fijan al
      alto de una pantalla. Probado con las plantillas en móvil y ordenador
      (`/dev/web?…&pdf`).

## Iteración: «Cómo llegar» bajo la iglesia y la hacienda

- [x] Botón «Cómo llegar» (solo eso, con el icono) debajo del texto de la iglesia y
      del de la hacienda; bajo la imagen solo si el sitio no tiene texto.
- [x] El catálogo guarda la chincheta (`lugares/{id}.ubicacion`): las bodas nuevas
      nacen con ella.

## Iteración: catálogo desde el alta y desde el pin

- [x] En el alta, la iglesia antes que la hacienda.
- [x] Papelera junto a cada iglesia/hacienda elegida: confirma, dice qué bodas la
      tienen (y en qué estado) y la borra; esas bodas dejan de apuntarle.
- [x] Guardar la chincheta en el catálogo, en el popup de la ubicación, debajo del pin
      (`EXTRA_DEL_PIN` en Nupcialis). Fuera el bloque «Ubicaciones» de «Cómo llegar».

## Iteración: listado

- [x] Filtro de estado «En borrador y publicadas», por defecto. «Quitar filtros»
      vuelve a él. Orden por fecha de boda, ascendente (ya lo era; ahora con test).

## Iteración: fuentes sencillas

- [x] Cada fichero subido es una fuente (400 normal), sin grosores ni cursivas. Se
      listan como las de las plantillas, con «Renombrar» y «Borrar»; fuera el
      nombre enorme y la frase de muestra.

## Iteración: el visor de «La web» y las fichas de «Cómo llegar»

- [x] El visor de «La web» pinta lo de Veta (`PROVEEDORES_DE_LA_PREVIA`, común con la
      «Vista previa»; `AJUSTE_DE_LA_PREVIA` en Nupcialis para el slug y una página).
- [x] Ceremonia y celebración en fichas como las del mapa de Nupcialis, con el texto
      de Carmen (o el nombre y la dirección del mapa) y su «Cómo llegar».

## Iteración: activación por QR que sobrevive a recargar

- [x] El código del QR se guarda en `sessionStorage` de la pestaña al abrir
      `/activar#<código>`: si la activación falla y se recarga, ya no sale «Este código
      ya no vale». Se olvida al activar o cuando el servidor dice que no vale. Con test.
- [x] Fuera el `RouterLink` que sobraba en `portada-boda.ts`.
- [ ] Gabriel: «No hemos podido verificar el navegador» en local es App Check del
      subdominio de la boda (PARA-GABRIEL §1, paso 3).

## Iteración: el QR no activaba nunca

- [x] `vetaActivarRespuestas` exigía la boda publicada, pero con la confirmación
      visible no se puede publicar sin activar (V-14): el QR respondía siempre «Este
      código ya no vale». Ahora activa en borrador o publicada (no archivada). La
      regla de cada función está en `dominio/estado-para-los-novios.ts`, con test.
- [ ] Gabriel: `npm run deploy:veta:functions` y volver a escanear el mismo QR (no
      se gastó: el servidor lo rechazaba antes de mirarlo).

## Iteración: el explorador de respuestas de los novios

- [x] `/respuestas` rehecha: cifras que filtran (vienen, no vienen, autobús,
      alojamiento, alergias), buscador sobre todas las respuestas, filtros por
      cualquier pregunta con recuento, lista de personas (tarjetas en el móvil, tabla
      con todas las preguntas en el ordenador), resumen donde cada número se abre en
      sus nombres, copiar nombres y Excel de lo filtrado. Quien contesta dos veces
      cuenta una (la última), con aviso para ver también las anteriores.
- [x] `vetaLeerRespuestas` manda `mapsTo`; sin él, el papel de cada pregunta se
      deduce por su tipo y etiqueta.
- [x] `/dev/respuestas`: el explorador con cuarenta respuestas inventadas.
- [ ] Gabriel: `npm run deploy:veta:functions` (por `mapsTo`) y probarlo con la boda
      de prueba.

## Iteración: buscar acuarelas en la galería

- [x] Buscador en la Galería y en el selector «Elegir» de cada boda: texto libre
      (novios, carpeta, nombre de la imagen, lugares), hacienda e iglesia. El lugar
      sale de la boda de cada carpeta (`boda-<id>`); solo se ofrecen los lugares con
      imágenes, con cuántas. Los resultados van agrupados por carpeta con su fecha,
      hacienda e iglesia, y «Abrir la carpeta».
- [x] En «Elegir», atajos a las acuarelas de la hacienda y la iglesia de esa boda.
- [x] `/dev/galeria`: galería y selector con carpetas y acuarelas inventadas.

## Iteración: retoques de la galería y las respuestas

- [x] Fechas de las respuestas como `11:54 02/12/2026` (pantalla y Excel).
- [x] Buscador de la galería: sin número tras cada lugar, y la iglesia antes que la
      hacienda (también en los atajos de «Elegir»).
- [x] Los textos (`/i18n/`) y los iconos se revalidan en cada visita: con una hora de
      caché, tras un despliegue el navegador seguía con el fichero viejo y salían las
      claves en vez de los textos.
- [ ] V-20: qué acuarelas salen al filtrar por lugar (Carmen).
- [x] Mapas en producción: OpenStreetMap bloqueaba las teselas («Access blocked»)
      porque Veta mandaba `Referrer-Policy: no-referrer`. Ahora
      `strict-origin-when-cross-origin`, como Nupcialis.
- [x] Icono: el monograma de Veta (el `favicon.png` de la web de Carmen) en 32, 180
      y 192 px, en `/marca-webs/`. Vale para el panel y para las webs de los novios.

## Iteración: decisiones de Carmen y Gabriel (2026-12-03)

- [x] V-05 y V-10 cerradas sin cambios de código.
- [x] V-20, opción C: hecha y retirada el mismo día (Gabriel no la quiere). Se
      queda el buscador de la galería tal cual.
- [x] Popup al cambiar la dirección de una boda ya creada.
- [x] Popup al publicar sin «Tenemos toda la información»: esperar, publicar sin
      marcar, o marcar y publicar.

## Iteración: tras la reunión con Carmen (2026-12-03)

- [x] V-20 opción C retirada.
- [x] Las webs no salen nunca en Google (V-04 cambiada).
- [x] «Vista previa» en otra pestaña (listado y detalle); «Ver la web publicada» en el
      detalle de una boda publicada.
- [x] Autobuses: reloj y hora a la derecha.
- [x] Respuestas: sin filtros combinados. Un botón por grupo, uno cada vez (todas,
      vienen, no vienen, autobús, alojamiento, alergias y cada menú) y el buscador.
      Tocar un nombre abre todas sus respuestas en un popup.
- [x] Medida de cada imagen bajo su hueco (portada según la plantilla, programa,
      «Cómo llegar», fondo). REQUISITOS §6.5.
- [x] Privacidad: `/privacidad` en cada web y enlace en el pie.
- [ ] **Gabriel**: rellenar `dominio/datos-legales.ts` con los datos de Veta; hasta
      entonces no sale.
- [x] Todas las imágenes enteras: portada de las ocho plantillas y fondo de las
      composiciones con `contain` (solo Veta).
- [x] Respuestas: fuera los botones de cada menú (eso está en «Resumen»); las tarjetas
      del móvil enseñan todo lo que contestó cada uno y cuándo.

## Iteración: panel del superadmin (2026-12-10)

- [x] Registro de actividad en el servidor (`vetaActividad*`), accesos
      (`vetaRegistrarAcceso`) y estadísticas (`vetaEstadisticas`).
- [x] Reglas de `actividad/` y `accesos/` con su test; índice de accesos.
- [x] Pantalla «Superadmin» (solo superadmin): Actividad, Accesos, Bodas, Técnica.
- [x] `/dev/superadmin` con datos inventados.
- [ ] Gabriel: desplegar reglas y funciones (PARA-GABRIEL §1f).
- [ ] Más adelante: gestionar accesos desde el panel, visitas a las webs, comparar
      versiones de un texto, borrar actividad de más de 12 meses.
