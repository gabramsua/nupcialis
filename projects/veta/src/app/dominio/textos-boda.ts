/**
 * Los textos propios de una boda, cada uno con su fuente (REQUISITOS de Veta
 * §4.4 y §5.1, `V-11`): el de la portada y los de la hacienda y la iglesia.
 * Puro, compartido por el panel, `functions-veta` y la web.
 *
 * El HTML viene de Jodit y **se sanea en servidor** al proyectar (regla de oro 5),
 * con la misma lista blanca de Nupcialis. La fuente es un id (`dominio/fuentes`)
 * o `null`: la de texto de la boda.
 */

import { leerFuentePublica, type FuentePublica } from './fuentes';

export const TEXTOS = ['portada', 'hacienda', 'iglesia'] as const;
export type CualTexto = (typeof TEXTOS)[number];

export const MAX_TEXTO_BODA = 3000;

export interface TextoConFuente {
  readonly html: string;
  readonly fuenteId: string | null;
}

export type TextosBoda = Readonly<Record<CualTexto, TextoConFuente>>;

const VACIO: TextoConFuente = { html: '', fuenteId: null };

function objeto(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

/** `weddings/{id}.veta.textos`. Lo que falte, vacío. */
export function leerTextosBoda(valor: unknown): TextosBoda {
  const v = objeto(valor);
  const uno = (crudo: unknown): TextoConFuente => {
    const o = objeto(crudo);
    const fuente = o['fuenteId'];
    return {
      html: typeof o['html'] === 'string' ? o['html'].slice(0, MAX_TEXTO_BODA * 4) : '',
      fuenteId: typeof fuente === 'string' && /^[\w-]{1,64}$/.test(fuente) ? fuente : null,
    };
  };
  return { portada: uno(v['portada']), hacienda: uno(v['hacienda']), iglesia: uno(v['iglesia']) };
}

export function textosVacios(): TextosBoda {
  return { portada: VACIO, hacienda: VACIO, iglesia: VACIO };
}

/** Las fuentes que usan los textos, para `veta.fuentesUsadas`. */
export function fuentesDeTextos(textos: TextosBoda): readonly string[] {
  return TEXTOS.flatMap((c) => (textos[c].fuenteId && textos[c].html ? [textos[c].fuenteId!] : []));
}

/** Lo que ve la web: HTML saneado y la fuente, o `null` si está vacío. */
export interface TextoPublico {
  readonly html: string;
  readonly fuente: FuentePublica | null;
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
    return { html, fuente: fuente(t.fuenteId) };
  };
  return {
    portada: uno(textos.portada),
    hacienda: uno(textos.hacienda),
    iglesia: uno(textos.iglesia),
  };
}

export function leerTextosPublicos(valor: unknown): TextosPublicos {
  const v = objeto(valor);
  const uno = (crudo: unknown): TextoPublico | null => {
    const o = objeto(crudo);
    return typeof o['html'] === 'string' && o['html']
      ? { html: o['html'], fuente: leerFuentePublica(o['fuente']) }
      : null;
  };
  return { portada: uno(v['portada']), hacienda: uno(v['hacienda']), iglesia: uno(v['iglesia']) };
}
