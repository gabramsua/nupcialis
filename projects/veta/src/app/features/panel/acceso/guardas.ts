import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';

import { puedeEntrar } from '../../../dominio/acceso';
import { AccesoStore } from './acceso.store';

/**
 * El panel solo para el estudio y el superadmin. Sin sesión o sin claim, a la
 * pantalla de entrada, que explica cuál de las dos cosas pasa.
 */
export const guardaEstudio: CanActivateFn = async () => {
  const acceso = inject(AccesoStore);
  const router = inject(Router);
  const sesion = await acceso.esperar();
  return puedeEntrar(sesion) ? true : router.parseUrl('/webs/entrar');
};

/** Quien ya está dentro no tiene nada que hacer en la pantalla de entrada. */
export const guardaYaDentro: CanActivateFn = async () => {
  const acceso = inject(AccesoStore);
  const router = inject(Router);
  const sesion = await acceso.esperar();
  return puedeEntrar(sesion) ? router.parseUrl('/webs/bodas') : true;
};

/** El panel del superadmin: solo Gabriel. Carmen vuelve a las bodas. */
export const guardaSuperadmin: CanActivateFn = async () => {
  const acceso = inject(AccesoStore);
  const router = inject(Router);
  const sesion = await acceso.esperar();
  return sesion.rol === 'superadmin' ? true : router.parseUrl('/webs/bodas');
};
