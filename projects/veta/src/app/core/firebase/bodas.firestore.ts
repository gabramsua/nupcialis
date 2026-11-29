import { inject } from '@angular/core';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';

import type {
  BodaGuardada,
  DatosAlta,
  FalloBodas,
  Lugar,
  PuertaBodas,
  Resultado,
  TipoLugar,
} from '../bodas/bodas-gateway';
import type { EstadoBoda } from '../../dominio/avisos';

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
        await runTransaction(db, async (tx) => {
          if ((await tx.get(slug(datos.slug))).exists()) throw new Ocupado();
          tx.set(ref, {
            ...camposDelAlta(datos),
            slug: datos.slug,
            // Toda boda nace en borrador y en el plan básico (§4.1, §4.3).
            status: 'draft' satisfies EstadoBoda,
            plan: 'basic',
            weddingTime: null,
            timezone: 'Europe/Madrid',
            locale: 'es',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          tx.set(slug(datos.slug), { weddingId: ref.id });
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
            tx.set(slug(datos.slug), { weddingId: id });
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
  };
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
  };
}

function esBoda(b: BodaGuardada | null): b is BodaGuardada {
  return b !== null;
}

function aLugar(id: string, d: DocumentData): Lugar | null {
  const tipo = d['tipo'];
  const nombre = texto(d['nombre']);
  if ((tipo !== 'hacienda' && tipo !== 'iglesia') || !nombre) return null;
  return { id, tipo: tipo as TipoLugar, nombre };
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
