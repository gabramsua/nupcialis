/**
 * Las paletas de Carmen (REQUISITOS de Veta §6.3).
 *
 * Al contrario que en Nupcialis, el catálogo **no es cerrado**: es el oficio de
 * Carmen, y cada boda lleva la suya. Lo que sí se mantiene es el aviso de
 * contraste, pero sin bloquear: ella sabe lo que hace con el color, y el aviso
 * está para el día que se le escape un texto claro sobre fondo claro.
 *
 * Todo lo de aquí es puro: lo usan la pantalla de paletas, el selector de
 * «Diseño» y sus tests.
 */

import type { ColoresPaleta } from '@nupcialis/features/public-site/paletas/paletas';
import {
  componentes,
  contraste,
  luminancia,
} from '@nupcialis/features/public-site/paletas/contraste';

/** V-05: el número exacto está por confirmar con Carmen. */
export const COLORES_MIN = 3;
export const COLORES_MAX = 6;

/** WCAG AA para texto normal. */
export const CONTRASTE_TEXTO = 4.5;

export interface PaletaDelEstudio {
  readonly id: string;
  readonly nombre: string;
  /** `#rrggbb` en minúsculas. El primero es el principal. */
  readonly colores: readonly string[];
  readonly orden: number;
}

export interface LecturaDeColores {
  readonly colores: readonly string[];
  /** Los trozos que no eran un color, tal cual se escribieron, para señalarlos. */
  readonly invalidos: readonly string[];
}

/**
 * Lee los hexadecimales que Carmen pega de una vez.
 *
 * Acepta lo que sale de cualquier herramienta de diseño: separados por espacios,
 * comas, puntos y comas o saltos de línea; con o sin `#`; de tres o de seis
 * cifras. Un color repetido se queda una vez: dos muestras iguales en la misma
 * paleta son un despiste al copiar, no una intención.
 */
export function leerColores(texto: string): LecturaDeColores {
  const colores: string[] = [];
  const invalidos: string[] = [];

  for (const trozo of texto.split(/[\s,;]+/)) {
    if (trozo === '') continue;
    const color = normalizarHex(trozo);
    if (color === null) {
      invalidos.push(trozo);
    } else if (!colores.includes(color)) {
      colores.push(color);
    }
  }

  return { colores, invalidos };
}

/** `#ABC`, `abc`, `#AABBCC` → `#aabbcc`. `null` si no es un color. */
export function normalizarHex(trozo: string): string | null {
  const rgb = componentes(trozo);
  if (!rgb) return null;
  return `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

export type FalloPaleta =
  'sin-nombre' | 'pocos-colores' | 'demasiados-colores' | 'colores-invalidos';

export function validarPaleta(nombre: string, lectura: LecturaDeColores): readonly FalloPaleta[] {
  const fallos: FalloPaleta[] = [];
  if (nombre.trim() === '') fallos.push('sin-nombre');
  if (lectura.invalidos.length > 0) fallos.push('colores-invalidos');
  if (lectura.colores.length < COLORES_MIN) fallos.push('pocos-colores');
  if (lectura.colores.length > COLORES_MAX) fallos.push('demasiados-colores');
  return fallos;
}

export interface Hsl {
  /** 0..360 */
  readonly h: number;
  /** 0..1 */
  readonly s: number;
  /** 0..1 */
  readonly l: number;
}

export function hsl(hex: string): Hsl | null {
  const rgb = componentes(hex);
  if (!rgb) return null;

  const [r, g, b] = rgb.map((c) => c / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;

  if (d === 0) return { h: 0, s: 0, l };

  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;

  return { h: (h * 60 + 360) % 360, s, l };
}

/**
 * Por debajo de esta saturación un color se lee como gris, y su tono no
 * significa nada: un beige casi blanco puede tener un «tono» de 30° o de 200°
 * según el redondeo. Esos van al final, del más claro al más oscuro.
 */
const SATURACION_GRIS = 0.12;

/**
 * Ordena por tonalidad del color principal: rojos, naranjas, amarillos,
 * verdes, azules, morados, rosas, y los grises y neutros al final.
 *
 * Dentro del mismo tono, de claro a oscuro. El nombre desempata, para que el
 * orden no baile entre dos cargas de la pantalla.
 */
export function ordenarPorTonalidad<P extends Pick<PaletaDelEstudio, 'nombre' | 'colores'>>(
  paletas: readonly P[],
): readonly P[] {
  return paletas
    .map((paleta) => ({ paleta, clave: claveDeTonalidad(paleta.colores[0] ?? '') }))
    .sort(
      (a, b) =>
        a.clave.grupo - b.clave.grupo ||
        a.clave.tono - b.clave.tono ||
        b.clave.luz - a.clave.luz ||
        a.paleta.nombre.localeCompare(b.paleta.nombre, 'es'),
    )
    .map(({ paleta }) => paleta);
}

function claveDeTonalidad(hex: string): { grupo: number; tono: number; luz: number } {
  const color = hsl(hex);
  // Un principal ilegible (dato corrupto) va al final del todo, no delante.
  if (!color) return { grupo: 2, tono: 0, luz: 0 };
  if (color.s < SATURACION_GRIS) return { grupo: 1, tono: 0, luz: color.l };
  // Los rosas que dan la vuelta al círculo (más de 345°) van con los rojos.
  const tono = color.h >= 345 ? color.h - 360 : color.h;
  return { grupo: 0, tono, luz: color.l };
}

/**
 * De la lista de Carmen a los seis papeles que pinta una plantilla.
 *
 * Mientras no se confirme con ella cómo los quiere asignar (V-05), la regla es:
 *
 * - **principal** (`primary`): el primero, que es como ella las escribe;
 * - **fondo**: el más claro; **texto**: el más oscuro;
 * - **secundario** y **acento**: los siguientes que quedan, en su orden;
 * - **superficie**: el fondo, un poco más claro hacia el blanco.
 *
 * Con tres colores el secundario y el acento repiten el principal: una paleta
 * de tres no tiene seis colores, y repetir es mejor que inventar.
 */
export function repartirPapeles(colores: readonly string[]): ColoresPaleta | null {
  const validos = colores.filter((c) => luminancia(c) !== null);
  if (validos.length < COLORES_MIN) return null;

  const porLuz = [...validos].sort((a, b) => (luminancia(b) ?? 0) - (luminancia(a) ?? 0));
  const fondo = porLuz[0] as string;
  const texto = porLuz[porLuz.length - 1] as string;
  const principal = validos[0] as string;

  const resto = validos.filter((c) => c !== principal && c !== fondo && c !== texto);

  return {
    primary: principal,
    secondary: resto[0] ?? principal,
    background: fondo,
    surface: aclarar(fondo, 0.5),
    text: texto,
    accent: resto[1] ?? resto[0] ?? principal,
  };
}

/** Mezcla un color con blanco. `cuanto` va de 0 (igual) a 1 (blanco). */
export function aclarar(hex: string, cuanto: number): string {
  const rgb = componentes(hex);
  if (!rgb) return hex;
  const mezcla = rgb.map((c) => Math.round(c + (255 - c) * cuanto));
  return `#${mezcla.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** ¿Se lee el texto sobre el fondo? El panel avisa si no, pero no bloquea. */
export function textoLegible(papeles: ColoresPaleta): boolean {
  return contraste(papeles.text, papeles.background) >= CONTRASTE_TEXTO;
}
