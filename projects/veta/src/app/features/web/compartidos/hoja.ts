/**
 * Los estilos de las páginas de Veta en la web de la boda (confirmar, activar,
 * respuestas): los mismos que el formulario de Nupcialis, para que el invitado
 * no note que es otra pantalla. Primero móvil: todo esto se abre desde un QR
 * o desde WhatsApp.
 */
export const HOJA = `
  :host {
    display: block;
    min-block-size: 100dvh;
    background: var(--np-marca-background, var(--np-surface-canvas));
    color: var(--np-marca-text, var(--np-surface-text));
  }
  .vh {
    inline-size: min(36rem, 100%);
    margin-inline: auto;
    padding: var(--np-space-6) var(--np-space-4) var(--np-space-8);
  }
  .vh__antetitulo {
    margin: 0;
    color: var(--np-marca-accent, var(--np-surface-text-muted));
    font-size: var(--np-text-sm);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  h1 {
    margin: var(--np-space-2) 0 var(--np-space-4);
    font-family: var(--np-marca-titulos, inherit);
    font-size: var(--np-text-2xl);
    font-weight: var(--np-weight-semibold);
  }
  h2 {
    margin: 0 0 var(--np-space-3);
    font-family: var(--np-marca-titulos, inherit);
    font-size: var(--np-text-lg);
    font-weight: var(--np-weight-semibold);
  }
  p {
    margin: 0 0 var(--np-space-4);
  }
  .vh__ayuda {
    font-size: var(--np-text-sm);
    opacity: 0.8;
  }
  .vh__aviso {
    display: flex;
    align-items: flex-start;
    gap: var(--np-space-3);
    margin-block-end: var(--np-space-4);
    padding: var(--np-space-3) var(--np-space-4);
    border-radius: var(--np-radius-md);
    background: var(--np-info-bg);
    color: var(--np-info-fg);
  }
  .vh__aviso np-icon {
    flex: none;
  }
  .vh__aviso p {
    margin: 0;
    font-size: var(--np-text-sm);
  }
  .vh__aviso--si {
    background: var(--np-confirmed-bg);
    color: var(--np-confirmed-fg);
  }
  .vh__aviso--mal {
    background: var(--np-declined-bg);
    color: var(--np-declined-fg);
  }
  .vh__aviso--ojo {
    background: var(--np-pending-bg, var(--np-info-bg));
    color: var(--np-pending-fg, var(--np-info-fg));
  }
  .vh__boton {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--np-space-2);
    min-block-size: var(--np-tap-target);
    padding-inline: var(--np-space-4);
    border: 0;
    border-radius: var(--np-radius-md);
    background: var(--np-marca-primary, var(--np-surface-text));
    color: var(--np-marca-background, var(--np-surface-canvas));
    font: inherit;
    font-weight: var(--np-weight-medium);
    text-decoration: none;
    cursor: pointer;
  }
  .vh__boton:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .vh__boton--suave {
    border: 1px solid currentColor;
    background: transparent;
    color: inherit;
  }
  .vh__acciones {
    display: flex;
    flex-wrap: wrap;
    gap: var(--np-space-2);
    margin-block-end: var(--np-space-5);
  }
  .vh__bloque {
    margin-block: var(--np-space-6);
  }
`;
