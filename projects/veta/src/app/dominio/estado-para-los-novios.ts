/**
 * En qué estados de la boda responde cada función pública de las
 * confirmaciones. Lo usan las funciones de `functions-veta`; está aquí para
 * poder probarlo con el resto del dominio.
 *
 * - `invitados` (formulario y enviar): solo la web publicada.
 * - `activar`: borrador o publicada. **Tiene que admitir el borrador**: con la
 *   sección de confirmación visible no se puede publicar sin activar (V-14), así
 *   que exigir la boda publicada para activar dejaba el QR sin funcionar nunca.
 *   Una boda archivada no se activa.
 * - `leer` (respuestas y regenerar el enlace): cualquier boda que exista, también
 *   archivada. Las respuestas no se pierden nunca (V-12).
 */
export type UsoPublico = 'invitados' | 'activar' | 'leer';

export function estadoAdmite(status: unknown, uso: UsoPublico): boolean {
  if (typeof status !== 'string') return false;
  switch (uso) {
    case 'invitados':
      return status === 'active';
    case 'activar':
      return status === 'active' || status === 'draft';
    case 'leer':
      return true;
  }
}
