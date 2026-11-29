import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

import { NpAlert } from '@nupcialis/design-system/components/alert/alert';
import { NpButton } from '@nupcialis/design-system/components/button/button';
import { NpField } from '@nupcialis/design-system/components/field/field';
import { NpInput } from '@nupcialis/design-system/components/field/input';
import { NpIcon } from '@nupcialis/design-system/icons/icon';
import { traducirErrorAuth } from '@nupcialis/core/firebase/auth-gateway.firebase';

import type { ErrorAuth } from '../../../core/acceso/acceso-gateway';
import { puedeEntrar } from '../../../dominio/acceso';
import { AccesoStore } from './acceso.store';

/**
 * Entrar al panel del estudio: correo y contraseña (Carmen, con la suya de
 * siempre importada de Veta) o Google (Gabriel).
 *
 * Si alguien entra con una cuenta que no tiene permiso, se le dice eso y no
 * «contraseña incorrecta»: ha entrado bien, solo que no es del estudio.
 */
@Component({
  selector: 'veta-entrar',
  imports: [ReactiveFormsModule, TranslocoDirective, NpAlert, NpButton, NpField, NpInput, NpIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="veta-entrar" *transloco="let t; prefix: 'veta.acceso'">
      <h1>
        <np-icon name="flower" weight="fill" />
        {{ t('titulo') }}
      </h1>

      @if (acceso.resuelta() && acceso.sesion().uid && !acceso.dentro()) {
        <np-alert status="attention" [heading]="t('sinPermiso')">
          <p>{{ t('sinPermisoTexto', { email: acceso.sesion().email ?? '' }) }}</p>
          <button npButton size="sm" type="button" (click)="acceso.salir()">
            {{ t('salir') }}
          </button>
        </np-alert>
      }

      @if (error(); as e) {
        <np-alert status="declined" [heading]="t('errores.' + e)" />
      }
      @if (recuperacionEnviada()) {
        <np-alert status="confirmed" [heading]="t('recuperacionEnviada')" />
      }

      <form [formGroup]="form" (submit)="entrar($event)" class="veta-entrar__form">
        <np-field [label]="t('email')">
          <input npInput type="email" formControlName="email" autocomplete="username" />
        </np-field>
        <np-field [label]="t('password')">
          <input
            npInput
            type="password"
            formControlName="password"
            autocomplete="current-password"
          />
        </np-field>
        <button npButton variant="primary" type="submit" [loading]="entrando()">
          {{ t('entrar') }}
        </button>
        <button npButton variant="ghost" size="sm" type="button" (click)="recuperar()">
          {{ t('olvidada') }}
        </button>
      </form>

      <div class="veta-entrar__o" aria-hidden="true">{{ t('o') }}</div>

      <button npButton variant="secondary" type="button" (click)="google()">
        {{ t('google') }}
      </button>
    </main>
  `,
  styles: `
    .veta-entrar {
      display: grid;
      gap: var(--np-space-4);
      max-inline-size: 24rem;
      margin: 0 auto;
      padding: var(--np-space-6) var(--np-space-4);
    }
    h1 {
      display: flex;
      align-items: center;
      gap: var(--np-space-2);
      margin: 0;
      font-size: var(--np-text-xl);
    }
    h1 np-icon {
      color: var(--np-cat-rosa);
    }
    .veta-entrar__form {
      display: grid;
      gap: var(--np-space-3);
    }
    .veta-entrar__form button[size='sm'] {
      justify-self: start;
    }
    .veta-entrar__o {
      text-align: center;
      color: var(--np-surface-text-muted);
    }
  `,
})
export class Entrar {
  protected readonly acceso = inject(AccesoStore);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected readonly error = signal<ErrorAuth | 'faltan-datos' | 'falta-email' | null>(null);
  protected readonly entrando = signal(false);
  protected readonly recuperacionEnviada = signal(false);

  protected async entrar(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.form.invalid) {
      this.error.set('faltan-datos');
      return;
    }
    const { email, password } = this.form.getRawValue();
    await this.intentar(() => this.acceso.entrarConEmail(email.trim(), password));
  }

  protected async google(): Promise<void> {
    await this.intentar(() => this.acceso.entrarConGoogle());
  }

  protected async recuperar(): Promise<void> {
    const email = this.form.controls.email.value.trim();
    if (!email || this.form.controls.email.invalid) {
      this.error.set('falta-email');
      return;
    }
    this.error.set(null);
    // Se dice «enviado» exista o no la cuenta: decir lo contrario revelaría qué
    // correos están dados de alta.
    await this.acceso.enviarRecuperacion(email).catch(() => undefined);
    this.recuperacionEnviada.set(true);
  }

  private async intentar(accion: () => Promise<void>): Promise<void> {
    this.error.set(null);
    this.recuperacionEnviada.set(false);
    this.entrando.set(true);
    try {
      await accion();
      const sesion = await this.acceso.actual();
      if (puedeEntrar(sesion)) await this.router.navigateByUrl('/webs/bodas');
    } catch (fallo) {
      this.error.set(traducirErrorAuth((fallo as { code?: unknown }).code));
    } finally {
      this.entrando.set(false);
    }
  }
}
