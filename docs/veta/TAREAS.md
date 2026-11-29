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

## Ahora (V0)

- [ ] **Gabriel**: volver a desplegar las reglas (`npm run deploy:veta:rules`):
      ahora el editor de secciones lee `accommodations` y `weddingParty`.
- [ ] **Gabriel**: darse acceso (`PARA-GABRIEL.md` §1b, pasos 4 y 5) y probar en el
      navegador: alta de una boda, abrirla y recorrer sus secciones.
- [ ] **Gabriel**: crear el proyecto de Vercel de Veta (`PARA-GABRIEL.md` §2).
- [ ] **Gabriel**: contestar V-03, V-04 y V-06; decidir V-10 (módulo de subidas).
- [ ] `functions-veta/`: paquete de funciones de Veta que reutiliza `functions/src/dominio`
      (saneado de HTML, proyección pública, slugs). Decidir si es paquete aparte o un
      segundo `codebase` del mismo.
- [ ] Acceso: `sesionDesdeClaims` de Veta con `estudio` y `superadmin`, guarda del
      panel, pantalla de entrada con correo/contraseña y Google.
- [ ] Reglas de Firestore y Storage de Veta + batería de aislamiento (`tests/veta/`).
- [ ] Puertas de Firestore para bodas, lugares, paletas y avisos; quitar las muestras
      (`bodas/muestras.ts`, `paletas/muestras.ts`).

## Después (V1)

- [ ] `provisionWedding` de Veta.
- [ ] Diseño: las paletas de Carmen en la boda (V2.4) y las fuentes (V2.5).
- [ ] La web pública lee `public/site`, que escribe una función (proyección y
      saneado): sin ella la web de Veta no tiene qué enseñar. Paquete de funciones
      de Veta (V0.7), necesario ya en V3.
- [ ] Borrar una boda debe borrar también sus subcolecciones (función).
- [ ] Detalle con `BODA_ACTIVA` y los módulos del plan básico.
- [ ] «Datos de la boda» sin «Cómo entran los invitados» ni «Acompañantes», con la
      portada: ver cómo ocultarlas en el componente de Nupcialis sin romperlo (entrada
      opcional o configuración por token).

## V3 (confirmaciones)

- [ ] `crearActivacion` + QR en el panel (librería de QR solo en el panel, cargada
      al pulsar).
- [ ] Página `/activar` y función `activarRespuestas`.
- [ ] Aviso «Confirmaciones sin activar» y chip en el listado.

## Surgido

- [ ] La rama tenía un `.git/rebase-apply` vacío del 26 de noviembre (git decía «You are
      currently rebasing»). No lo he tocado: es de Gabriel.
- [ ] `npm test` ahora es `ng test nupcialis`: con dos proyectos, `ng test` a secas
      corre solo el primero, pero mejor explícito.
