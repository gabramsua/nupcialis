/**
 * Qué medida tiene que tener cada imagen para verse entera (Gabriel y
 * Carmen, 2026-12-03: «salen recortadas o se salen»).
 *
 * El recorte no viene del redimensionado: las versiones para la web se hacen
 * sin recortar (`fit: 'inside'` en `functions-veta/src/galeria.ts`). Viene de
 * **dónde** se pinta cada una. Donde la imagen va a su tamaño, a lo ancho
 * (programa, «Cómo llegar»), se ve entera con cualquier proporción. Donde
 * rellena un hueco de forma fija (la portada de cada plantilla, el fondo de
 * una composición), lo que no tiene esa forma se recortaba.
 *
 * Desde el 2026-12-03 no se recorta nada: Veta los pinta con `contain` (ver
 * `styles.scss`). Estas medidas son las que **llenan** mejor cada hueco.
 */

export type HuecoDePortada = 'arco34' | 'marco45' | 'arcoTexto' | 'pantalla';

/** Cómo pinta cada plantilla la imagen de portada. */
const PORTADA: Readonly<Record<string, HuecoDePortada>> = {
  // Un arco vertical 3:4 encima de los nombres.
  acuarela: 'arco34',
  // Una foto vertical 4:5, como una polaroid.
  cottage: 'marco45',
  // Dentro del arco, detrás del texto: el arco crece con lo que lleva dentro.
  sevillana: 'arcoTexto',
  // El resto: la pantalla entera, detrás de los nombres.
};

export function huecoDePortada(templateId: string | null | undefined): HuecoDePortada {
  return PORTADA[templateId ?? ''] ?? 'pantalla';
}
