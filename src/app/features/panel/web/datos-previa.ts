import { InjectionToken, computed, inject, type Signal } from '@angular/core';

import { DRESS_CODE_VACIO } from '../../public-site/dress-code/dress-code';
import { sanearAlojamientos } from '../../public-site/alojamientos/alojamientos';
import { sanearCortejo } from '../../public-site/cortejo/cortejo';
import { sanearCronologia } from '../../public-site/cronologia/cronologia';
import { sanearFaqs } from '../../public-site/faqs/faqs';
import { sanearUbicaciones } from '../../public-site/mapa/ubicaciones';
import type { DatosPortada } from '../../public-site/plantillas/portada';
import { conModulosActivos, type Seccion } from '../../public-site/secciones/secciones';
import { AlojamientosStore } from '../alojamientos/alojamientos.store';
import { BodaStore } from '../boda.store';
import { CronologiaStore } from '../cronologia/cronologia.store';
import { FaqsStore } from '../faqs/faqs.store';
import { UbicacionesStore } from '../mapa/ubicaciones.store';
import { PersonasStore } from '../personas/personas.store';

/**
 * Lo que ve la vista previa: la boda real con las secciones del borrador.
 *
 * Las cuatro listas de contenido —preguntas, cronología, alojamientos y
 * dress code— llegan **con sus datos de verdad**, no vacías. Antes salían
 * con el hueco, y eso convertía la vista previa en algo que no se parecía a
 * la web: la pareja encendía «Preguntas frecuentes», no veía nada y no tenía
 * forma de saber si era que la sección no funcionaba o que no había
 * preguntas. Lo que se pinta aquí es lo que publicaría el servidor, con el
 * mismo saneado.
 *
 * Fuera del editor de secciones para que otra pantalla pueda enseñar la web
 * entera con los mismos datos (Veta lo usa en su «Vista previa»). Se llama en
 * un contexto de inyección; carga las listas al llamarse.
 */
export function usarDatosPrevia(secciones: () => readonly Seccion[]): Signal<DatosPortada> {
  const store = inject(BodaStore);
  const faqs = inject(FaqsStore);
  const cronologia = inject(CronologiaStore);
  const alojamientos = inject(AlojamientosStore);
  const personas = inject(PersonasStore);
  const mapa = inject(UbicacionesStore);

  // Las listas que viven en subcolecciones. Se cargan al abrir porque la vista
  // previa las necesita; son pequeñas.
  void faqs.cargar();
  void cronologia.cargar();
  void alojamientos.cargar();
  void personas.cargar();
  void mapa.cargar();

  return computed<DatosPortada>(() => {
    const boda = store.boda();
    return {
      nombres: boda?.pareja ?? { partnerA: '', partnerB: '' },
      weddingDate: boda?.weddingDate ?? null,
      weddingTime: boda?.weddingTime ?? null,
      timezone: boda?.timezone ?? 'Europe/Madrid',
      locale: 'es',
      heroImageUrl: boda?.heroImageUrl ?? null,
      secciones: secciones(),
      // Se pasan por el saneador del dominio, el mismo que usa la proyección:
      // así lo que no se publicaría —una pregunta sin respuesta, un hito
      // interno, una ficha sin nombre— tampoco se ve aquí.
      faqs: sanearFaqs(faqs.faqs()),
      cronologia: sanearCronologia(cronologia.hitos()),
      alojamientos: sanearAlojamientos(alojamientos.alojamientos()),
      autobuses: store.boda()?.autobuses ?? [],
      // Con el mismo saneado que la proyección: sin teléfono y con foto solo si
      // hay consentimiento registrado.
      cortejo: sanearCortejo(
        personas.personas().map((p) => ({
          id: p.id,
          displayName: p.name,
          role: p.role,
          side: p.side,
          bio: p.bio,
          photoUrl: p.photoUrl,
          photoConsent: p.photoConsent,
          visibleToGuests: p.visible,
          order: p.order,
        })),
      ),
      // Los sitios del mapa, con el mismo saneado que la proyección: sin pin o ocultos
      // a los invitados no se publican, y aquí tampoco se ven.
      ubicaciones: sanearUbicaciones(
        mapa.ubicaciones().map((u) => ({ ...u, coords: { lat: u.lat, lng: u.lng } })),
      ),
      dressCode: boda?.dressCode ?? DRESS_CODE_VACIO,
    };
  });
}

/** Las secciones guardadas de la boda que su plan deja usar. */
export function seccionesDeLaBoda(store: BodaStore): readonly Seccion[] {
  const boda = store.boda();
  if (!boda) return [];
  const modulos: Readonly<Record<string, { readonly enabled: boolean } | undefined>> =
    boda.modulos ?? {};
  return conModulosActivos(boda.secciones, (m) => modulos[m]?.enabled === true);
}

/**
 * Un retoque de otra app a los datos de la vista previa de «La web» (Veta: el
 * slug y la web de una sola página, para que los regalos salgan dentro).
 * Nupcialis no lo provee.
 */
export const AJUSTE_DE_LA_PREVIA = new InjectionToken<(datos: DatosPortada) => DatosPortada>(
  'AJUSTE_DE_LA_PREVIA',
);
