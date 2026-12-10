/**
 * Cloud Functions de Veta, en el proyecto veta-webs (codebase `veta`).
 *
 * Todas llevan el prefijo `veta`: así, si algún día se despliegan por error
 * en el proyecto de Nupcialis, se distinguen a simple vista, y no pisan a
 * ninguna de las de Nupcialis.
 */

export {
  vetaActivarRespuestas,
  vetaCrearActivacion,
  vetaEnviarRespuesta,
  vetaFormularioAbierto,
  vetaLeerRespuestas,
  vetaRegenerarEnlace,
} from './confirmaciones';
export { vetaConvertirFuente, vetaLimpiarFuenteBorrada } from './fuentes';
export { vetaLimpiarImagenBorrada, vetaReprocesarImagen, vetaVariantesImagen } from './galeria';
export { vetaLimpiarBodaBorrada } from './limpieza';
export { vetaRegalosAbiertos } from './regalos';
export {
  vetaProyeccionBoda,
  vetaProyeccionCronologia,
  vetaProyeccionFaqs,
  vetaProyeccionUbicaciones,
} from './proyeccion';
export {
  vetaActividadAjustes,
  vetaActividadBoda,
  vetaActividadCarpetas,
  vetaActividadFuentes,
  vetaActividadGaleria,
  vetaActividadLugares,
  vetaActividadModulo,
  vetaActividadPaletas,
  vetaActividadPlantillasFaq,
  vetaActividadPlantillasFormulario,
} from './actividad';
export { vetaEstadisticas, vetaRegistrarAcceso } from './superadmin';
