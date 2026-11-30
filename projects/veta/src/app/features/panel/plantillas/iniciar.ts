import { InjectionToken } from '@angular/core';

import type { TipoPlantilla } from '../../../core/firebase/plantillas.firestore';

/**
 * Siembra la plantilla la primera vez que se abre. Lo provee la ruta (usa
 * Firebase); va en su propio fichero para que las rutas no arrastren el editor.
 */
export const INICIAR_PLANTILLA = new InjectionToken<(tipo: TipoPlantilla) => Promise<void>>(
  'INICIAR_PLANTILLA',
);
