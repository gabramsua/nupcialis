/**
 * La galería de Carmen (REQUISITOS de Veta §6.5 y `V-06`). Puro: sin Firebase.
 *
 * Carmen sube originales de muy alta calidad (3000 px, hasta 25 MB). Nadie de
 * fuera los descarga nunca: el servidor saca variantes WebP y la web pinta un
 * `srcset` con ellas, así que un móvil se baja la de 960.
 *
 * Este fichero lo usa también `functions-veta`: las rutas y los anchos salen
 * de aquí para que el navegador y el servidor no puedan discrepar.
 */

/** Los anchos de las variantes, en el lado largo. */
export const ANCHOS = [480, 960, 1600, 2400] as const;
export type Ancho = (typeof ANCHOS)[number];

export const MAX_BYTES_ORIGINAL = 25 * 1024 * 1024;

/** PNG (con transparencia si la lleva) o JPG. */
export const TIPOS_ORIGINAL = ['image/png', 'image/jpeg'] as const;
export type TipoOriginal = (typeof TIPOS_ORIGINAL)[number];

export type FalloFichero = 'tipo' | 'grande' | 'vacio';

export function validarFichero(tipo: string, bytes: number): FalloFichero | null {
  if (!(TIPOS_ORIGINAL as readonly string[]).includes(tipo)) return 'tipo';
  if (bytes <= 0) return 'vacio';
  if (bytes > MAX_BYTES_ORIGINAL) return 'grande';
  return null;
}

export function extensionDe(tipo: TipoOriginal): 'png' | 'jpg' {
  return tipo === 'image/png' ? 'png' : 'jpg';
}

/** `galeria/originales/<id>.<ext>`: el id de la imagen va en el nombre. */
export function rutaOriginal(id: string, tipo: TipoOriginal): string {
  return `galeria/originales/${id}.${extensionDe(tipo)}`;
}

export function rutaVariante(id: string, ancho: Ancho): string {
  return `galeria/variantes/${id}/${ancho}.webp`;
}

/** El id de la imagen a partir de la ruta de su original, o `null` si no es una. */
export function idDeRutaOriginal(ruta: string): string | null {
  const m = /^galeria\/originales\/([A-Za-z0-9_-]{1,64})\.(png|jpg)$/.exec(ruta);
  return m ? m[1]! : null;
}

/**
 * La URL pública de un fichero de Storage. Las variantes se leen sin token
 * (`allow read: if true` en `storage.rules`), así que la URL es estable y se
 * puede guardar.
 */
export function urlPublica(bucket: string, ruta: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(ruta)}?alt=media`;
}

/** Las variantes ya hechas: ancho → URL. Vacío mientras el servidor trabaja. */
export type Variantes = Partial<Record<Ancho, string>>;

export interface Imagen {
  readonly id: string;
  readonly carpetaId: string;
  readonly nombre: string;
  readonly ancho: number | null;
  readonly alto: number | null;
  readonly bytes: number;
  readonly tipo: TipoOriginal;
  readonly variantes: Variantes;
  /** El servidor no ha podido sacar variantes (fichero roto, formato raro). */
  readonly fallida: boolean;
  /** Cuándo se creó la ficha (ms), para saber si está tardando demasiado. */
  readonly creadaEn: number | null;
}

/** Más de esto sin variantes ya no es «preparando»: algo ha fallado. */
export const ESPERA_MAXIMA_MS = 2 * 60 * 1000;

/** ¿Se le ofrece «Reintentar»? Si falló, o si lleva demasiado sin terminar. */
export function atascada(imagen: Imagen, ahora: number): boolean {
  if (imagen.fallida) return true;
  if (lista(imagen) || imagen.creadaEn === null) return false;
  return ahora - imagen.creadaEn > ESPERA_MAXIMA_MS;
}

export interface Carpeta {
  readonly id: string;
  readonly nombre: string;
  readonly orden: number;
}

export function lista(imagen: Pick<Imagen, 'variantes'>): boolean {
  return ANCHOS.every((a) => typeof imagen.variantes[a] === 'string');
}

/** `url 480w, url 960w, …` para el `srcset`. */
export function srcset(variantes: Variantes): string {
  return ANCHOS.filter((a) => variantes[a])
    .map((a) => `${variantes[a]} ${a}w`)
    .join(', ');
}

/** La variante más pequeña que cubre `ancho`, o la mayor que haya. */
export function varianteParaAncho(variantes: Variantes, ancho: number): string | null {
  const hechas = ANCHOS.filter((a) => variantes[a]);
  const cubre = hechas.find((a) => a >= ancho) ?? hechas.at(-1);
  return cubre ? variantes[cubre]! : null;
}

/** Lee lo guardado en Firestore. Lo que no tenga forma de variante se ignora. */
export function leerVariantes(valor: unknown): Variantes {
  if (valor === null || typeof valor !== 'object') return {};
  const v = valor as Record<string, unknown>;
  const salida: Variantes = {};
  for (const a of ANCHOS) {
    const url = v[String(a)];
    if (typeof url === 'string' && url.startsWith('https://')) salida[a] = url;
  }
  return salida;
}

/** Nombre de carpeta: recortado, sin vacíos y con un tope razonable. */
export function nombreDeCarpeta(texto: string): string | null {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  return limpio === '' || limpio.length > 60 ? null : limpio;
}

/** El nombre visible de una imagen: el del fichero sin extensión. */
export function nombreDeFichero(nombre: string): string {
  const sin = nombre.replace(/\.[a-z0-9]{2,4}$/i, '').trim();
  return (sin || nombre).slice(0, 120);
}

/** Las bodas que usan una imagen: ver `usos.ts`. */
export type { UsoEnBoda as UsoDeImagen } from './usos';
