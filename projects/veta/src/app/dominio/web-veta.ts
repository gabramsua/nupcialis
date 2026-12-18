/**
 * Lo propio de Veta en la web de una boda: la portada, el programa en imagen y
 * «Cómo llegar» con las imágenes de Carmen (REQUISITOS de Veta §5.3–5.5).
 *
 * Puro, y compartido por las tres partes:
 *
 * - el **panel** lo lee y lo escribe en `weddings/{id}.veta`;
 * - **`functions-veta`** lo proyecta a `weddings/{id}/public/veta`, con las
 *   imágenes ya convertidas en `srcset` y el texto saneado (regla de oro 5);
 * - la **web** lee esa proyección y la pinta.
 *
 * Las imágenes se guardan como **id de la galería** (§5.5), nunca como copia:
 * Carmen sube cada acuarela una vez y la reutiliza.
 */

import { leerFuentePublica, type FuentePublica } from './fuentes';
import { srcset, varianteParaAncho, type Variantes } from './galeria';
import { leerTextosPublicos, type TextosPublicos } from './textos-boda';

export type ModoPrograma = 'imagen' | 'timeline';
export type ModoComoLlegar = 'imagen' | 'plantilla';
export const PLANTILLAS_COMO_LLEGAR = [1, 2, 3, 4] as const;
export type PlantillaComoLlegar = (typeof PLANTILLAS_COMO_LLEGAR)[number];
export type Hueco = 'unica' | 'a' | 'b' | 'c' | 'fondo';

/** Máximo del texto de «Cómo llegar», como los textos ricos de Nupcialis. */
export const MAX_TEXTO_COMO_LLEGAR = 5000;
export const MAX_ETIQUETA_AUTOBUS = 60;

/** Qué huecos tiene cada composición (§5.4). */
export function huecosDe(modo: ModoComoLlegar, plantilla: PlantillaComoLlegar): readonly Hueco[] {
  if (modo === 'imagen') return ['unica'];
  switch (plantilla) {
    case 1:
      return ['a', 'b'];
    case 2:
      return ['a', 'b', 'fondo'];
    case 3:
      return ['a', 'b', 'c'];
    case 4:
      return ['a', 'b', 'c', 'fondo'];
  }
}

export interface Programa {
  readonly modo: ModoPrograma;
  readonly imagenId: string | null;
}

export interface ComoLlegar {
  readonly modo: ModoComoLlegar;
  readonly plantilla: PlantillaComoLlegar;
  readonly imagenes: Readonly<Partial<Record<Hueco, string>>>;
  /** HTML del editor. Se sanea en servidor al proyectar. */
  readonly texto: string;
  readonly autobus: { readonly mostrar: boolean; readonly etiqueta: string };
}

// ── Portada tipo invitación y fondo (Carmen, 2026-12-18) ─────────────────────

/**
 * `plantilla`: la portada de la plantilla, con la foto grande (`portadaId`).
 * `invitacion`: la de Veta, como una invitación de papel, en una de las
 * disposiciones cerradas: nada de colocar piezas a mano (no es un maquetador).
 */
export type ModoPortada = 'plantilla' | 'invitacion';
export const DISPOSICIONES = [1, 2, 3, 4] as const;
/**
 * 1. Acuarela arriba, nombres, fecha y texto (la invitación clásica).
 * 2. Nombres y fecha arriba, acuarela debajo, texto.
 * 3. La fecha primero, grande; nombres, acuarela y texto.
 * 4. Como la 1, dentro de una tarjeta con marco.
 */
export type Disposicion = (typeof DISPOSICIONES)[number];
export const TAMANOS_MINI = ['pequena', 'mediana', 'grande'] as const;
export type TamanoMini = (typeof TAMANOS_MINI)[number];

export interface PortadaVeta {
  readonly modo: ModoPortada;
  readonly disposicion: Disposicion;
  /** La mini acuarela, de la galería. Opcional: sin ella, solo letra. */
  readonly miniId: string | null;
  readonly tamano: TamanoMini;
  readonly cuentaAtras: boolean;
}

/** `cubrir`: una imagen quieta detrás de toda la web. `mosaico`: una textura que se repite. */
export type ModoFondo = 'cubrir' | 'mosaico';

export interface FondoVeta {
  /** `null`: el color de fondo de la paleta, como siempre. */
  readonly imagenId: string | null;
  readonly modo: ModoFondo;
}

export interface WebVeta {
  readonly portadaId: string | null;
  readonly portada: PortadaVeta;
  readonly fondo: FondoVeta;
  readonly programa: Programa;
  readonly comoLlegar: ComoLlegar;
}

export const ETIQUETA_AUTOBUS_POR_DEFECTO = 'Autobuses';

export function webVetaVacia(autobusPorDefecto = false): WebVeta {
  return {
    portadaId: null,
    portada: {
      modo: 'plantilla',
      disposicion: 1,
      miniId: null,
      tamano: 'mediana',
      cuentaAtras: true,
    },
    fondo: { imagenId: null, modo: 'cubrir' },
    // Lo normal es la imagen (§5.3): el timeline es la excepción.
    programa: { modo: 'imagen', imagenId: null },
    comoLlegar: {
      modo: 'imagen',
      plantilla: 1,
      imagenes: {},
      texto: '',
      autobus: { mostrar: autobusPorDefecto, etiqueta: ETIQUETA_AUTOBUS_POR_DEFECTO },
    },
  };
}

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const HUECOS: readonly Hueco[] = ['unica', 'a', 'b', 'c', 'fondo'];

function idONulo(v: unknown): string | null {
  return typeof v === 'string' && ID.test(v) ? v : null;
}

function objeto(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

/** Lo guardado en `weddings/{id}.veta`, con valores por defecto para lo que falte. */
export function leerWebVeta(veta: unknown): WebVeta {
  const v = objeto(veta);
  const base = webVetaVacia();
  const p = objeto(v['programa']);
  const c = objeto(v['comoLlegar']);
  const imagenes: Partial<Record<Hueco, string>> = {};
  const crudas = objeto(c['imagenes']);
  for (const h of HUECOS) {
    const id = idONulo(crudas[h]);
    if (id) imagenes[h] = id;
  }
  const autobus = objeto(c['autobus']);
  const plantilla = c['plantilla'];
  const po = objeto(v['portada']);
  const fo = objeto(v['fondo']);

  return {
    portadaId: idONulo(v['portadaId']),
    portada: {
      modo: po['modo'] === 'invitacion' ? 'invitacion' : 'plantilla',
      disposicion: DISPOSICIONES.includes(po['disposicion'] as Disposicion)
        ? (po['disposicion'] as Disposicion)
        : 1,
      miniId: idONulo(po['miniId']),
      tamano: TAMANOS_MINI.includes(po['tamano'] as TamanoMini)
        ? (po['tamano'] as TamanoMini)
        : 'mediana',
      cuentaAtras: po['cuentaAtras'] !== false,
    },
    fondo: {
      imagenId: idONulo(fo['imagenId']),
      modo: fo['modo'] === 'mosaico' ? 'mosaico' : 'cubrir',
    },
    programa: {
      modo: p['modo'] === 'timeline' ? 'timeline' : 'imagen',
      imagenId: idONulo(p['imagenId']),
    },
    comoLlegar: {
      modo: c['modo'] === 'plantilla' ? 'plantilla' : 'imagen',
      plantilla: PLANTILLAS_COMO_LLEGAR.includes(plantilla as PlantillaComoLlegar)
        ? (plantilla as PlantillaComoLlegar)
        : 1,
      imagenes,
      texto: typeof c['texto'] === 'string' ? c['texto'].slice(0, MAX_TEXTO_COMO_LLEGAR) : '',
      autobus: {
        mostrar: autobus['mostrar'] === true,
        etiqueta:
          typeof autobus['etiqueta'] === 'string' && autobus['etiqueta'].trim() !== ''
            ? autobus['etiqueta'].trim().slice(0, MAX_ETIQUETA_AUTOBUS)
            : base.comoLlegar.autobus.etiqueta,
      },
    },
  };
}

/**
 * Las imágenes que usa de verdad la web: la portada, la del programa si está en
 * modo imagen y las de los huecos de la composición elegida. Lo que se queda en
 * un hueco que ya no se ve no cuenta: así borrarla de la galería no avisa de
 * más.
 */
export function imagenesUsadas(web: WebVeta): readonly string[] {
  const ids = new Set<string>();
  if (web.portadaId) ids.add(web.portadaId);
  if (web.portada.modo === 'invitacion' && web.portada.miniId) ids.add(web.portada.miniId);
  if (web.fondo.imagenId) ids.add(web.fondo.imagenId);
  if (web.programa.modo === 'imagen' && web.programa.imagenId) ids.add(web.programa.imagenId);
  const { modo, plantilla, imagenes } = web.comoLlegar;
  for (const h of huecosDe(modo, plantilla)) {
    const id = imagenes[h];
    if (id) ids.add(id);
  }
  return [...ids].sort();
}

// ── Lo que ve la web ─────────────────────────────────────────────────────────

export interface ImagenPublica {
  readonly src: string;
  readonly srcset: string;
  readonly ancho: number | null;
  readonly alto: number | null;
}

/**
 * `pendiente`: Carmen eligió «imagen» pero aún no hay ninguna lista (sin
 * elegir, o procesándose). La web enseña un esqueleto del tamaño de una
 * acuarela, no el timeline (V-17).
 */
export type ProgramaPublico =
  | { readonly modo: 'imagen'; readonly imagen: ImagenPublica }
  | { readonly modo: 'pendiente' }
  | { readonly modo: 'timeline' };

export interface ComoLlegarPublico {
  readonly modo: ModoComoLlegar;
  readonly plantilla: PlantillaComoLlegar;
  readonly imagenes: Readonly<Partial<Record<Hueco, ImagenPublica>>>;
  readonly autobus: { readonly mostrar: boolean; readonly etiqueta: string };
}

/**
 * `weddings/{id}/public/veta`. Cada parte es `null` si no hay nada que enseñar,
 * y entonces la web pinta lo de Nupcialis (la cronología, el mapa).
 */
/** La portada tipo invitación, lista para pintar. `null` en la web: la de la plantilla. */
export interface InvitacionPublica {
  readonly disposicion: Disposicion;
  readonly tamano: TamanoMini;
  readonly cuentaAtras: boolean;
  readonly mini: ImagenPublica | null;
}

export interface FondoPublico {
  readonly modo: ModoFondo;
  readonly imagen: ImagenPublica;
}

export interface WebVetaPublica {
  readonly invitacion: InvitacionPublica | null;
  /** `null`: el color de la paleta. */
  readonly fondo: FondoPublico | null;
  readonly programa: ProgramaPublico | null;
  readonly comoLlegar: ComoLlegarPublico | null;
  /** Las elegidas en «Diseño»; `null` es la de la plantilla. Las pone la proyección. */
  readonly fuentes: {
    readonly titulos: FuentePublica | null;
    readonly texto: FuentePublica | null;
  };
  /** Portada, «Cómo llegar», hacienda e iglesia. Los pone la proyección. */
  readonly textos: TextosPublicos;
}

export interface ImagenParaProyectar {
  readonly variantes: Variantes;
  readonly ancho: number | null;
  readonly alto: number | null;
}

function imagenPublica(img: ImagenParaProyectar | undefined, ancho = 960): ImagenPublica | null {
  if (!img) return null;
  const src = varianteParaAncho(img.variantes, ancho);
  if (!src) return null;
  return { src, srcset: srcset(img.variantes), ancho: img.ancho, alto: img.alto };
}

/**
 * La proyección: ids a `srcset`, y solo lo que está completo. Un programa en
 * imagen sin imagen lista sale como `pendiente` (esqueleto); un «Cómo llegar» a
 * medias no sale, y la web enseña el mapa de Nupcialis.
 */
export function proyectarWebVeta(
  web: WebVeta,
  imagenes: ReadonlyMap<string, ImagenParaProyectar>,
): WebVetaPublica {
  let programa: ProgramaPublico;
  if (web.programa.modo === 'timeline') {
    programa = { modo: 'timeline' };
  } else {
    const imagen = web.programa.imagenId
      ? imagenPublica(imagenes.get(web.programa.imagenId))
      : null;
    programa = imagen ? { modo: 'imagen', imagen } : { modo: 'pendiente' };
  }

  const c = web.comoLlegar;
  const huecos = huecosDe(c.modo, c.plantilla);
  const publicas: Partial<Record<Hueco, ImagenPublica>> = {};
  for (const h of huecos) {
    const id = c.imagenes[h];
    const imagen = id ? imagenPublica(imagenes.get(id)) : null;
    if (imagen) publicas[h] = imagen;
  }
  // El fondo es opcional en la 2 y la 4; las demás imágenes, no.
  const completa = huecos.every((h) => h === 'fondo' || publicas[h]);

  const po = web.portada;
  const fondo = web.fondo.imagenId ? imagenPublica(imagenes.get(web.fondo.imagenId), 1600) : null;

  return {
    invitacion:
      po.modo === 'invitacion'
        ? {
            disposicion: po.disposicion,
            tamano: po.tamano,
            cuentaAtras: po.cuentaAtras,
            mini: po.miniId ? imagenPublica(imagenes.get(po.miniId)) : null,
          }
        : null,
    // Un fondo que aún se procesa no sale: mejor el color que un hueco.
    fondo: fondo ? { modo: web.fondo.modo, imagen: fondo } : null,
    programa,
    fuentes: { titulos: null, texto: null },
    textos: { portada: null, comoLlegar: null, hacienda: null, iglesia: null },
    comoLlegar: completa
      ? {
          modo: c.modo,
          plantilla: c.plantilla,
          imagenes: publicas,
          autobus: c.autobus,
        }
      : null,
  };
}

// ── Lectura en la web ────────────────────────────────────────────────────────

function leerImagenPublica(v: unknown): ImagenPublica | null {
  const o = objeto(v);
  if (typeof o['src'] !== 'string' || !o['src'].startsWith('https://')) return null;
  const set = typeof o['srcset'] === 'string' ? o['srcset'] : '';
  // Solo URLs https en el srcset: es un atributo, pero viene de fuera.
  const limpio = set
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^https:\/\/\S+ \d+w$/.test(s))
    .join(', ');
  const num = (x: unknown) => (typeof x === 'number' && x > 0 ? x : null);
  return { src: o['src'], srcset: limpio, ancho: num(o['ancho']), alto: num(o['alto']) };
}

export function leerWebVetaPublica(valor: unknown): WebVetaPublica {
  const v = objeto(valor);
  const p = objeto(v['programa']);
  let programa: ProgramaPublico | null = null;
  if (p['modo'] === 'timeline') programa = { modo: 'timeline' };
  else if (p['modo'] === 'pendiente') programa = { modo: 'pendiente' };
  else if (p['modo'] === 'imagen') {
    const imagen = leerImagenPublica(p['imagen']);
    if (imagen) programa = { modo: 'imagen', imagen };
  }

  const c = objeto(v['comoLlegar']);
  let comoLlegar: ComoLlegarPublico | null = null;
  if (c['modo'] === 'imagen' || c['modo'] === 'plantilla') {
    const leida = leerWebVeta({ comoLlegar: c }).comoLlegar;
    const imagenes: Partial<Record<Hueco, ImagenPublica>> = {};
    const crudas = objeto(c['imagenes']);
    for (const h of huecosDe(leida.modo, leida.plantilla)) {
      const img = leerImagenPublica(crudas[h]);
      if (img) imagenes[h] = img;
    }
    comoLlegar = {
      modo: leida.modo,
      plantilla: leida.plantilla,
      imagenes,
      autobus: leida.autobus,
    };
  }
  const f = objeto(v['fuentes']);
  const i = objeto(v['invitacion']);
  const invitacion: InvitacionPublica | null = DISPOSICIONES.includes(
    i['disposicion'] as Disposicion,
  )
    ? (() => {
        const leida = leerWebVeta({ portada: { ...i, modo: 'invitacion' } }).portada;
        return {
          disposicion: leida.disposicion,
          tamano: leida.tamano,
          cuentaAtras: leida.cuentaAtras,
          mini: leerImagenPublica(i['mini']),
        };
      })()
    : null;
  const fo = objeto(v['fondo']);
  const imagenFondo = leerImagenPublica(fo['imagen']);
  return {
    invitacion,
    fondo: imagenFondo
      ? { modo: fo['modo'] === 'mosaico' ? 'mosaico' : 'cubrir', imagen: imagenFondo }
      : null,
    programa,
    comoLlegar,
    fuentes: { titulos: leerFuentePublica(f['titulos']), texto: leerFuentePublica(f['texto']) },
    textos: leerTextosPublicos(v['textos']),
  };
}
