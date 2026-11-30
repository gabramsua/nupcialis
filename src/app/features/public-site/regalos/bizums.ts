import type { AportacionPublica } from './regalos';

export interface BizumPublico {
  readonly numero: string;
  /** De quién es («Juan»), o vacío. */
  readonly de: string;
}

/**
 * Los Bizum que se enseñan, en orden: el de siempre y, si lo hay, el segundo
 * (lo normal es uno de cada novio). Si los dos son el mismo número, uno.
 */
export function bizumsDe(aportacion: AportacionPublica): readonly BizumPublico[] {
  const lista: BizumPublico[] = [];
  if (aportacion.bizum) lista.push({ numero: aportacion.bizum, de: aportacion.bizumDe ?? '' });
  const segundo = aportacion.segundoBizum ?? null;
  if (segundo && segundo !== aportacion.bizum) {
    lista.push({ numero: segundo, de: aportacion.segundoBizumDe ?? '' });
  }
  return lista;
}
