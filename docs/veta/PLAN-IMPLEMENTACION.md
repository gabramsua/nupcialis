# Veta — Plan de implementación

El _qué_ está en `REQUISITOS.md`. Aquí, el orden y cuándo se da cada fase por
terminada.

**Fecha que manda:** Carmen trabaja el **1 de enero** en la primera boda (abril). La
herramienta tiene que estar en producción **antes de Navidad**, con margen para que
Gabriel la pruebe de principio a fin.

## Dónde estamos

_Actualizado el 2026-11-29 (noche)._

| Fase                                         | Semana         | Estado                                           |
| -------------------------------------------- | -------------- | ------------------------------------------------ |
| **V0** Fundaciones                           | 29 nov – 6 dic | **En curso**                                     |
| **V1** Bodas                                 | 7 – 13 dic     | **Adelantada**: alta, listado, detalle y estados |
| **V2** Imágenes, paletas y fuentes           | 14 – 20 dic    | **Empezada**: galería e imágenes hechas          |
| **V3** Web pública y confirmaciones cifradas | 21 – 27 dic    | **Hecha en código**; falta probarla desplegada   |
| **V4** Avisos, plantillas y prueba completa  | 28 – 31 dic    | **Empezada**: avisos y plantillas; falta prueba  |

Hecho en V0 (2026-11-29):

- `BODA_ACTIVA`: los stores del panel de Nupcialis ya pueden trabajar sobre una boda
  que no sea la de la sesión. Nupcialis sin cambios (1625 tests en verde).
- Workspace con la segunda aplicación `veta`: compila sola, con su configuración de
  Firebase sustituida y sus cadenas en el ámbito `veta`.
- Shell del panel de Carmen con su menú y una pantalla por entrada.
- Dominio puro con tests: avisos, paletas (lectura de hexadecimales, tonalidad,
  reparto de papeles, contraste), bodas (filtros y agrupación) y el **cifrado de las
  confirmaciones**.
- Adelantado de V1 y V4, **en memoria** hasta que exista Firestore: listado de bodas
  con popup de alta, pantalla de paletas y pantalla de avisos con su badge. Se pueden
  probar con `npm run start:veta` → `localhost:4300/webs`; no guardan al recargar.

---

## Principios

1. **Reutilizar antes que escribir.** Si Nupcialis ya lo tiene, se usa su fichero.
   Si hay que cambiarlo, se cambia en Nupcialis de forma que siga igual para
   Nupcialis (como `BODA_ACTIVA`), con su test.
2. **Nupcialis no se rompe.** Cada commit que toca `src/` pasa los tests y el build de
   Nupcialis.
3. **Lo que bloquea a Carmen el 1 de enero va primero.** Los avisos y las plantillas
   de contenidos ayudan, pero se puede trabajar sin ellos.
4. **Cada fase acaba con algo que Gabriel puede abrir en el navegador**, no con una
   lista de ficheros.

---

## V0 · Fundaciones

| #     | Bloque                                                                                   | Quién   |
| ----- | ---------------------------------------------------------------------------------------- | ------- |
| V0.1  | `BODA_ACTIVA` en los stores del panel                                                    | Hecho   |
| V0.2  | Workspace: proyecto `veta` en `angular.json`, `fileReplacements`, ámbito i18n `veta`     | Hecho   |
| V0.3  | Shell del panel (`/webs`) con el menú de Carmen                                          | Hecho   |
| V0.4  | Dominio puro: avisos, paletas, bodas, cifrado                                            | Hecho   |
| V0.5  | **Proyecto de Firebase de Veta** creado, con Blaze, App Check y su configuración web     | Hecho   |
| V0.6  | **Proyecto de Vercel de Veta** con su «Ignored Build Step» y su `vercel.json`            | Gabriel |
| V0.7  | Paquete de funciones de Veta (`functions-veta/`) reutilizando el dominio de `functions/` | Hecho   |
| V0.8  | Acceso: claims `estudio` y `superadmin`, guarda del panel, pantalla de entrada           | Hecho   |
| V0.9  | Importar la cuenta de Carmen desde el Auth de la web de Veta                             | Gabriel |
| V0.10 | Reglas de Firestore y Storage de Veta con su batería de aislamiento                      | Hecho   |

**Terminada cuando** Carmen y Gabriel entran en `<preview>/webs` y ven el menú; nadie
más entra.

## V1 · Bodas

| #    | Bloque                                                                                                                                                         |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V1.1 | `provisionWedding` de Veta: slug, boda en borrador, plan básico, copia de plantillas                                                                           |
| V1.2 | Catálogo de haciendas e iglesias (`lugares`), desde el propio selector                                                                                         |
| V1.3 | Popup de alta y edición de los datos del alta                                                                                                                  |
| V1.4 | Listado con filtros, agrupación y borrar con confirmación                                                                                                      |
| V1.5 | Detalle de boda con `BODA_ACTIVA`: Datos (sin acceso ni acompañantes, con portada), La Web, Diseño, Formulario, Cómo llegar, Regalos, Autobuses, Timeline, FAQ |
| V1.6 | Estados: publicar, volver a borrador, archivar y reactivar (`setWeddingStatus` de Veta)                                                                        |

**Terminada cuando** Carmen da de alta una boda, la encuentra filtrando, entra y
rellena sus módulos.

## V2 · Imágenes, paletas y fuentes

| #    | Bloque                                                                                    |
| ---- | ----------------------------------------------------------------------------------------- |
| V2.1 | Galería: carpetas de un nivel, subida con progreso, variantes WebP en servidor            |
| V2.2 | Borrar imagen usada: aviso con las bodas que la usan (archivadas / en uso)                |
| V2.3 | «Acuarelas de la boda» en el detalle: subir o traer de la galería                         |
| V2.4 | Paletas: alta pegando hexadecimales, orden por tonalidad, copia en la boda desde «Diseño» |
| V2.5 | Fuentes: subida, conversión a WOFF2, `np-selector-fuente` con cada nombre en su fuente    |
| V2.6 | Portada con imagen de la galería y texto con fuente elegida                               |

**Terminada cuando** una boda tiene su portada con su acuarela, su paleta y su fuente,
vistas en la vista previa del panel.

## V3 · Web pública y confirmaciones cifradas

| #    | Bloque                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------- |
| V3.1 | Web pública de Veta: resolución por subdominio, proyección pública, plantilla y paleta         |
| V3.2 | Secciones: portada, programa (imagen o timeline), autobuses, FAQ, regalos                      |
| V3.3 | Cómo llegar: imagen con uno o dos botones, o plantillas 1–4 (V a «>» en móvil), texto, autobús |
| V3.4 | Activación por los novios con **QR** (`V-07`); sin activar no se publica                       |
| V3.5 | Formulario abierto cifrado: `getRsvpFormAbierto`, `submitSobre` con App Check y límite por IP  |
| V3.6 | Página privada de los novios: descifrar, ver por pregunta, exportar a Excel, regenerar enlace  |
| V3.7 | Archivada: «Esta boda ya se celebró»                                                           |

**Terminada cuando** un invitado confirma desde el móvil y los novios lo ven en su
enlace, y en la consola de Firebase solo hay texto cifrado.

## V4 · Avisos, plantillas y prueba completa

| #    | Bloque                                                                   |
| ---- | ------------------------------------------------------------------------ |
| V4.1 | Avisos: pantalla, umbrales editables y badge en el menú                  |
| V4.2 | Plantilla del formulario de confirmación (preguntas precargadas)         |
| V4.3 | Plantilla de preguntas frecuentes                                        |
| V4.4 | `ecveta.com`: proxy de Vercel a la web de Carmen y `/webs` para el panel |
| V4.5 | Dominio definitivo en Vercel y en Auth                                   |
| V4.6 | **Prueba completa** de Gabriel con una boda de principio a fin           |

Las plantillas (V4.2 y V4.3) se pueden adelantar a V1 si da tiempo: sin ellas, cada
boda nace con las preguntas de fábrica de Nupcialis y Carmen las ajusta a mano.
