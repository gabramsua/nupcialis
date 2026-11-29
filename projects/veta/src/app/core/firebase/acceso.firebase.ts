import { inject } from '@angular/core';
import {
  GoogleAuthProvider,
  onIdTokenChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

import { FIREBASE_AUTH } from '@nupcialis/core/firebase/auth.providers';

import { SIN_SESION, sesionVetaDesdeClaims } from '../../dominio/acceso';
import type { PuertaAcceso } from '../acceso/acceso-gateway';

/**
 * El acceso de Veta sobre Firebase Auth. Igual que el de Nupcialis
 * (`auth-gateway.firebase.ts`), pero leyendo los claims de Veta.
 *
 * `onIdTokenChanged` y no `onAuthStateChanged`: el segundo no se entera de que
 * han cambiado los claims, y Carmen entraría sin permisos hasta recargar.
 */
export function crearPuertaAccesoFirebase(): PuertaAcceso {
  const auth = inject(FIREBASE_AUTH);

  return {
    observar(alCambiar) {
      return onIdTokenChanged(auth, async (usuario) => {
        if (!usuario) {
          alCambiar(SIN_SESION);
          return;
        }
        const token = await usuario.getIdTokenResult();
        alCambiar(sesionVetaDesdeClaims(usuario.uid, usuario.email, token.claims));
      });
    },

    async entrarConEmail(email, password) {
      await signInWithEmailAndPassword(auth, email, password);
    },

    async entrarConGoogle() {
      const proveedor = new GoogleAuthProvider();
      proveedor.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, proveedor);
    },

    async enviarRecuperacion(email) {
      await sendPasswordResetEmail(auth, email);
    },

    async salir() {
      await signOut(auth);
    },
  };
}
