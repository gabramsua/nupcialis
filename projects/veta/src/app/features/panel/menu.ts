import type { NpIconName } from '@nupcialis/design-system/icons/icon-name.generated';

/**
 * El menú del panel de Carmen, en el orden del encargo.
 *
 * Fijo, al contrario que el de Nupcialis: allí lo dibujan los módulos que cada
 * boda tiene encendidos; aquí son las herramientas del estudio, y son siempre
 * las mismas. Los módulos de cada boda están dentro de su detalle.
 */
export interface EntradaMenu {
  readonly clave: ClaveMenu;
  readonly ruta: string;
  readonly icono: NpIconName;
  /** Solo la ve el superadmin (Gabriel). */
  readonly soloSuperadmin?: boolean;
}

export type ClaveMenu =
  | 'bodas'
  | 'avisos'
  | 'paletas'
  | 'fuentes'
  | 'formulario'
  | 'preguntas'
  | 'galeria'
  | 'superadmin';

export const MENU: readonly EntradaMenu[] = [
  { clave: 'bodas', ruta: '/webs/bodas', icono: 'diamond' },
  { clave: 'avisos', ruta: '/webs/avisos', icono: 'bell' },
  { clave: 'paletas', ruta: '/webs/paletas', icono: 'palette' },
  { clave: 'fuentes', ruta: '/webs/fuentes', icono: 'text-aa' },
  { clave: 'formulario', ruta: '/webs/formulario', icono: 'list-checks' },
  { clave: 'preguntas', ruta: '/webs/preguntas', icono: 'question' },
  { clave: 'galeria', ruta: '/webs/galeria', icono: 'images' },
  // Actividad, accesos y estadísticas (Gabriel, 2026-12-10). Carmen no la ve.
  { clave: 'superadmin', ruta: '/webs/superadmin', icono: 'chart-bar', soloSuperadmin: true },
];
