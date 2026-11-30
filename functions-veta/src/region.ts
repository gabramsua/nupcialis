/**
 * La misma región que Nupcialis: los datos de los invitados no salen de la UE.
 * Si veta-webs tiene Firestore en otra región, las funciones van igual aquí.
 */
export { REGION } from '../../functions/src/firebase';

/**
 * La región del bucket de Storage de veta-webs (Varsovia).
 *
 * Una función que escucha un bucket **tiene que estar en la región del
 * bucket**: si no, el despliegue falla con «A function in region europe-west1
 * cannot listen to a bucket in region europe-central2». Solo la usa
 * `vetaVariantesImagen`; las demás siguen en `REGION`. Sigue siendo la UE.
 */
export const REGION_BUCKET = 'europe-central2';
