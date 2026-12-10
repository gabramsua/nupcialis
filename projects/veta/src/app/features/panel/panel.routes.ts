import type { Route, Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

import { provideAppCheck } from '@nupcialis/core/firebase/appcheck.providers';
import { provideFirebaseAuth } from '@nupcialis/core/firebase/auth.providers';
import { provideFirestore } from '@nupcialis/core/firebase/firestore.providers';
import { provideAlojamientos } from '@nupcialis/core/alojamientos/alojamientos.providers';
import { provideCronologia } from '@nupcialis/core/cronologia/cronologia.providers';
import { provideFaqs } from '@nupcialis/core/faqs/faqs.providers';
import { provideFirebaseFunctions } from '@nupcialis/core/firebase/functions.providers';
import { provideFirebaseStorage } from '@nupcialis/core/firebase/storage.providers';
import { provideInvitados } from '@nupcialis/core/invitados/invitados.providers';
import { provideUbicaciones } from '@nupcialis/core/mapa/ubicaciones.providers';
import { providePersonas } from '@nupcialis/core/personas/personas.providers';
import { provideRegalosDelPanel } from '@nupcialis/core/regalos/regalos-panel.providers';
import { providePreguntas } from '@nupcialis/core/rsvp/preguntas.providers';
import { PUERTA_RESPUESTAS } from '@nupcialis/core/rsvp/respuestas-gateway';
import { provideIconSprite } from '@nupcialis/design-system/icons/icon-sprite.providers';

import { PUERTA_ACCESO } from '../../core/acceso/acceso-gateway';
import { PUERTA_GALERIA } from '../../core/galeria/galeria-gateway';
import { PUERTA_FAQS } from '@nupcialis/core/faqs/faqs-gateway';
import { crearPuertaFaqsFirestore } from '@nupcialis/core/firebase/faqs-gateway.firestore';
import { crearPuertaPreguntasFirestore } from '@nupcialis/core/firebase/preguntas-gateway.firestore';
import { PUERTA_PREGUNTAS } from '@nupcialis/core/rsvp/preguntas-gateway';
import {
  coleccionDePlantilla,
  crearIniciadorDePlantillas,
  type TipoPlantilla,
} from '../../core/firebase/plantillas.firestore';
import { INICIAR_PLANTILLA } from './plantillas/iniciar';
import { PUERTA_FUENTES } from '../../core/fuentes/fuentes-gateway';
import { crearPuertaFuentesFirebase } from '../../core/firebase/fuentes.firebase';
import { crearPuertaSuperadminFirebase } from '../../core/firebase/superadmin.firebase';
import { PUERTA_SUPERADMIN } from '../../core/superadmin/superadmin-gateway';
import { PUERTA_WEB_BODA } from '../../core/bodas/web-boda-gateway';
import { crearPuertaWebBodaFirestore } from '../../core/firebase/web-boda.firestore';
import { crearPuertaGaleriaFirebase } from '../../core/firebase/galeria.firebase';
import { PUERTA_ACTIVACION } from '../../core/confirmaciones/activacion-gateway';
import { crearPuertaActivacionFirebase } from '../../core/firebase/activacion.firebase';
import { PUERTA_AJUSTES } from '../../core/ajustes/ajustes-gateway';
import { PUERTA_BODAS } from '../../core/bodas/bodas-gateway';
import { crearPuertaAccesoFirebase } from '../../core/firebase/acceso.firebase';
import { crearPuertaAjustesFirestore } from '../../core/firebase/ajustes.firestore';
import { crearPuertaBodasFirestore } from '../../core/firebase/bodas.firestore';
import { crearPuertaPaletasFirestore } from '../../core/firebase/paletas.firestore';
import { PUERTA_PALETAS } from '../../core/paletas/paletas-gateway';
import { AccesoStore } from './acceso/acceso.store';
import { guardaEstudio, guardaSuperadmin, guardaYaDentro } from './acceso/guardas';
import { AvisosDelPanel } from './avisos/avisos.store';
import { BodasStore } from './bodas/bodas.store';
import { RESPUESTAS_CERRADAS } from './boda/variante-veta';

/**
 * El panel de Carmen en `<dominio>/webs`, contra el Firebase de Veta.
 *
 * Los servicios de Firebase se proveen aquí, por ruta, igual que en Nupcialis
 * (D-18): la web de los novios no carga nada de esto. App Check va también
 * aquí porque Firestore y Storage lo exigen si está en modo obligatorio.
 *
 * Las puertas de datos y sus stores van en la rama protegida por la guarda:
 * nadie sin claim llega a pedir nada a Firestore (y si lo pidiera, las reglas
 * se lo negarían).
 */
/**
 * Las plantillas del estudio: el editor de Nupcialis con las puertas apuntando
 * a `plantillasFormulario` y `plantillasFaq` en vez de a una boda.
 */
function plantilla(path: string, tipo: TipoPlantilla): Route {
  return {
    path,
    data: { tipo },
    providers: [
      {
        provide: PUERTA_PREGUNTAS,
        useFactory: () => crearPuertaPreguntasFirestore(coleccionDePlantilla('formulario')),
      },
      {
        provide: PUERTA_FAQS,
        useFactory: () => crearPuertaFaqsFirestore(coleccionDePlantilla('faqs')),
      },
      { provide: INICIAR_PLANTILLA, useFactory: crearIniciadorDePlantillas },
    ],
    loadComponent: () => import('./plantillas/plantilla').then((m) => m.PantallaPlantilla),
  };
}

export const panelRoutes: Routes = [
  {
    path: '',
    providers: [
      provideIconSprite('panel'),
      provideTranslocoScope('veta'),
      provideAppCheck(),
      provideFirebaseAuth(),
      provideFirestore(),
      { provide: PUERTA_ACCESO, useFactory: crearPuertaAccesoFirebase },
      AccesoStore,
    ],
    children: [
      {
        path: 'entrar',
        canActivate: [guardaYaDentro],
        loadComponent: () => import('./acceso/entrar').then((m) => m.Entrar),
      },
      {
        path: '',
        canActivate: [guardaEstudio],
        providers: [
          { provide: PUERTA_BODAS, useFactory: crearPuertaBodasFirestore },
          { provide: PUERTA_PALETAS, useFactory: crearPuertaPaletasFirestore },
          { provide: PUERTA_AJUSTES, useFactory: crearPuertaAjustesFirestore },
          // La galería la usan su pantalla y el detalle de cada boda.
          provideFirebaseStorage(),
          // Para «Reintentar» de la galería (vetaReprocesarImagen).
          provideFirebaseFunctions(),
          { provide: PUERTA_GALERIA, useFactory: crearPuertaGaleriaFirebase },
          { provide: PUERTA_FUENTES, useFactory: crearPuertaFuentesFirebase },
          // Para apuntar cada acceso (el shell) y para la pantalla del superadmin.
          { provide: PUERTA_SUPERADMIN, useFactory: crearPuertaSuperadminFirebase },
          // Aquí y no en la pantalla del listado: el badge de avisos del menú
          // las necesita en cualquier pantalla.
          BodasStore,
          AvisosDelPanel,
        ],
        loadComponent: () => import('./veta-shell').then((m) => m.VetaShell),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'bodas' },
          {
            path: 'bodas',
            loadComponent: () => import('./bodas/bodas').then((m) => m.PantallaBodas),
          },
          {
            path: 'bodas/:id',
            // Las puertas de los módulos de Nupcialis que abre el detalle. Son
            // sin estado (reciben el weddingId en cada llamada), así que pueden
            // vivir en la ruta; los stores van en `BodaAbierta`, uno por boda.
            providers: [
              provideFirebaseFunctions(),
              provideFirebaseStorage(),
              provideFaqs(),
              provideCronologia(),
              provideAlojamientos(),
              provideUbicaciones(),
              providePersonas(),
              provideInvitados(),
              providePreguntas(),
              provideRegalosDelPanel(),
              { provide: PUERTA_RESPUESTAS, useValue: RESPUESTAS_CERRADAS },
              { provide: PUERTA_ACTIVACION, useFactory: crearPuertaActivacionFirebase },
              { provide: PUERTA_WEB_BODA, useFactory: crearPuertaWebBodaFirestore },
            ],
            loadComponent: () => import('./boda/detalle-boda').then((m) => m.DetalleBoda),
          },
          {
            path: 'avisos',
            loadComponent: () => import('./avisos/avisos').then((m) => m.PantallaAvisos),
          },
          {
            path: 'paletas',
            loadComponent: () => import('./paletas/paletas').then((m) => m.PantallaPaletas),
          },
          {
            path: 'fuentes',
            loadComponent: () => import('./fuentes/fuentes').then((m) => m.PantallaFuentes),
          },
          plantilla('formulario', 'formulario'),
          plantilla('preguntas', 'faqs'),
          {
            path: 'galeria',
            loadComponent: () => import('./galeria/galeria').then((m) => m.PantallaGaleria),
          },
          {
            path: 'superadmin',
            canActivate: [guardaSuperadmin],
            loadComponent: () =>
              import('./superadmin/superadmin').then((m) => m.PantallaSuperadmin),
          },
        ],
      },
    ],
  },
];
