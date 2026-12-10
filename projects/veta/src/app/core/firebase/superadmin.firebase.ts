import { inject } from '@angular/core';
import {
  Timestamp,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  type DocumentData,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { FIRESTORE } from '@nupcialis/core/firebase/firestore.providers';
import { FIREBASE_FUNCTIONS } from '@nupcialis/core/firebase/functions.providers';

import type { Acceso, Dispositivo } from '../../dominio/accesos';
import type { Accion, EntradaDeActividad, TipoOperacion } from '../../dominio/actividad';
import type { Estadisticas, PuertaSuperadmin } from '../superadmin/superadmin-gateway';

function fecha(v: unknown): Date | null {
  if (v instanceof Timestamp) return v.toDate();
  if (typeof v === 'string' && v !== '') {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function texto(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function textos(v: unknown): Record<string, string> {
  if (!v || typeof v !== 'object') return {};
  return Object.fromEntries(
    Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, texto(x)]),
  );
}

function aEntrada(id: string, d: DocumentData): EntradaDeActividad {
  const boda = d['boda'] as Record<string, unknown> | null | undefined;
  const objeto = d['objeto'] as Record<string, unknown> | null | undefined;
  return {
    id,
    cuando: fecha(d['cuando']),
    uid: texto(d['uid']),
    email: texto(d['email']),
    tipo: texto(d['tipo']) as TipoOperacion,
    detalle: textos(d['detalle']),
    boda: boda ? { id: texto(boda['id']), nombre: texto(boda['nombre']) } : null,
    objeto: objeto
      ? {
          coleccion: texto(objeto['coleccion']),
          id: texto(objeto['id']),
          nombre: texto(objeto['nombre']),
          accion: (texto(objeto['accion']) || 'editado') as Accion,
        }
      : null,
  };
}

function aAcceso(id: string, d: DocumentData): Acceso {
  return {
    id,
    cuando: fecha(d['cuando']),
    uid: texto(d['uid']),
    email: texto(d['email']),
    rol: d['rol'] === 'superadmin' ? 'superadmin' : 'estudio',
    dispositivo: (['movil', 'tablet', 'ordenador'].includes(texto(d['dispositivo']))
      ? d['dispositivo']
      : 'ordenador') as Dispositivo,
  };
}

export function crearPuertaSuperadminFirebase(): PuertaSuperadmin {
  const db = inject(FIRESTORE);
  const functions = inject(FIREBASE_FUNCTIONS);
  const estadisticas = httpsCallable<
    void,
    {
      respuestas: Record<string, number>;
      usuarios: {
        email: string;
        rol: string;
        ultimoAcceso: string | null;
        creado: string | null;
      }[];
    }
  >(functions, 'vetaEstadisticas');
  const registrar = httpsCallable<void, { ok: boolean }>(functions, 'vetaRegistrarAcceso');

  return {
    async actividad(limite) {
      try {
        const snap = await getDocs(
          query(collection(db, 'actividad'), orderBy('cuando', 'desc'), limit(limite)),
        );
        return { ok: true, valor: snap.docs.map((d) => aEntrada(d.id, d.data())) };
      } catch {
        return { ok: false };
      }
    },
    async accesos(limite) {
      try {
        const snap = await getDocs(
          query(collection(db, 'accesos'), orderBy('cuando', 'desc'), limit(limite)),
        );
        return { ok: true, valor: snap.docs.map((d) => aAcceso(d.id, d.data())) };
      } catch {
        return { ok: false };
      }
    },
    async estadisticas() {
      try {
        const { data } = await estadisticas();
        const valor: Estadisticas = {
          respuestas: data.respuestas,
          usuarios: data.usuarios.map((u) => ({
            email: u.email,
            rol: u.rol === 'superadmin' ? 'superadmin' : 'estudio',
            ultimoAcceso: fecha(u.ultimoAcceso),
            creado: fecha(u.creado),
          })),
        };
        return { ok: true, valor };
      } catch {
        return { ok: false };
      }
    },
    async registrarAcceso() {
      try {
        await registrar();
      } catch {
        // Apuntar el acceso nunca puede estorbar al panel.
      }
    },
  };
}
