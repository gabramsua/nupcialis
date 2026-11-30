/**
 * Las fuentes de Veta (REQUISITOS de Veta §6.4, `V-11`). Puro, y compartido
 * por el panel, `functions-veta` y la web.
 *
 * Dos orígenes:
 *
 * - **Precargadas**: las de las plantillas de Nupcialis, de Google Fonts. Salen
 *   del catálogo de plantillas, así que una plantilla nueva trae sus fuentes.
 * - **Subidas** por Carmen, en cualquier formato; el servidor las pasa a WOFF2
 *   y la web las sirve desde Storage con `@font-face`.
 *
 * Cada boda elige una para los títulos y otra para el texto; `null` es «la de
 * la plantilla».
 */

// Ruta relativa y no `@nupcialis/…`: este fichero lo compila también `functions-veta`.
import { PLANTILLAS } from '../../../../../src/app/features/public-site/plantillas/catalogo';

export const MAX_BYTES_FUENTE = 10 * 1024 * 1024;
export const EXTENSIONES_FUENTE = ['ttf', 'otf', 'woff', 'woff2'] as const;
export type ExtensionFuente = (typeof EXTENSIONES_FUENTE)[number];
export type EstiloFuente = 'normal' | 'italic';
export const PESOS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

export interface FicheroFuente {
  readonly archivoId: string;
  readonly peso: number;
  readonly estilo: EstiloFuente;
  /** WOFF2 público; `null` mientras el servidor convierte. */
  readonly url: string | null;
  readonly fallido: boolean;
}

export interface Fuente {
  readonly id: string;
  readonly nombre: string;
  readonly origen: 'precargada' | 'subida';
  /** Lo que va en `font-family`, con su reserva. */
  readonly pila: string;
  /** Solo las precargadas: la familia para la URL de Google Fonts. */
  readonly google: string | null;
  /** Solo las subidas. */
  readonly ficheros: readonly FicheroFuente[];
}

// ── Precargadas ──────────────────────────────────────────────────────────────

function idGoogle(nombre: string): string {
  return `g-${nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

/**
 * Las de las plantillas de Nupcialis, sin repetir. La especificación de Google
 * (`Cormorant+Garamond:ital,wght@0,400;…`) y la pila de reserva salen de la
 * plantilla que la usa: así se pide lo mismo que pide la plantilla.
 */
export const PRECARGADAS: readonly Fuente[] = (() => {
  const vistas = new Map<string, Fuente>();
  for (const p of PLANTILLAS) {
    for (const spec of p.fuentes) {
      const nombre = spec.split(':')[0]!.replace(/\+/g, ' ');
      if (vistas.has(nombre)) continue;
      const pila =
        [p.tipografia.titulos, p.tipografia.texto].find((s) => s.startsWith(`'${nombre}'`)) ??
        `'${nombre}', serif`;
      vistas.set(nombre, {
        id: idGoogle(nombre),
        nombre,
        origen: 'precargada',
        pila,
        google: spec,
        ficheros: [],
      });
    }
  }
  return [...vistas.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
})();

export function precargada(id: string): Fuente | null {
  return PRECARGADAS.find((f) => f.id === id) ?? null;
}

/** Google Fonts con solo las letras del nombre: para enseñarlo en su fuente sin bajarla entera. */
export function urlMuestraGoogle(fuente: Pick<Fuente, 'google' | 'nombre'>): string | null {
  if (!fuente.google) return null;
  const familia = fuente.google.split(':')[0];
  return `https://fonts.googleapis.com/css2?family=${familia}&text=${encodeURIComponent(fuente.nombre)}&display=swap`;
}

export function urlGoogle(specs: readonly string[]): string | null {
  if (specs.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${specs.map((s) => `family=${s}`).join('&')}&display=swap`;
}

// ── Subidas ──────────────────────────────────────────────────────────────────

/** La familia CSS de una subida: única, y sin chocar con ninguna de Google. */
export function familiaSubida(id: string): string {
  return `veta-${id}`;
}

export function pilaSubida(id: string): string {
  return `'${familiaSubida(id)}', georgia, serif`;
}

export function extensionDeFuente(nombreFichero: string): ExtensionFuente | null {
  const ext = /\.([a-z0-9]+)$/i.exec(nombreFichero)?.[1]?.toLowerCase();
  return (EXTENSIONES_FUENTE as readonly string[]).includes(ext ?? '')
    ? (ext as ExtensionFuente)
    : null;
}

export type FalloFuente = 'tipo' | 'grande' | 'vacio';

export function validarFuente(nombreFichero: string, bytes: number): FalloFuente | null {
  if (!extensionDeFuente(nombreFichero)) return 'tipo';
  if (bytes <= 0) return 'vacio';
  if (bytes > MAX_BYTES_FUENTE) return 'grande';
  return null;
}

/**
 * Peso y estilo a partir del nombre del fichero («Lora-SemiBoldItalic.ttf»).
 * Es solo una propuesta: Carmen lo corrige en la lista si no acierta.
 */
export function adivinarPesoYEstilo(nombreFichero: string): { peso: number; estilo: EstiloFuente } {
  const n = nombreFichero
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, '')
    .replace(/[\s_-]+/g, '');
  const estilo: EstiloFuente = /italic|oblique|cursiva/.test(n) ? 'italic' : 'normal';
  const pesos: [RegExp, number][] = [
    [/thin|hairline/, 100],
    [/extralight|ultralight/, 200],
    [/light/, 300],
    [/medium/, 500],
    [/semibold|demibold/, 600],
    [/extrabold|ultrabold/, 800],
    [/black|heavy/, 900],
    [/bold/, 700],
  ];
  return { peso: pesos.find(([r]) => r.test(n))?.[1] ?? 400, estilo };
}

/** El nombre de la fuente propuesto a partir del fichero («Lora-Bold.ttf» → «Lora»). */
export function nombreDeFuente(nombreFichero: string): string {
  const base = nombreFichero.replace(/\.[a-z0-9]+$/i, '');
  const sinPeso = base.replace(
    /[-_ ]?(thin|hairline|extra ?light|ultra ?light|light|regular|book|medium|semi ?bold|demi ?bold|extra ?bold|ultra ?bold|bold|black|heavy|italic|oblique)+$/i,
    '',
  );
  return (sinPeso || base).replace(/[-_]+/g, ' ').trim().slice(0, 60);
}

/** `fuentes/originales/<fuenteId>__<archivoId>.<ext>`: un solo nivel, como piden las reglas. */
export function rutaOriginalFuente(
  fuenteId: string,
  archivoId: string,
  ext: ExtensionFuente,
): string {
  return `fuentes/originales/${fuenteId}__${archivoId}.${ext}`;
}

export function rutaWebFuente(fuenteId: string, archivoId: string): string {
  return `fuentes/web/${fuenteId}/${archivoId}.woff2`;
}

export function idsDeRutaOriginalFuente(
  ruta: string,
): { fuenteId: string; archivoId: string } | null {
  const m =
    /^fuentes\/originales\/([A-Za-z0-9-]{1,64})__([A-Za-z0-9-]{1,64})\.(ttf|otf|woff2?)$/i.exec(
      ruta,
    );
  return m ? { fuenteId: m[1]!, archivoId: m[2]! } : null;
}

/** `@font-face` de una subida, con los ficheros ya convertidos. */
export function cssDeFuenteSubida(
  familia: string,
  ficheros: readonly Pick<FicheroFuente, 'peso' | 'estilo' | 'url'>[],
): string {
  return ficheros
    .filter((f) => f.url && /^https:\/\/[^'"()\s]+$/.test(f.url))
    .map(
      (f) =>
        `@font-face{font-family:'${familia}';src:url('${f.url}') format('woff2');font-weight:${f.peso};font-style:${f.estilo};font-display:swap}`,
    )
    .join('\n');
}

// ── Lo que elige cada boda ───────────────────────────────────────────────────

export interface FuentesDeBoda {
  readonly titulos: string | null;
  readonly texto: string | null;
}

/** Lo que ve la web de cada fuente elegida. */
export type FuentePublica =
  | { readonly tipo: 'google'; readonly pila: string; readonly spec: string }
  | {
      readonly tipo: 'subida';
      readonly familia: string;
      readonly pila: string;
      readonly ficheros: readonly {
        readonly url: string;
        readonly peso: number;
        readonly estilo: EstiloFuente;
      }[];
    };

export function fuentePublica(fuente: Fuente | null): FuentePublica | null {
  if (!fuente) return null;
  if (fuente.origen === 'precargada' && fuente.google) {
    return { tipo: 'google', pila: fuente.pila, spec: fuente.google };
  }
  const listos = fuente.ficheros.flatMap((f) =>
    f.url ? [{ url: f.url, peso: f.peso, estilo: f.estilo }] : [],
  );
  if (listos.length === 0) return null;
  return { tipo: 'subida', familia: familiaSubida(fuente.id), pila: fuente.pila, ficheros: listos };
}

/** Lee lo proyectado: solo nombres de familia sencillos y URLs https. */
export function leerFuentePublica(valor: unknown): FuentePublica | null {
  if (valor === null || typeof valor !== 'object') return null;
  const v = valor as Record<string, unknown>;
  const pila =
    typeof v['pila'] === 'string' && /^[\w\s',-]{1,200}$/.test(v['pila']) ? v['pila'] : null;
  if (!pila) return null;
  if (v['tipo'] === 'google') {
    const spec = v['spec'];
    return typeof spec === 'string' && /^[\w+:,;@.]{1,200}$/.test(spec)
      ? { tipo: 'google', pila, spec }
      : null;
  }
  if (v['tipo'] === 'subida') {
    const familia = v['familia'];
    if (typeof familia !== 'string' || !/^veta-[\w-]{1,64}$/.test(familia)) return null;
    const ficheros = (Array.isArray(v['ficheros']) ? v['ficheros'] : []).flatMap((f: unknown) => {
      const o = (f ?? {}) as Record<string, unknown>;
      const url = o['url'];
      const peso = o['peso'];
      if (typeof url !== 'string' || !/^https:\/\/[^'"()\s]+$/.test(url)) return [];
      return [
        {
          url,
          peso:
            typeof peso === 'number' && (PESOS as readonly number[]).includes(peso) ? peso : 400,
          estilo: o['estilo'] === 'italic' ? ('italic' as const) : ('normal' as const),
        },
      ];
    });
    return ficheros.length ? { tipo: 'subida', familia, pila, ficheros } : null;
  }
  return null;
}

/** `fuentes/{id}` tal y como está en Firestore. Lo que no tenga forma se ignora. */
export function leerFuenteGuardada(id: string, datos: Record<string, unknown>): Fuente {
  const crudos = (datos['ficheros'] ?? {}) as Record<string, unknown>;
  const ficheros: FicheroFuente[] = [];
  for (const [archivoId, valor] of Object.entries(
    crudos !== null && typeof crudos === 'object' ? crudos : {},
  )) {
    const f = (valor ?? {}) as Record<string, unknown>;
    const peso = f['peso'];
    const url = f['url'];
    ficheros.push({
      archivoId,
      peso: typeof peso === 'number' && (PESOS as readonly number[]).includes(peso) ? peso : 400,
      estilo: f['estilo'] === 'italic' ? 'italic' : 'normal',
      url: typeof url === 'string' && url.startsWith('https://') ? url : null,
      fallido: f['fallido'] === true,
    });
  }
  ficheros.sort((a, b) => a.peso - b.peso || a.estilo.localeCompare(b.estilo));
  return {
    id,
    nombre: typeof datos['nombre'] === 'string' && datos['nombre'] ? datos['nombre'] : id,
    origen: 'subida',
    pila: pilaSubida(id),
    google: null,
    ficheros,
  };
}

/** Lee `veta.fuentes` de la boda. */
export function leerFuentesDeBoda(valor: unknown): FuentesDeBoda {
  const v = (valor ?? {}) as Record<string, unknown>;
  const id = (x: unknown) => (typeof x === 'string' && /^[\w-]{1,64}$/.test(x) ? x : null);
  return { titulos: id(v['titulos']), texto: id(v['texto']) };
}
