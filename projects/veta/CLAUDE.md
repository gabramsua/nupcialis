# Veta — Guía del proyecto

Herramienta de **Veta Estudio Creativo** (Carmen) para montar las webs de boda de sus
clientes con sus acuarelas, su papelería y sus paletas. Los novios **no** tienen
panel. Cada web vive en `<slug>.<dominio>` y el panel de Carmen en `<dominio>/webs`.

Es la **segunda aplicación del workspace de Nupcialis**: reutiliza su plan básico
desde los mismos ficheros. La guía de Nupcialis (`/CLAUDE.md`) sigue valiendo para
todo lo compartido; esta añade lo propio de Veta y manda donde se contradigan.

## Antes de tocar código

Lee siempre, en este orden:

| Documento                          | Para qué                                                         |
| ---------------------------------- | ---------------------------------------------------------------- |
| `docs/veta/ENCARGO.md`             | El encargo original y las 35 respuestas de Gabriel. No se edita. |
| `docs/veta/REQUISITOS.md`          | La verdad del producto: modelo de datos, pantallas, cifrado.     |
| `docs/veta/PLAN-IMPLEMENTACION.md` | Fases V0–V4 y en cuál estamos.                                   |
| `docs/veta/TAREAS.md`              | Qué hay que hacer ahora.                                         |
| `docs/veta/PENDIENTES.md`          | Decisiones abiertas (`V-xx`). **No las resuelvas: pregunta.**    |
| `docs/veta/PARA-GABRIEL.md`        | Lo que solo puede hacer Gabriel.                                 |

Si algo contradice `docs/veta/REQUISITOS.md`, para y dilo.

## Fecha que manda

Carmen trabaja el **1 de enero de 2027** en la primera boda (abril). La herramienta
tiene que estar en producción antes de Navidad. Lo que la bloquea ese día va primero.

## Dónde está cada cosa

```
src/app/                          Nupcialis. Veta importa de aquí con el alias @nupcialis/*
projects/veta/
  CLAUDE.md                       esta guía
  vercel.json                     despliegue de Veta (Root Directory = projects/veta)
  public/i18n/veta/es.json        cadenas de Veta, ámbito `veta`
  src/environments/               Firebase de Veta: sustituye a src/environments al compilar
  src/app/
    dominio/                      lógica pura con tests: avisos, bodas, paletas, cifrado
    core/                         puertas (interfaces + implementaciones) propias de Veta
    features/panel/               el panel de Carmen (/webs)
    features/web/                 la web pública de cada boda
docs/veta/                        requisitos, plan, tareas, pendientes
```

## Las reglas de oro de Veta

1. **Ningún permiso sale de la URL ni de un campo que mande el cliente.** El permiso
   sale del claim (`estudio` o `superadmin`) y lo deciden las reglas del proyecto de
   Firebase de Veta. La URL del detalle solo dice qué boda se quiere ver: se pasa a
   los stores con `BODA_ACTIVA` (`src/app/core/boda-activa`).
2. **Nadie más que los novios lee las respuestas de los invitados.** Se sellan en el
   navegador del invitado (`dominio/cifrado.ts`) y el servidor solo guarda sobres.
   Nunca añadas un camino que descifre en el servidor, que guarde el secreto del
   enlace o que mande el fragmento `#` a ningún sitio. La colección de sobres está
   cerrada al cliente: entra y sale por función.
3. **Los datos de Veta viven en el proyecto de Firebase de Veta.** Ni una lectura ni
   una escritura contra el de Nupcialis. La configuración se sustituye al compilar
   (`fileReplacements`); no importes un `environment` de Nupcialis por otra ruta.
4. **Todo HTML de Jodit se sanea en servidor** antes de publicarse (regla 5 de
   Nupcialis, el mismo `functions/src/dominio/html.ts`).
5. **Los campos de sistema los mueve el servidor**: `status`, `slug`, contadores.
6. **Nunca se sirve un original de la galería en la web pública.** Las acuarelas pesan
   decenas de megas; la web usa las variantes WebP con `srcset`.
7. **Nupcialis no se rompe.** Si tocas algo de `src/`, que Nupcialis siga igual (como
   `BODA_ACTIVA`, que cae a la sesión cuando nadie lo provee), con su test, y pasa
   `npm test` y `npm run build` además de los de Veta.

Toda regla de seguridad nueva llega con su test de aislamiento. Sin test, no se mergea.

## Reutilizar de Nupcialis

- **Antes de escribir un componente, busca si Nupcialis ya lo tiene.** Los módulos del
  plan básico (datos, web, diseño, formulario, mapa, regalos, autobuses, cronología,
  FAQ) se usan tal cual, con `BODA_ACTIVA` provisto en la ruta del detalle.
- Si hay que cambiar algo compartido, el cambio tiene que dejar a Nupcialis igual y
  llevar su test.
- Lo que Nupcialis añada después llega a Veta **desconectado**: no se enciende un
  módulo nuevo en Veta sin que Gabriel lo pida.
- **Marca blanca**: ninguna pantalla de Veta dice «Nupcialis». El interruptor para
  mencionarlo existe apagado (`V-01`).

## Convenciones

Las de Nupcialis (standalone, signals, `inject()`, control de flujo nativo, OnPush,
TypeScript estricto, i18n desde el primer commit, tokens del design system, color +
icono + texto), más:

- Prefijo de componentes **`veta-`** (lo vigila eslint). Las directivas pueden ser
  `veta` o `np`.
- Lo compartido se importa con **`@nupcialis/...`**, nunca con `../../../../src/app`.
- Cadenas de Veta en `projects/veta/public/i18n/veta/es.json`, con
  `provideTranslocoScope('veta')` en la ruta y claves `veta.*`. Con interpolaciones,
  aunque hoy solo haya castellano.
- Puertas como en Nupcialis: interfaz + `InjectionToken` en `core/<cosa>`, y la
  implementación de Firestore en un fichero `*.firestore.ts`. Mientras no exista el
  proyecto de Firebase de Veta, las pantallas usan implementaciones **en memoria**
  marcadas como tales.
- Lógica en `dominio/`, pura y con tests. Los componentes pintan.

## Comandos

```bash
npm run start:veta     # ng serve veta → localhost:4300 (panel en /webs)
npm run build:veta     # ng build veta → dist/veta
npm run test:veta      # tests de Veta (Vitest)
npx ng lint veta
npm test               # los de Nupcialis: pásalos también si tocas src/
```

Webs de boda en local: `<slug>.localhost:4300` (cuando exista la web pública, V3).

## Despliegue

- **Vercel**: proyecto propio con _Root Directory_ `projects/veta`; usa
  `projects/veta/vercel.json`. Rama de producción `main`. Su «Ignored Build Step»
  solo construye si cambia Veta o lo compartido; el de Nupcialis ya no construye
  cuando solo cambia Veta.
- **Firebase**: proyecto propio (por crear, `PARA-GABRIEL.md`). Reglas y funciones se
  despliegan con su alias, nunca con el `default` de Nupcialis.

## Git

Como en Nupcialis: Claude hace los commits, Gabriel los push. Ramas `veta/...`.
Mensajes en español, imperativo, con ámbito `veta`: `feat(veta): …`.

## Al terminar cada sesión

1. Marca en `docs/veta/TAREAS.md` lo hecho y añade lo que haya surgido.
2. Lo decidido sin estar en los requisitos va a `docs/veta/PENDIENTES.md` como `V-xx`.
3. Si cambia el modelo de datos o una regla, `docs/veta/REQUISITOS.md` en el mismo commit.
4. Actualiza «Dónde estamos» en `docs/veta/PLAN-IMPLEMENTACION.md` al cerrar un bloque.

## Qué no hacer

- No copiar ficheros de Nupcialis a `projects/veta` para cambiarlos: se divergen.
- No meter una lista de invitados, un acceso de invitados ni un panel para novios.
- No descifrar respuestas fuera del navegador de los novios.
- No servir originales de la galería en la web pública.
- No crear una rama larga para Veta: todo acaba en `main`.
- No resolver por tu cuenta nada de `docs/veta/PENDIENTES.md`.
