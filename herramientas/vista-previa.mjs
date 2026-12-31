/**
 * Empaqueta el sitio ya compilado en un solo HTML que se abre sin servidor.
 * Sirve para enseñar el proyecto; lo que se publica es la carpeta dist/.
 * Uso: npm run build && npm run vista-previa
 */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { rolldown } from 'rolldown';

const dist = path.resolve('dist');
const MIME = { '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const guardado = new Map();
async function datos(ruta) {
  if (!guardado.has(ruta)) guardado.set(ruta, `data:${MIME[path.extname(ruta)]};base64,${(await readFile(path.join(dist, ruta))).toString('base64')}`);
  return guardado.get(ruta);
}
async function cambia(texto, patron, f) {
  const p = []; texto.replace(patron, (...a) => { p.push(f(...a)); return ''; });
  const r = await Promise.all(p); return texto.replace(patron, () => r.shift());
}

let html = await readFile(path.join(dist, 'index.html'), 'utf8');

// Estilos y tipografías
html = await cambia(html, /<link rel="stylesheet" href="([^"]+)"[^>]*>/g, async (_, h) => `<style>${await readFile(path.join(dist, h), 'utf8')}</style>`);
html = html.replace(/<link rel="(?:preload|modulepreload|manifest|apple-touch-icon|icon|canonical)"[^>]*>/g, '');
html = await cambia(html, /url\((\/_astro\/[^)]+\.woff2)\)/g, async (_, r) => `url(${await datos(r)})`);

// Una sola medida por foto: la más cercana al ancho útil
const elige = (srcset, meta) => srcset.split(',').map((s) => s.trim().split(/\s+/)).map(([u, w]) => [u, parseInt(w)]).sort((a, b) => Math.abs(a[1] - meta) - Math.abs(b[1] - meta))[0][0];
html = await cambia(html, /<picture[\s\S]*?<\/picture>/g, async (p) => {
  const portada = p.includes('data-fija'), meta = portada ? 1600 : /galeria|1900w/.test(p) ? 1200 : 900;
  let r = await cambia(p, /srcset="([^"]+)"/g, async (_, s) => `srcset="${await datos(elige(s.replace(/&#38;/g, '&'), portada && s.includes('1080w') ? 1080 : meta))}"`);
  r = r.replace(/ sizes="[^"]*"/g, '');
  // El <img> de respaldo reutiliza la misma foto en AVIF
  const avif = /<source[^>]*srcset="([^"]+)"[^>]*>(?![\s\S]*<source)/.exec(r)?.[1];
  return r.replace(/(<img[^>]*?) srcset="[^"]*"/, '$1').replace(/(<img[^>]*? src=")[^"]*"/, `$1${avif}"`).replace(/<source(?![^>]*media)[^>]*>/g, '');
});
html = await cambia(html, /src="(\/logo-[a-z]+\.svg)"/g, async (_, r) => `src="${await datos(r)}"`);

// Código en un solo módulo; las texturas 3D viajan dentro
const entrada = /<script type="module" src="([^"]+)"><\/script>/.exec(html);
const b = await rolldown({ input: path.join(dist, entrada[1]) });
const { output } = await b.generate({ format: 'esm', codeSplitting: false });
const texturas = {};
for (const f of await readdir(path.join(dist, '3d'))) if (f !== 'pizza-m.webp') texturas[`/3d/${f}`] = await datos(`/3d/${f}`);
texturas['/3d/pizza-m.webp'] = texturas['/3d/pizza.webp'];
const puente = `(function(m){var d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,get:d.get,set:function(v){d.set.call(this,m[v]||v)}});})(${JSON.stringify(texturas)});`;
html = html.replace(/\[w\.innerWidth <= 760[\s\S]*?\}\);/, ';').replace(entrada[0], '');
const seguro = (s) => s.replace(/<\/script/g, '<\\/script');
html = html.replace('</body>', () => `<script>${seguro(puente)}</script><script type="module">${seguro(output[0].code)}</script></body>`);

await mkdir('entrega', { recursive: true });
await writeFile('entrega/il-forno-vista-previa.html', html);
console.log(`entrega/il-forno-vista-previa.html  ${(html.length / 1e6).toFixed(1)} MB`, 'rutas sin incrustar:', [...new Set(html.match(/(?:src|srcset|href)="\/[^"#]+"/g) ?? [])]);
