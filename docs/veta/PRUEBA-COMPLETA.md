# Veta — Prueba completa (V4.6)

Una boda de principio a fin, en local contra `veta-webs`. Marca cada casilla; lo que
falle, apúntalo con la pantalla y lo que esperabas.

## 0. Antes de empezar

- [ ] `npm ci` en la raíz y `npm run functions-veta:install` (trae `sharp` y `wawoff2`).
- [ ] `npm run deploy:veta:rules` (Firestore **y** Storage).
- [ ] `npm run deploy:veta:functions`. Si una función de Storage dice que Eventarc «aún
      se está propagando», espera dos minutos y repite.
- [ ] Tu usuario con el claim `estudio` o `superadmin` (`PARA-GABRIEL.md` §1b,
      `tools/veta/dar-acceso.mjs`). Cierra sesión y vuelve a entrar para que el token
      lo traiga.
- [ ] `npm run start:veta` y abre `localhost:4300/webs`.

## 1. El estudio

- [ ] **Paletas**: alta pegando `#6b7a3a f7f3e8 2b2b2b c9a96e`; se ven las muestras al
      instante; orden por tonalidad.
- [ ] **Fuentes**: sube un TTF y un OTF (por ejemplo, Regular y BoldItalic de la misma
      familia). Salen como «Preparando…» y a los segundos «Lista»; el nombre se ve en
      su letra. Cambia el grosor de uno.
- [ ] **Galería**: crea «Iglesias», sube dos PNG de 3000 px arrastrándolos. Pasan de
      «Preparando…» a la miniatura. Renombra una, muévela a otra carpeta.
- [ ] **Formulario** y **Preguntas frecuentes**: la primera vez salen las de fábrica.
      Cambia una pregunta y una FAQ.
- [ ] **Avisos**: cambia un umbral y vuelve: se ha guardado.

## 2. La boda

- [ ] **Alta** desde Bodas: hacienda e iglesia con el autocompletado (crea una nueva),
      fecha dentro de 5 meses: el lanzamiento se pone solo 4 meses antes.
- [ ] Abre la boda. En **Formulario** están las preguntas que cambiaste en la
      plantilla (no las de fábrica).
- [ ] **Diseño**: plantilla, una paleta tuya (sale marcada) y las fuentes de títulos y
      texto con el selector (cada nombre en su fuente).
- [ ] **Acuarelas**: elige la portada de la galería; sube otra desde aquí (va a la
      carpeta de la boda). Escribe el texto de la portada con otra fuente.
- [ ] **Programa** en imagen; **Cómo llegar** con la composición 3 y su texto, los textos
      de la iglesia y la hacienda; marca el autobús.
- [ ] Intenta **publicar**: tiene que bloquear y avisar de que faltan las confirmaciones.

## 3. Los novios

- [ ] En **Formulario**, genera el QR de activación. Ábrelo en el móvil, o copia el
      enlace cambiando el dominio por `<slug>.localhost:4300`.
- [ ] «Activar»: sale el enlace privado y el QR para la pareja. **Guarda el enlace.**
- [ ] Vuelve a abrir el enlace de activación: sale «Ya están activadas».
- [ ] En el panel, la boda ya **se puede publicar**. Publícala.

## 4. La web y los invitados

- [ ] `<slug>.localhost:4300`: portada con la acuarela, su texto debajo de la cuenta
      atrás, colores de la paleta y tus fuentes; programa en imagen; «Cómo llegar» con la V (en el móvil, «>»); enlace
      al autobús.
- [ ] Confirma dos veces (una que viene, otra que no). Tras enviar: «¡Hecho!».
- [ ] Desde el móvil de los novios, abajo sale «Ver las confirmaciones»; desde otro
      navegador, no.

## 5. Las respuestas

- [ ] Abre el enlace privado: 2 respuestas, resumen por pregunta, una a una.
- [ ] Descarga el Excel y ábrelo.
- [ ] «Cambiar el enlace»: el viejo deja de valer, el nuevo funciona.
- [ ] En Firestore, `weddings/<id>/sobres`: lo que hay no se puede leer.

## 6. Borrar

- [ ] En la galería, borra la portada que usa la boda: avisa con la boda y su estado.
- [ ] Borra la fuente subida: avisa de que la usa una boda.
- [ ] Archiva la boda: la web dice «Esta boda ya se celebró».
