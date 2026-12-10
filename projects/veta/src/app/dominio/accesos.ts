/**
 * Los accesos al panel (`accesos/`), para el superadmin. Puro: lo usan el
 * servidor (`vetaRegistrarAcceso`) y el panel.
 */

export type Dispositivo = 'movil' | 'tablet' | 'ordenador';

/** Por el `User-Agent`: lo justo para decir «desde el móvil» o «desde el ordenador». */
export function dispositivoDe(agente: string): Dispositivo {
  if (/iPad|Tablet|Nexus (7|9|10)|SM-T|Kindle|Silk/i.test(agente)) return 'tablet';
  // Un iPad moderno dice ser un Mac; con pantalla táctil no se ve desde aquí.
  if (/Android/i.test(agente) && !/Mobile/i.test(agente)) return 'tablet';
  if (/Mobi|iPhone|iPod|Android/i.test(agente)) return 'movil';
  return 'ordenador';
}

/** `accesos/{id}`. */
export interface Acceso {
  readonly id: string;
  readonly cuando: Date | null;
  readonly uid: string;
  readonly email: string;
  readonly rol: 'estudio' | 'superadmin';
  readonly dispositivo: Dispositivo;
}

/** Accesos por semana (lunes), de la más antigua a la más reciente, para el gráfico. */
export function porSemana(
  accesos: readonly Acceso[],
  semanas: number,
  hoy = new Date(),
): { semana: string; n: number }[] {
  const lunes = (d: Date) => {
    const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
    return x;
  };
  const base = lunes(hoy);
  const salida = Array.from({ length: semanas }, (_, i) => {
    const d = new Date(base);
    d.setUTCDate(d.getUTCDate() - 7 * (semanas - 1 - i));
    return { semana: d.toISOString().slice(0, 10), n: 0 };
  });
  for (const a of accesos) {
    if (!a.cuando) continue;
    const clave = lunes(a.cuando).toISOString().slice(0, 10);
    const hueco = salida.find((s) => s.semana === clave);
    if (hueco) hueco.n += 1;
  }
  return salida;
}
