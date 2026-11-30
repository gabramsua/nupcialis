/**
 * De cualquier formato de fuente a WOFF2 (REQUISITOS de Veta §6.4).
 *
 * - TTF y OTF (`sfnt`): se comprimen con `wawoff2`, el compresor de Google
 *   compilado a WebAssembly. Sin binarios nativos que instalar.
 * - WOFF: es `sfnt` con cada tabla comprimida con zlib. Se descomprime aquí (el
 *   formato cabe en treinta líneas) y se recomprime a WOFF2.
 * - WOFF2: se deja tal cual.
 *
 * Lo que no tenga la firma de ninguno se rechaza: el nombre del fichero no
 * cuenta, cuenta lo que hay dentro.
 */

import { inflateSync } from 'node:zlib';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const wawoff2 = require('wawoff2') as { compress(sfnt: Uint8Array): Promise<Uint8Array> };

export type FormatoFuente = 'ttf' | 'otf' | 'woff' | 'woff2';

export function formatoDe(datos: Buffer): FormatoFuente | null {
  if (datos.length < 12) return null;
  const firma = datos.readUInt32BE(0);
  if (firma === 0x00010000 || firma === 0x74727565) return 'ttf'; // 1.0 o 'true'
  if (firma === 0x4f54544f) return 'otf'; // 'OTTO'
  if (firma === 0x774f4646) return 'woff'; // 'wOFF'
  if (firma === 0x774f4632) return 'woff2'; // 'wOF2'
  return null;
}

export async function aWoff2(datos: Buffer): Promise<Buffer> {
  const formato = formatoDe(datos);
  switch (formato) {
    case 'woff2':
      return datos;
    case 'ttf':
    case 'otf':
      return Buffer.from(await wawoff2.compress(datos));
    case 'woff':
      return Buffer.from(await wawoff2.compress(woffASfnt(datos)));
    default:
      throw new Error('No es una fuente');
  }
}

/** WOFF 1.0 → sfnt. https://www.w3.org/TR/WOFF/ */
export function woffASfnt(woff: Buffer): Buffer {
  const sabor = woff.readUInt32BE(4);
  const numTablas = woff.readUInt16BE(12);
  const tablas: { etiqueta: number; suma: number; datos: Buffer }[] = [];
  for (let i = 0; i < numTablas; i++) {
    const e = 44 + i * 20;
    const etiqueta = woff.readUInt32BE(e);
    const desde = woff.readUInt32BE(e + 4);
    const largoComprimido = woff.readUInt32BE(e + 8);
    const largo = woff.readUInt32BE(e + 12);
    const suma = woff.readUInt32BE(e + 16);
    const crudo = woff.subarray(desde, desde + largoComprimido);
    const datos = largoComprimido < largo ? inflateSync(crudo) : Buffer.from(crudo);
    if (datos.length !== largo) throw new Error('Tabla WOFF rota');
    tablas.push({ etiqueta, suma, datos });
  }

  // Cabecera sfnt: los campos de búsqueda binaria se calculan, no vienen en el WOFF.
  const potencia = 2 ** Math.floor(Math.log2(numTablas));
  const cabecera = Buffer.alloc(12 + numTablas * 16);
  cabecera.writeUInt32BE(sabor, 0);
  cabecera.writeUInt16BE(numTablas, 4);
  cabecera.writeUInt16BE(potencia * 16, 6);
  cabecera.writeUInt16BE(Math.log2(potencia), 8);
  cabecera.writeUInt16BE(numTablas * 16 - potencia * 16, 10);

  let desplazamiento = cabecera.length;
  const cuerpos: Buffer[] = [];
  tablas.forEach((t, i) => {
    const e = 12 + i * 16;
    cabecera.writeUInt32BE(t.etiqueta, e);
    cabecera.writeUInt32BE(t.suma, e + 4);
    cabecera.writeUInt32BE(desplazamiento, e + 8);
    cabecera.writeUInt32BE(t.datos.length, e + 12);
    const relleno = (4 - (t.datos.length % 4)) % 4;
    cuerpos.push(t.datos, Buffer.alloc(relleno));
    desplazamiento += t.datos.length + relleno;
  });
  return Buffer.concat([cabecera, ...cuerpos]);
}
