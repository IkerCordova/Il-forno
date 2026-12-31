/**
 * Lista para pedir por WhatsApp. No es un carrito: no cobra ni confirma nada.
 * Solo arma el mensaje que el cliente manda al número real del restaurante.
 */
import { pesos } from '../lib/menu';
import { abierto, saludo, whatsapp } from '../lib/negocio';
import { $, $$ } from './util';

export interface Renglon { id: string; nombre: string; detalle: string[]; unitario: number; n: number }
const LLAVE = 'ilforno-pedido';
const clave = (r: Renglon) => [r.id, ...r.detalle].join('|');
let lista: Renglon[] = [];

const texto = (r: Renglon) => `${r.n} x ${r.nombre}${r.detalle.length ? ` (${r.detalle.join('; ')})` : ''}: ${pesos(r.unitario * r.n)}`;
const suma = (l: Renglon[]) => l.reduce((s, r) => s + r.unitario * r.n, 0);
export function mensaje(l: Renglon[]) {
  if (!l.length) return whatsapp(saludo);
  return whatsapp(['Hola, Il Forno. Quiero hacer este pedido:', '', ...l.map(texto), '', `Suma según el menú del sitio: ${pesos(suma(l))}`, '¿Me confirman el total y el tiempo?'].join('\n'));
}
function guardar() { try { localStorage.setItem(LLAVE, JSON.stringify(lista)); } catch { /* sin almacenamiento */ } pintar(); }

function pintar() {
  const n = lista.reduce((s, r) => s + r.n, 0);
  $$('[data-cuenta]').forEach((c) => { c.hidden = !n; c.textContent = n ? String(n) : ''; if (n) c.setAttribute('aria-label', `${n} en tu pedido`); });
  const caja = $('[data-pedido]'), ul = $('[data-renglones]'); if (!caja || !ul) return;
  caja.hidden = !n; ul.replaceChildren(...lista.map((r, i) => {
    const li = document.createElement('li'); li.className = 'renglon';
    const izq = document.createElement('div'), nom = document.createElement('strong'); nom.textContent = r.nombre; izq.append(nom);
    r.detalle.forEach((d) => { const s = document.createElement('small'); s.textContent = d; izq.append(s); });
    const p = document.createElement('b'); p.textContent = pesos(r.unitario * r.n);
    const c = document.createElement('div'); c.className = 'cambia';
    const boton = (paso: number, voz: string, trazo: string) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.renglon = String(i); b.dataset.paso = String(paso); b.setAttribute('aria-label', `${voz} ${r.nombre}`); b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${trazo}"/></svg>`; return b; };
    const o = document.createElement('output'); o.textContent = String(r.n);
    c.append(boton(-1, 'Quitar', 'M5 12h14'), o, boton(1, 'Agregar', 'M12 5v14M5 12h14')); li.append(izq, p, c); return li;
  }));
  $('[data-suma]')!.textContent = pesos(suma(lista));
  $<HTMLAnchorElement>('[data-enviar]')!.href = mensaje(lista);
  $('[data-enviar-texto]')!.textContent = n ? 'Enviar pedido por WhatsApp' : 'Pedir por WhatsApp';
}

let reloj = 0;
export function agregar(r: Renglon) {
  const ya = lista.find((x) => clave(x) === clave(r)); if (ya) ya.n += r.n; else lista.push(r);
  guardar();
  const b = $('[data-brindis]'); if (!b) return;
  $('[data-brindis-texto]')!.textContent = `${r.nombre} en tu pedido`; b.dataset.ver = ''; clearTimeout(reloj); reloj = window.setTimeout(() => delete b.dataset.ver, 4200);
}

export function iniciarPedido() {
  try { const l = JSON.parse(localStorage.getItem(LLAVE) ?? '[]'); if (Array.isArray(l)) lista = l.filter((r) => r && typeof r.id === 'string' && r.n > 0 && Array.isArray(r.detalle)); } catch { lista = []; }
  $('[data-renglones]')?.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-renglon]'); if (!b) return;
    const i = Number(b.dataset.renglon), paso = b.dataset.paso; lista[i].n += Number(paso); if (lista[i].n < 1) lista.splice(i, 1); guardar();
    ($(`[data-renglon="${i}"][data-paso="${paso}"]`) ?? $('[data-enviar]'))?.focus();
  });
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-brindis] button')) delete $('[data-brindis]')!.dataset.ver; });
  const estado = () => { const { texto: t } = abierto(); $$('[data-estado]').forEach((p) => { p.textContent = t; }); };
  estado(); setInterval(estado, 60000); pintar();
}
