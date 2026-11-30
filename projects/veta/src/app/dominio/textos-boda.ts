/**
 * Los textos propios de una boda, cada uno con su fuente y su tamaño
 * (REQUISITOS de Veta §4.4 y §5.1, `V-11`): el de la portada, el de «Cómo
 * llegar» y los de la hacienda y la iglesia.
 * Puro, compartido por el panel, `functions-veta` y la web.
 *
 * El HTML viene de Jodit y **se sanea en servidor** al proyectar (regla de oro 5),
 * con la misma lista blanca de Nupcialis. La fuente es un id (`dominio/fuentes`)
 * o `null`: la de texto de la boda.
 */

import { leerFuentePublica, type FuentePublica } from './fuentes';

export const TEXTOS = ['portada', 'comoLlegar', 'hacienda', 'iglesia'] as const;
export type CualTexto = (typeof TEXTOS)[number];

export const MAX_TEXTO_BODA = 3000;

/**
 * El tamaño, relativo al que le da la plantilla a ese sitio (`em`): así un
 * «grande» de la portada sigue siendo más grande que uno de «Cómo llegar».
 */
export const TAMANOS = ['pequeno', 'normal', 'grande', 'muyGrande'] as const;
export type TamanoTexto = (typeof TAMANOS)[number];

const ESCALA: Record<TamanoTexto, string> = {
  pequeno: '0.85em',
  normal: '1em',
  grande: '1.25em',
  muyGrande: '1.5em',
};

/** Para `font-size`. `null` en el normal: no se pone nada y manda la plantilla. */
export function escalaDeTamano(tamano: TamanoTexto): string | null {
  return tamano === 'normal' ? null : ESCALA[tamano];
}

function tamano(v: unknown): TamanoTexto {
  return TAMANOS.includes(v as TamanoTexto) ? (v as TamanoTexto) : 'normal';
}

export interface TextoConFuente {
  readonly html: string;
  readonly fuenteId: string | null;
  readonly tamano: TamanoTexto;
}

export type TextosBoda = Readonly<Record<CualTexto, TextoConFuente>>;

const VACIO: TextoConFuente = { html: '', fuenteId: null, tamano: 'normal' };

function objeto(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

/**
 * `weddings/{id}.veta.textos`. Lo que falte, vacío.
 *
 * `legadoComoLlegar` es el texto que «Cómo llegar» guardaba antes en
 * `veta.comoLlegar.texto`, sin fuente ni tamaño: si la boda aún no tiene el
 * nuevo, se parte de ese, y nada de lo que escribió Carmen se pierde.
 */
export function leerTextosBoda(valor: unknown, legadoComoLlegar: unknown = ''): TextosBoda {
  const v = objeto(valor);
  const uno = (crudo: unknown): TextoConFuente => {
    const o = objeto(crudo);
    const fuente = o['fuenteId'];
    return {
      html: typeof o['html'] === 'string' ? o['html'].slice(0, MAX_TEXTO_BODA * 4) : '',
      fuenteId: typeof fuente === 'string' && /^[\w-]{1,64}$/.test(fuente) ? fuente : null,
      tamano: tamano(o['tamano']),
    };
  };
  const comoLlegar =
    'comoLlegar' in v
      ? uno(v['comoLlegar'])
      : uno({ html: typeof legadoComoLlegar === 'string' ? legadoComoLlegar : '' });
  return {
    portada: uno(v['portada']),
    comoLlegar,
    hacienda: uno(v['hacienda']),
    iglesia: uno(v['iglesia']),
  };
}

export function textosVacios(): TextosBoda {
  return { portada: VACIO, comoLlegar: VACIO, hacienda: VACIO, iglesia: VACIO };
}

/** Las fuentes que usan los textos, para `veta.fuentesUsadas`. */
export function fuentesDeTextos(textos: TextosBoda): readonly string[] {
  return TEXTOS.flatMap((c) => (textos[c].fuenteId && textos[c].html ? [textos[c].fuenteId!] : []));
}

/** Lo que ve la web: HTML saneado, la fuente y el tamaño, o `null` si está vacío. */
export interface TextoPublico {
  readonly html: string;
  readonly fuente: FuentePublica | null;
  readonly tamano: TamanoTexto;
}

export type TextosPublicos = Readonly<Record<CualTexto, TextoPublico | null>>;

export function proyectarTextos(
  textos: TextosBoda,
  sanear: (html: string) => string,
  fuente: (id: string | null) => FuentePublica | null,
): TextosPublicos {
  const uno = (t: TextoConFuente): TextoPublico | null => {
    const html = sanear(t.html).trim();
    // Jodit deja «<p><br></p>» al vaciar: eso no es un texto.
    if (!html || !html.replace(/<[^>]*>/g, '').trim()) return null;
    return { html, fuente: fuente(t.fuenteId), tamano: t.tamano };
  };
  return {
    portada: uno(textos.portada),
    comoLlegar: uno(textos.comoLlegar),
    hacienda: uno(textos.hacienda),
    iglesia: uno(textos.iglesia),
  };
}

export function leerTextosPublicos(valor: unknown): TextosPublicos {
  const v = objeto(valor);
  const uno = (crudo: unknown): TextoPublico | null => {
    const o = objeto(crudo);
    return typeof o['html'] === 'string' && o['html']
      ? { html: o['html'], fuente: leerFuentePublica(o['fuente']), tamano: tamano(o['tamano']) }
      : null;
  };
  return {
    portada: uno(v['portada']),
    comoLlegar: uno(v['comoLlegar']),
    hacienda: uno(v['hacienda']),
    iglesia: uno(v['iglesia']),
  };
}
