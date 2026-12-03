import { inject } from '@angular/core';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Firestore,
  type Transaction,
} from 'firebase/firestore';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';
import { coordenadasValidas } from '@nupcialis/features/public-site/mapa/ubicaciones';

import type {
  BodaGuardada,
  DatosAlta,
  FalloBodas,
  Lugar,
  UbicacionDeLugar,
  PuertaBodas,
  Resultado,
  TipoLugar,
} from '../bodas/bodas-gateway';
import type { EstadoBoda } from '../../dominio/avisos';
import { modulosVeta, seccionesVeta, ubicacionesVeta } from '../../dominio/semillas';
import { leerPlantilla } from './plantillas.firestore';
import { confirmacionVisible } from '../../dominio/publicacion';
import { MAX_TEXTO_BODA, textosVacios } from '../../dominio/textos-boda';

/**
 * Las bodas de Veta en Firestore (`weddings/{id}` y `slugs/{slug}`).
 *
 * **El documento tiene la forma del de Nupcialis** (`couple`, `weddingDate`,
 * `status`, `plan`…): es lo que permite abrir después la boda con los módulos
 * del panel de Nupcialis sin traducir nada. Lo propio de Veta va bajo `veta`.
 *
 * La boda y su slug se escriben **en la misma transacción**: lo exigen las
 * reglas (`projects/veta/firebase/firestore.rules`), y es lo que impide que
 * dos altas a la vez se queden con la misma dirección.
 *
 * Frontera de confianza: lo que vuelve de Firestore se comprueba antes de salir
 * de aquí, porque un documento pudo escribirlo una versión anterior.
 */
export function crearPuertaBodasFirestore(): PuertaBodas {
  const db = inject(FIRESTORE);
  const bodas = collection(db, 'weddings');
  const slug = (s: string) => doc(db, 'slugs', s);

  return {
    async listar() {
      return intentar(async () => {
        const snap = await getDocs(bodas);
        return snap.docs.map((d) => aBoda(d.id, d.data())).filter(esBoda);
      });
    },

    async crear(datos) {
      return intentar(async () => {
        const ref = doc(bodas);
        // Fuera de la transacción: son lecturas del estudio, no de la boda, y
        // una transacción no deja leer después de escribir.
        const [preguntas, faqs] = await Promise.all([
          leerPlantilla(db, 'formulario'),
          leerPlantilla(db, 'faqs'),
        ]);
        await runTransaction(db, async (tx) => {
          // Todas las lecturas antes de escribir: Firestore no admite leer
          // dentro de una transacción después de una escritura.
          if ((await tx.get(slug(datos.slug))).exists()) throw new Ocupado();
          const iglesia = await leerLugar(db, tx, datos.iglesiaId);
          const hacienda = await leerLugar(db, tx, datos.haciendaId);
          const alta = camposDelAlta(datos) as { veta: Record<string, unknown> };

          tx.set(ref, {
            ...alta,
            // Los textos de la iglesia y la hacienda nacen con los del catálogo
            // (§4.4): un punto de partida que luego se edita en la boda.
            veta: { ...alta.veta, textos: textosIniciales(iglesia?.texto, hacienda?.texto) },
            ...documentoInicial(),
            slug: datos.slug,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          // `status: 'active'`: la web de Nupcialis trata cualquier otro valor (o
          // ninguno) como un slug en cuarentena, y la boda saldría «no encontrada».
          tx.set(slug(datos.slug), { weddingId: ref.id, status: 'active' });

          // Las semillas, en la misma transacción: una boda a medio sembrar
          // dejaría los paneles de Nupcialis en blanco sin que nadie supiera por qué.
          // Copia de las plantillas del estudio (§4.1): lo que Carmen cambie
          // después en la plantilla no toca esta boda.
          for (const { id, datos } of preguntas) {
            tx.set(
              id ? doc(ref, 'formQuestions', id) : doc(collection(ref, 'formQuestions')),
              datos,
            );
          }
          for (const { id, datos } of faqs) {
            tx.set(id ? doc(ref, 'faqs', id) : doc(collection(ref, 'faqs')), datos);
          }
          for (const { id, ...sitio } of ubicacionesVeta(
            iglesia?.nombre ?? null,
            hacienda?.nombre ?? null,
          )) {
            // La chincheta del catálogo, si la hay: el botón «Cómo llegar» sale ya.
            const guardada = (id === 'ceremonia' ? iglesia : hacienda)?.ubicacion ?? null;
            tx.set(doc(ref, 'locations', id), {
              ...sitio,
              address: guardada?.direccion ?? '',
              coords: guardada ? { lat: guardada.lat, lng: guardada.lng } : null,
              description: '',
              time: null,
              visibleToGuests: true,
              icon: '',
            });
          }
        });
        return ref.id;
      });
    },

    async actualizar(id, datos) {
      return intentar(async () => {
        const ref = doc(bodas, id);
        await runTransaction(db, async (tx) => {
          const actual = await tx.get(ref);
          const slugViejo = actual.get('slug') as unknown;
          const cambia = slugViejo !== datos.slug;
          if (cambia && (await tx.get(slug(datos.slug))).exists()) throw new Ocupado();

          tx.update(ref, {
            ...camposParaEditar(datos),
            slug: datos.slug,
            updatedAt: serverTimestamp(),
          });
          if (cambia) {
            tx.set(slug(datos.slug), { weddingId: id, status: 'active' });
            if (typeof slugViejo === 'string') tx.delete(slug(slugViejo));
          }
        });
      });
    },

    /**
     * Borra la boda y su slug. Las subcolecciones (faqs, preguntas, sobres…)
     * Firestore no las borra solas: eso lo hará una función (TAREAS de V1).
     */
    async borrar(id) {
      return intentar(async () => {
        const boda = await getDoc(doc(bodas, id));
        const lote = writeBatch(db);
        lote.delete(doc(bodas, id));
        const s = boda.get('slug') as unknown;
        if (typeof s === 'string') lote.delete(slug(s));
        await lote.commit();
      });
    },

    async cambiarEstado(id, estado) {
      return intentar(async () => {
        await updateDoc(doc(bodas, id), { status: estado, updatedAt: serverTimestamp() });
      });
    },

    async listarLugares() {
      return intentar(async () => {
        const snap = await getDocs(collection(db, 'lugares'));
        return snap.docs.map((d) => aLugar(d.id, d.data())).filter((l): l is Lugar => l !== null);
      });
    },

    async crearLugar(tipo, nombre) {
      return intentar(async () => {
        const ref = doc(collection(db, 'lugares'));
        await setDoc(ref, { tipo, nombre, createdAt: serverTimestamp() });
        return ref.id;
      });
    },

    async borrarLugar(id) {
      return intentar(async () => {
        // Las bodas que lo tenían dejan de apuntarle (su texto y su ubicación
        // son copias y se quedan). Todo junto: o se borra entero o nada.
        const [comoHacienda, comoIglesia] = await Promise.all([
          getDocs(query(bodas, where('veta.venueId', '==', id))),
          getDocs(query(bodas, where('veta.churchId', '==', id))),
        ]);
        const lote = writeBatch(db);
        for (const d of comoHacienda.docs) lote.update(d.ref, { 'veta.venueId': null });
        for (const d of comoIglesia.docs) lote.update(d.ref, { 'veta.churchId': null });
        lote.delete(doc(db, 'lugares', id));
        await lote.commit();
      });
    },

    async guardarUbicacionDeLugar(id, ubicacion) {
      return intentar(async () => {
        if (!coordenadasValidas(ubicacion.lat, ubicacion.lng)) throw new Error('coordenadas');
        await updateDoc(doc(db, 'lugares', id), {
          ubicacion: {
            lat: ubicacion.lat,
            lng: ubicacion.lng,
            direccion: ubicacion.direccion.slice(0, 300),
          },
          updatedAt: serverTimestamp(),
        });
      });
    },

    async guardarImagenDeLugar(id, imagenId) {
      return intentar(async () => {
        await updateDoc(doc(db, 'lugares', id), { imagenId, updatedAt: serverTimestamp() });
      });
    },

    async guardarTextoDeLugar(id, texto) {
      return intentar(async () => {
        await updateDoc(doc(db, 'lugares', id), {
          texto: texto.slice(0, MAX_TEXTO_BODA * 4),
          updatedAt: serverTimestamp(),
        });
      });
    },
  };
}

/**
 * Lo que la boda necesita para que los paneles de Nupcialis la abran: la forma
 * de su documento (REQUISITOS de Nupcialis §5.2) con lo que Veta no usa
 * apagado. Toda boda nace en borrador y en el plan básico (§4.1, §4.3).
 */
function documentoInicial(): DocumentData {
  return {
    status: 'draft' satisfies EstadoBoda,
    plan: 'basic',
    layout: 'onepage',
    weddingTime: null,
    timezone: 'Europe/Madrid',
    locale: 'es',
    ownerUids: [],
    // Sin invitados con acceso: la web es abierta y el formulario también (§7.1).
    guestAccessMode: 'open',
    allowGuestAddedCompanions: false,
    theme: {
      templateId: 'clasica',
      palette: null,
      fonts: null,
      heroImagePath: null,
      heroImageUrl: null,
    },
    modules: modulosVeta(),
    content: { sections: seccionesVeta() },
    // Las webs publicadas salen en Google (V-04); borrador y archivada, no.
    indexable: true,
  };
}

async function leerLugar(
  db: Firestore,
  tx: Transaction,
  id: string | null,
): Promise<{ nombre: string | null; texto: string; ubicacion: UbicacionDeLugar | null } | null> {
  if (!id) return null;
  const snap = await tx.get(doc(db, 'lugares', id));
  const nombre = snap.get('nombre') as unknown;
  const texto = snap.get('texto') as unknown;
  return {
    nombre: typeof nombre === 'string' && nombre !== '' ? nombre : null,
    texto: typeof texto === 'string' ? texto : '',
    ubicacion: leerUbicacionDeLugar(snap.get('ubicacion')),
  };
}

/** `lugares/{id}.ubicacion`, o `null` si falta o no son coordenadas de verdad. */
function leerUbicacionDeLugar(valor: unknown): UbicacionDeLugar | null {
  if (!valor || typeof valor !== 'object') return null;
  const v = valor as Record<string, unknown>;
  if (!coordenadasValidas(v['lat'], v['lng'])) return null;
  return {
    lat: v['lat'] as number,
    lng: v['lng'] as number,
    direccion: typeof v['direccion'] === 'string' ? v['direccion'].slice(0, 300) : '',
  };
}

/** `veta.textos` de una boda nueva: vacíos, salvo los de la iglesia y la hacienda. */
function textosIniciales(iglesia = '', hacienda = ''): DocumentData {
  const vacios = textosVacios();
  return JSON.parse(
    JSON.stringify({
      ...vacios,
      iglesia: { ...vacios.iglesia, html: iglesia },
      hacienda: { ...vacios.hacienda, html: hacienda },
    }),
  ) as DocumentData;
}

/** Lo del popup, en la forma del documento, para crearlo. */
function camposDelAlta(datos: DatosAlta): DocumentData {
  return {
    couple: { partnerA: datos.novio, partnerB: datos.novia },
    weddingDate: Timestamp.fromDate(new Date(`${datos.fecha}T00:00:00Z`)),
    // Sin iglesia es civil: los botones de «Cómo llegar» dependen de esto (§5.4).
    ceremonyType: datos.iglesiaId ? 'religious' : 'civil',
    veta: {
      launchDate: datos.lanzamiento,
      venueId: datos.haciendaId,
      churchId: datos.iglesiaId,
      infoCompleta: datos.infoCompleta,
    },
  };
}

/**
 * Lo mismo para editar, con rutas con punto: `update` las entiende como
 * campos anidados y no pisa el resto de `veta` (cómo llegar, programa…). Con
 * `set` el punto sería parte del nombre del campo.
 */
function camposParaEditar(datos: DatosAlta): DocumentData {
  const { veta, ...resto } = camposDelAlta(datos) as { veta: Record<string, unknown> };
  return {
    ...resto,
    ...Object.fromEntries(Object.entries(veta).map(([k, v]) => [`veta.${k}`, v])),
  };
}

/** `Timestamp` a medianoche UTC → `AAAA-MM-DD`. */
export function aFecha(valor: unknown): string | null {
  return valor instanceof Timestamp ? valor.toDate().toISOString().slice(0, 10) : null;
}

const ESTADOS: readonly string[] = ['draft', 'active', 'archived'];

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor : '';
}

function textoONulo(valor: unknown): string | null {
  return typeof valor === 'string' && valor !== '' ? valor : null;
}

export function aBoda(id: string, d: DocumentData): BodaGuardada | null {
  const fecha = aFecha(d['weddingDate']);
  const slug = texto(d['slug']);
  if (!fecha || !slug) return null;
  const couple = (d['couple'] ?? {}) as Record<string, unknown>;
  const veta = (d['veta'] ?? {}) as Record<string, unknown>;
  const status = texto(d['status']);

  return {
    id,
    slug,
    novio: texto(couple['partnerA']),
    novia: texto(couple['partnerB']),
    fecha,
    lanzamiento: textoONulo(veta['launchDate']),
    haciendaId: textoONulo(veta['venueId']),
    iglesiaId: textoONulo(veta['churchId']),
    status: (ESTADOS.includes(status) ? status : 'draft') as EstadoBoda,
    infoCompleta: veta['infoCompleta'] === true,
    confirmacionVisible: confirmacionVisible(seccionesDe(d['content']), modulosDe(d['modules'])),
    // Lo marca la función de activación; el navegador no lo escribe nunca.
    respuestasActivadas: veta['respuestasActivadasEn'] instanceof Timestamp,
  };
}

function seccionesDe(content: unknown): { type: string; enabled: boolean }[] {
  const secciones = (content as { sections?: unknown } | null)?.sections;
  if (!Array.isArray(secciones)) return [];
  return secciones.map((s: Record<string, unknown>) => ({
    type: texto(s['type']),
    enabled: s['enabled'] === true,
  }));
}

function modulosDe(modulos: unknown): Record<string, { enabled: boolean }> {
  if (typeof modulos !== 'object' || modulos === null) return {};
  return Object.fromEntries(
    Object.entries(modulos as Record<string, { enabled?: unknown }>).map(([k, v]) => [
      k,
      { enabled: v?.enabled === true },
    ]),
  );
}

function esBoda(b: BodaGuardada | null): b is BodaGuardada {
  return b !== null;
}

function aLugar(id: string, d: DocumentData): Lugar | null {
  const tipo = d['tipo'];
  const nombre = texto(d['nombre']);
  if ((tipo !== 'hacienda' && tipo !== 'iglesia') || !nombre) return null;
  return {
    id,
    tipo: tipo as TipoLugar,
    nombre,
    texto: texto(d['texto']),
    ubicacion: leerUbicacionDeLugar(d['ubicacion']),
    imagenId: texto(d['imagenId']) || null,
  };
}

class Ocupado extends Error {}

async function intentar<T>(accion: () => Promise<T>): Promise<Resultado<T>> {
  try {
    return { ok: true, valor: await accion() };
  } catch (error) {
    return { ok: false, fallo: traducir(error) };
  }
}

function traducir(error: unknown): FalloBodas {
  if (error instanceof Ocupado) return 'slug-ocupado';
  const codigo = (error as { code?: string } | null)?.code;
  if (codigo === 'permission-denied' || codigo === 'unauthenticated') return 'sin-permiso';
  if (codigo === 'unavailable' || codigo === 'deadline-exceeded') return 'red';
  return 'error';
}
