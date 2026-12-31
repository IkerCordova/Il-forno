/** Genera iconos e imagen social a partir del logotipo original y la portada. Uso: node herramientas/iconos.mjs */
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const logo = await readFile('public/logo-claro.svg');
const fondo = '#160d04';
for (const lado of [48, 180, 192, 512]) {
  const l = await sharp(logo, { density: 300 }).resize({ width: Math.round(lado * 0.9) }).png().toBuffer();
  await sharp({ create: { width: lado, height: lado, channels: 3, background: fondo } }).composite([{ input: l, gravity: 'center' }]).png().toFile(`public/icono-${lado}.png`);
}
const portada = await sharp('src/assets/portada/ancha.png').resize(1200, 675).extract({ left: 0, top: 45, width: 1200, height: 630 }).toBuffer();
const l = await sharp(logo, { density: 300 }).resize({ width: 520 }).png().toBuffer();
await sharp(portada).composite([{ input: l, left: 340, top: 62 }]).jpeg({ quality: 86, mozjpeg: true }).toFile('public/og.jpg');
