import { DOCUMENT, Injectable, inject } from '@angular/core';

import { familiaSubida, urlMuestraGoogle, type Fuente } from '../../../dominio/fuentes';

/**
 * Carga lo justo de cada fuente para escribir su nombre en ella (§6.4: «todo
 * selector enseña cada nombre escrito en su fuente»).
 *
 * - Precargadas: Google Fonts con `text=<el nombre>`, unos pocos kB.
 * - Subidas: el primer WOFF2 ya convertido, con la API `FontFace`.
 *
 * Cada una se pide una vez por pestaña. Sin Firebase: vale en raíz.
 */
@Injectable({ providedIn: 'root' })
export class MuestrasDeFuente {
  private readonly documento = inject(DOCUMENT);
  private readonly pedidas = new Set<string>();

  cargar(fuente: Fuente): void {
    const clave = `${fuente.id}:${fuente.ficheros.find((f) => f.url)?.url ?? ''}`;
    if (this.pedidas.has(clave)) return;
    this.pedidas.add(clave);

    const google = urlMuestraGoogle(fuente);
    if (google) {
      const link = this.documento.createElement('link');
      link.rel = 'stylesheet';
      link.href = google;
      this.documento.head.appendChild(link);
      return;
    }
    const fonts = this.documento.fonts as FontFaceSet | undefined;
    if (typeof FontFace === 'undefined' || !fonts) return;
    for (const f of fuente.ficheros) {
      if (!f.url) continue;
      const cara = new FontFace(
        familiaSubida(fuente.id),
        `url(${JSON.stringify(f.url)}) format('woff2')`,
        {
          weight: String(f.peso),
          style: f.estilo,
        },
      );
      fonts.add(cara);
      void cara.load().catch((e: unknown) => {
        // Casi siempre es el CORS del bucket: sin él el navegador no deja usar
        // la fuente y sale en la de reserva, sin más aviso (PARA-GABRIEL §1e).
        console.warn(`[veta] No se ha podido cargar la fuente «${fuente.nombre}» (${f.url}).`, e);
      });
    }
  }
}
