import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import {
  BODA,
  SLUG,
  anonimo,
  conCuentaSinClaim,
  crearEntorno,
  estudio,
  parejaDeNupcialis,
  sembrarBoda,
  superadmin,
} from './helpers';

/**
 * Las reglas de Veta.
 *
 * Lo que se demuestra:
 * 1. Sin claim de estudio o superadmin no se lee ni se escribe nada privado,
 *    tampoco con una cuenta recién creada ni con un claim de Nupcialis.
 * 2. **Nadie** lee las respuestas cifradas ni las claves de la boda, tampoco
 *    el estudio.
 * 3. La boda y su slug nacen y cambian juntos.
 * 4. La proyección pública se lee sin sesión y no la escribe el navegador.
 */

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await crearEntorno();
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await sembrarBoda(env);
});

describe('quién entra', () => {
  it('el estudio y el superadmin leen y escriben las bodas y lo del estudio', async () => {
    for (const db of [estudio(env), superadmin(env)]) {
      await assertSucceeds(getDoc(doc(db, 'weddings', BODA)));
      await assertSucceeds(getDoc(doc(db, 'weddings', BODA, 'faqs', 'f1')));
      await assertSucceeds(setDoc(doc(db, 'paletas', 'nueva'), { nombre: 'Albero' }));
      await assertSucceeds(setDoc(doc(db, 'ajustes', 'avisos'), { webDias: 30 }));
    }
  });

  it('sin claim no se lee nada privado, ni con cuenta ni con un claim de Nupcialis', async () => {
    for (const db of [anonimo(env), conCuentaSinClaim(env), parejaDeNupcialis(env)]) {
      await assertFails(getDoc(doc(db, 'weddings', BODA)));
      await assertFails(getDoc(doc(db, 'weddings', BODA, 'faqs', 'f1')));
      await assertFails(getDoc(doc(db, 'paletas', 'olivo')));
      await assertFails(setDoc(doc(db, 'paletas', 'nueva'), { nombre: 'Albero' }));
      await assertFails(updateDoc(doc(db, 'weddings', BODA), { status: 'active' }));
    }
  });

  it('el estudio edita los módulos de una boda', async () => {
    const db = estudio(env);
    for (const sub of ['faqs', 'formQuestions', 'locations', 'timelineEvents', 'gifts']) {
      await assertSucceeds(setDoc(doc(db, 'weddings', BODA, sub, 'x'), { a: 1 }));
      await assertFails(setDoc(doc(anonimo(env), 'weddings', BODA, sub, 'y'), { a: 1 }));
    }
  });

  it('una colección que no está en las reglas está cerrada, también al estudio', async () => {
    await assertFails(setDoc(doc(estudio(env), 'cualquierCosa', 'x'), { a: 1 }));
    await assertFails(setDoc(doc(estudio(env), 'weddings', BODA, 'guests', 'g1'), { a: 1 }));
  });
});

describe('las respuestas de los invitados', () => {
  it('nadie lee los sobres ni las claves, tampoco el estudio ni el superadmin', async () => {
    for (const db of [estudio(env), superadmin(env), anonimo(env)]) {
      await assertFails(getDoc(doc(db, 'weddings', BODA, 'sobres', 's1')));
      await assertFails(getDoc(doc(db, 'weddings', BODA, 'privado', 'respuestas')));
    }
  });

  it('nadie los escribe desde el navegador: entran por función', async () => {
    for (const db of [estudio(env), anonimo(env)]) {
      await assertFails(setDoc(doc(db, 'weddings', BODA, 'sobres', 's2'), { ct: 'x' }));
      await assertFails(
        setDoc(doc(db, 'weddings', BODA, 'privado', 'respuestas'), { idHash: 'mio' }),
      );
    }
  });
});

describe('la web pública', () => {
  it('cualquiera lee el slug y la proyección pública', async () => {
    await assertSucceeds(getDoc(doc(anonimo(env), 'slugs', SLUG)));
    await assertSucceeds(getDoc(doc(anonimo(env), 'weddings', BODA, 'public', 'site')));
  });

  it('nadie escribe la proyección desde el navegador: la sanea una función', async () => {
    await assertFails(
      setDoc(doc(estudio(env), 'weddings', BODA, 'public', 'site'), { html: '<script>' }),
    );
  });
});

describe('la boda y su slug', () => {
  it('una boda nace con su slug en la misma escritura', async () => {
    const db = estudio(env);
    const lote = writeBatch(db);
    lote.set(doc(db, 'weddings', 'nueva'), { slug: 'luisycarmen', status: 'draft' });
    lote.set(doc(db, 'slugs', 'luisycarmen'), { weddingId: 'nueva', status: 'active' });
    await assertSucceeds(lote.commit());
  });

  it('el slug nace activo, que es lo único que resuelve la web', async () => {
    const db = estudio(env);
    for (const status of ['quarantined', undefined]) {
      const lote = writeBatch(db);
      lote.set(doc(db, 'weddings', 'nueva'), { slug: 'luisycarmen', status: 'draft' });
      lote.set(
        doc(db, 'slugs', 'luisycarmen'),
        status ? { weddingId: 'nueva', status } : { weddingId: 'nueva' },
      );
      await assertFails(lote.commit());
    }
  });

  it('sin reservar el slug no nace la boda', async () => {
    await assertFails(setDoc(doc(estudio(env), 'weddings', 'nueva'), { slug: 'sinreserva' }));
  });

  it('no se puede quedar el slug de otra boda', async () => {
    const db = estudio(env);
    const lote = writeBatch(db);
    lote.set(doc(db, 'weddings', 'nueva'), { slug: SLUG });
    lote.set(doc(db, 'slugs', SLUG), { weddingId: 'nueva', status: 'active' });
    await assertFails(lote.commit());
  });

  it('un slug no se reescribe: se borra y se crea otro', async () => {
    await assertFails(
      updateDoc(doc(estudio(env), 'slugs', SLUG), { weddingId: 'otra', status: 'active' }),
    );
  });

  it('un slug solo apunta a una boda que lo lleva', async () => {
    await assertFails(setDoc(doc(estudio(env), 'slugs', 'suelto'), { weddingId: BODA }));
  });

  it('cambiar el slug exige reservar el nuevo en la misma escritura', async () => {
    const db = estudio(env);
    await assertFails(updateDoc(doc(db, 'weddings', BODA), { slug: 'otro' }));

    const lote = writeBatch(db);
    lote.update(doc(db, 'weddings', BODA), { slug: 'otro' });
    lote.set(doc(db, 'slugs', 'otro'), { weddingId: BODA, status: 'active' });
    lote.delete(doc(db, 'slugs', SLUG));
    await assertSucceeds(lote.commit());
  });

  it('el estudio borra una boda con su slug', async () => {
    const db = estudio(env);
    const lote = writeBatch(db);
    lote.delete(doc(db, 'weddings', BODA));
    lote.delete(doc(db, 'slugs', SLUG));
    await assertSucceeds(lote.commit());
    await assertFails(deleteDoc(doc(anonimo(env), 'slugs', 'x')));
  });
});

describe('el registro del superadmin (actividad y accesos)', () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'actividad', 'a1'), { tipo: 'publicada', uid: 'carmen' });
      await setDoc(doc(db, 'accesos', 'x1'), { uid: 'carmen', dispositivo: 'movil' });
    });
  });

  it('solo lo lee el superadmin', async () => {
    await assertSucceeds(getDoc(doc(superadmin(env), 'actividad', 'a1')));
    await assertSucceeds(getDoc(doc(superadmin(env), 'accesos', 'x1')));
    for (const db of [estudio(env), anonimo(env), conCuentaSinClaim(env), parejaDeNupcialis(env)]) {
      await assertFails(getDoc(doc(db, 'actividad', 'a1')));
      await assertFails(getDoc(doc(db, 'accesos', 'x1')));
    }
  });

  it('no lo escribe nadie desde el navegador, ni el superadmin: solo el servidor', async () => {
    for (const db of [superadmin(env), estudio(env)]) {
      await assertFails(setDoc(doc(db, 'actividad', 'nueva'), { tipo: 'publicada' }));
      await assertFails(updateDoc(doc(db, 'actividad', 'a1'), { tipo: 'archivada' }));
      await assertFails(deleteDoc(doc(db, 'actividad', 'a1')));
      await assertFails(setDoc(doc(db, 'accesos', 'nuevo'), { uid: 'carmen' }));
      await assertFails(deleteDoc(doc(db, 'accesos', 'x1')));
    }
  });
});
