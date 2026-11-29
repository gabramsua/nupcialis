import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

/** El dominio raíz, sin boda: un aviso y el camino al panel. */
@Component({
  selector: 'veta-proximamente',
  imports: [RouterLink, TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main *transloco="let t; prefix: 'veta.web'">
      <h1>{{ t('titulo') }}</h1>
      <p>{{ t('texto') }}</p>
      <a routerLink="/webs">{{ t('alPanel') }}</a>
    </main>
  `,
  styles: `
    main {
      display: grid;
      place-content: center;
      gap: var(--np-space-3);
      min-block-size: 100dvh;
      padding: var(--np-space-5);
      text-align: center;
    }
    h1 {
      margin: 0;
    }
    p {
      margin: 0;
      color: var(--np-surface-text-muted);
    }
  `,
})
export class Proximamente {}
