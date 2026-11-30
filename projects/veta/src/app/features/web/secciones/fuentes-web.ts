import { DOCUMENT, Injectable, inject } from '@angular/core';

import { cssDeFuenteSubida, urlGoogle, type FuentePublica } from '../../../dominio/fuentes';

/**
 * Pone en la página las fuentes que Carmen eligió para la boda y devuelve las
 * variables con las que las plantillas las usan (`--np-fuente-titulos` y
 * `--np-fuente-texto`, ver `catalogo.ts` de Nupcialis).
 */
@Injectable()
export class FuentesWeb {
  private readonly documento = inject(DOCUMENT);
  private puestas = '';

  /** `otras`: las de los textos de la boda, que solo hace falta cargar. */
  aplicar(
    fuentes: { titulos: FuentePublica | null; texto: FuentePublica | null },
    otras: readonly (FuentePublica | null)[] = [],
  ): Record<string, string> {
    const elegidas = [fuentes.titulos, fuentes.texto, ...otras].filter(
      (f): f is FuentePublica => !!f,
    );
    const clave = JSON.stringify(elegidas);
    if (clave !== this.puestas) {
      this.puestas = clave;
      this.poner(elegidas);
    }
    const vars: Record<string, string> = {};
    if (fuentes.titulos) vars['--np-fuente-titulos'] = fuentes.titulos.pila;
    if (fuentes.texto) vars['--np-fuente-texto'] = fuentes.texto.pila;
    return vars;
  }

  private poner(elegidas: readonly FuentePublica[]): void {
    const cabecera = this.documento.head;
    const google = urlGoogle(elegidas.flatMap((f) => (f.tipo === 'google' ? [f.spec] : [])));
    if (google && !cabecera.querySelector(`link[href="${google}"]`)) {
      const link = this.documento.createElement('link');
      link.rel = 'stylesheet';
      link.href = google;
      cabecera.appendChild(link);
    }
    const css = elegidas
      .flatMap((f) => (f.tipo === 'subida' ? [cssDeFuenteSubida(f.familia, f.ficheros)] : []))
      .join('\n');
    if (css) {
      const estilo = this.documento.createElement('style');
      estilo.dataset['veta'] = 'fuentes';
      estilo.textContent = css;
      cabecera.appendChild(estilo);
    }
  }
}
