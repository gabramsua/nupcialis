/**
 * «Exportar a PDF» de la vista previa: la web tal como se ve en el marco, en un
 * PDF que Carmen puede mandar o archivar.
 *
 * Sin librerías: se copia el marco (con sus estilos, la paleta y las fuentes)
 * a un `iframe` oculto y se abre el diálogo de imprimir del navegador, donde se
 * elige «Guardar como PDF». El texto sale como texto, no como foto.
 *
 * La página del PDF tiene el ancho del marco y, si cabe, **una sola hoja tan
 * larga como la web**, sin cortes: es una web, no un documento. Si es más larga
 * de lo que admite un PDF (unos 5 m), se parte en hojas del mismo ancho.
 */

/** Lo más alto que se le puede pedir a una hoja de PDF, con margen (200 pulgadas son 19 200 px). */
const ALTO_MAXIMO_HOJA = 18_000;

export interface OpcionesPdf {
  /** El nombre del fichero que propone el navegador. */
  readonly titulo: string;
  /** El que tiene barra de desplazamiento, para cargar lo que se pinta al llegar a ello. */
  readonly escenario?: HTMLElement | null;
}

export async function exportarAPdf(marco: HTMLElement, opciones: OpcionesPdf): Promise<void> {
  const documento = marco.ownerDocument;
  if (opciones.escenario) await recorrer(opciones.escenario);

  const ancho = Math.ceil(marco.getBoundingClientRect().width);

  const marco2 = marco.cloneNode(true) as HTMLElement;
  // En el PDF van todas, no solo las que ya se habían visto.
  for (const img of Array.from(marco2.querySelectorAll('img'))) img.loading = 'eager';

  const iframe = documento.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  // El alto de una pantalla de verdad: las portadas miden «100dvh» y deben
  // salir como en un móvil (o en el ordenador de Carmen), no del alto del PDF.
  const pantalla = ancho < 600 ? 844 : (documento.defaultView?.innerHeight ?? 900);
  iframe.style.cssText = `position:fixed;inset-inline-start:-10000px;inset-block-start:0;inline-size:${ancho}px;block-size:${pantalla}px;border:0;`;
  documento.body.append(iframe);

  try {
    const ventana = iframe.contentWindow;
    const otro = iframe.contentDocument;
    if (!ventana || !otro) return;

    otro.open();
    otro.write(
      '<!doctype html><html lang="es"><head><meta charset="utf-8"></head><body></body></html>',
    );
    otro.close();
    otro.title = opciones.titulo;

    copiarEstilos(documento, otro);
    const propio = otro.createElement('style');
    propio.textContent = `
      html, body { margin: 0; padding: 0; background: #fff; }
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .vp__marco {
        inline-size: ${ancho}px !important;
        max-inline-size: none !important;
        min-block-size: 0 !important;
        margin: 0 !important;
        border: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
      }
    `;
    otro.head.append(propio);
    otro.body.append(otro.importNode(marco2, true));

    await listo(otro);
    congelarAltosMinimos(otro);
    // El alto se mide ya pintado en el iframe, con su ancho, y algo de holgura: si
    // la hoja se queda justa, el navegador añade una segunda en blanco.
    const medido = Math.ceil(otro.documentElement.scrollHeight * 1.08) + 48;
    const pagina = otro.createElement('style');
    pagina.textContent =
      medido <= ALTO_MAXIMO_HOJA
        ? `@page { size: ${ancho}px ${medido}px; margin: 0; }`
        : `@page { size: ${ancho}px ${Math.round(ancho * 1.414)}px; margin: 0; }`;
    otro.head.append(pagina);
    ventana.focus();
    ventana.print();
  } finally {
    // `print()` espera a que se cierre el diálogo; luego sobra.
    setTimeout(() => iframe.remove(), 1000);
  }
}

/**
 * Los estilos de la app, los de los componentes incluidos, y las fuentes. Se
 * copian **las reglas** (CSSOM) y no las etiquetas `<style>`: hay hojas cuyas
 * reglas se añaden por código y su texto no las lleva. Las de otro origen (las
 * fuentes de Google) no dejan leer sus reglas: se enlazan de nuevo.
 */
function copiarEstilos(documento: Document, otro: Document): void {
  for (const hoja of Array.from(documento.styleSheets)) {
    let reglas: string | null;
    try {
      reglas = Array.from(hoja.cssRules, (r) => r.cssText).join('\n');
    } catch {
      reglas = null;
    }
    if (reglas !== null) {
      const estilo = otro.createElement('style');
      estilo.textContent = reglas;
      otro.head.append(estilo);
    } else if (hoja.href) {
      const enlace = otro.createElement('link');
      enlace.rel = 'stylesheet';
      enlace.href = hoja.href;
      otro.head.append(enlace);
    }
  }
}

/**
 * Al imprimir, «100dvh» pasa a ser el alto de la hoja (aquí, el de toda la
 * web): la portada se estiraría hasta llenarla. Se fijan en píxeles los altos
 * mínimos tal como salen en la pantalla del iframe.
 */
function congelarAltosMinimos(otro: Document): void {
  const ventana = otro.defaultView;
  if (!ventana) return;
  for (const el of Array.from(otro.body.querySelectorAll<HTMLElement>('*'))) {
    const minimo = ventana.getComputedStyle(el).minHeight;
    if (minimo.endsWith('px') && minimo !== '0px') el.style.minHeight = minimo;
  }
}

/** Baja hasta el final y vuelve, para que se carguen las secciones diferidas. */
async function recorrer(escenario: HTMLElement): Promise<void> {
  const inicio = escenario.scrollTop;
  for (let y = 0; y < escenario.scrollHeight; y += escenario.clientHeight / 2) {
    escenario.scrollTop = y;
    await espera(80);
  }
  escenario.scrollTop = escenario.scrollHeight;
  await espera(400);
  escenario.scrollTop = inicio;
}

/** Hojas de estilo, fuentes e imágenes cargadas, o poco más de un par de segundos. */
async function listo(otro: Document): Promise<void> {
  const hojas = Array.from(otro.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')).map(
    (l) =>
      new Promise<void>((r) => {
        if (l.sheet) return r();
        l.addEventListener('load', () => r(), { once: true });
        l.addEventListener('error', () => r(), { once: true });
      }),
  );
  const todo = (async () => {
    await Promise.all(hojas);
    await otro.fonts.ready;
    await Promise.all(Array.from(otro.images).map((img) => img.decode().catch(() => undefined)));
  })();
  await Promise.race([todo, espera(2500)]);
}

function espera(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
