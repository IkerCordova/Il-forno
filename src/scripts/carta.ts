/** La carta: categorías, búsqueda, filtros y ficha de cada platillo. */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buscarPlatillo, extrasPizza, llano, nombrePrecio, pesos, type Extra, type Opcion } from '../lib/menu';
import fotos from '../data/fotos.json';
import { fotoDe } from '../lib/menu';
import { abrir } from './dialogos';
import { agregar, mensaje, type Renglon } from './pedido';
import { $, $$, copiarFoto, empujar, irA, quieto, reemplazar } from './util';

const refrescar = (() => { let t = 0; return () => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 80); }; })();
const nuevo = <K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', texto = '') => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };

/** En el mensaje conviene distinguir la pizza Bolognesa de la pasta Bolognesa. */
const CLASE: Record<string, string> = { pizzas: 'Pizza', especialidades: 'Pizza', blancas: 'Pizza', pastas: 'Pasta', 'especialidades-pastas': 'Pasta', paninis: 'Panini', ensaladas: 'Ensalada' };
const completo = (n: string, cat: string) => CLASE[cat] && !n.startsWith('Lasagna') ? `${CLASE[cat]} ${n}` : n;

export function iniciarCarta() {
  const carta = $('#menu'); if (!carta) return;
  const tira = $('[data-fichas]')!, tabs = $$<HTMLAnchorElement>('[data-tab]'), paneles = $$('[data-panel]'), marcador = $('[data-marcador]')!, mando = $('[data-mando]')!;
  const campo = $<HTMLInputElement>('input[type=search]', carta)!, aviso = $('[data-resultado]')!, vacio = $('[data-vacio]')!, botones = $$<HTMLButtonElement>('[data-filtro]');
  tira.setAttribute('role', 'tablist');
  tabs.forEach((t) => { t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', `menu-${t.dataset.tab}`); });
  paneles.forEach((p) => { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', `tab-${p.dataset.panel}`); });
  let actual = tabs[0].dataset.tab!;

  const marcar = () => {
    const t = tabs.find((x) => x.dataset.tab === actual)!, filtra = carta.hasAttribute('data-filtrando');
    marcador.style.transform = filtra ? `translateX(${t.offsetLeft}px) scaleX(0)` : `translateX(${t.offsetLeft}px) scaleX(${t.offsetWidth / 100})`;
  };
  const activar = (id: string, mover: 'siempre' | 'si-hace-falta' | 'no' = 'si-hace-falta') => {
    if (!paneles.some((p) => p.dataset.panel === id)) return;
    actual = id; limpiar(false);
    tabs.forEach((t) => { const si = t.dataset.tab === id; t.toggleAttribute('data-activo', si); t.setAttribute('aria-selected', String(si)); t.tabIndex = si ? 0 : -1; if (si) tira.scrollTo({ left: t.offsetLeft - (tira.clientWidth - t.offsetWidth) / 2, behavior: quieto() ? 'auto' : 'smooth' }); });
    paneles.forEach((p) => p.toggleAttribute('data-activo', p.dataset.panel === id)); marcar();
    const panel = paneles.find((p) => p.dataset.panel === id)!;
    if (mover !== 'no') {
      if (!quieto()) panel.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.23,1,0.32,1)' });
      const y = panel.getBoundingClientRect().top + scrollY - mando.offsetHeight - parseFloat(getComputedStyle(mando).top) + 1;
      if (mover === 'siempre' || scrollY > y) irA(y);
    }
    refrescar();
  };
  tabs.forEach((t) => t.addEventListener('click', (e) => { e.preventDefault(); activar(t.dataset.tab!); reemplazar(`#menu-${t.dataset.tab}`); }));
  tira.addEventListener('keydown', (e) => {
    const k = tabs.findIndex((t) => t.dataset.tab === actual), n = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (n === undefined) return;
    e.preventDefault(); const t = tabs[(n + tabs.length) % tabs.length]; activar(t.dataset.tab!); t.focus({ preventScroll: true });
  });
  document.addEventListener('click', (e) => { const a = (e.target as Element).closest<HTMLElement>('[data-sigue]'); if (!a) return; e.preventDefault(); activar(a.dataset.sigue!, 'siempre'); reemplazar(`#menu-${a.dataset.sigue}`); $(`#tab-${a.dataset.sigue}`)?.focus({ preventScroll: true }); });

  // --- Búsqueda y filtros sobre toda la carta
  const renglones = $$('[data-platillo]', carta), activos = new Set<string>();
  function filtrar() {
    const q = llano(campo.value.trim()), palabras = q.split(/\s+/).filter(Boolean), filtra = palabras.length > 0 || activos.size > 0; let n = 0;
    carta!.toggleAttribute('data-filtrando', filtra);
    for (const r of renglones) { const si = !filtra || (palabras.every((w) => r.dataset.texto!.includes(w)) && [...activos].every((f) => r.dataset.tags!.split(' ').includes(f))); r.hidden = !si; if (si) n++; }
    for (const p of paneles) { p.hidden = filtra && !p.querySelector('[data-platillo]:not([hidden])'); $$('.fotos, .lista', p).forEach((l) => { l.hidden = filtra && !l.querySelector('[data-platillo]:not([hidden])'); }); }
    aviso.textContent = filtra && n ? `${n} ${n === 1 ? 'platillo' : 'platillos'} en toda la carta` : ''; vacio.hidden = !(filtra && !n);
    marcar(); refrescar();
  }
  function limpiar(pinta = true) { if (!carta!.hasAttribute('data-filtrando') && !pinta) return; campo.value = ''; activos.clear(); botones.forEach((b) => b.setAttribute('aria-pressed', 'false')); filtrar(); }
  campo.addEventListener('input', filtrar); campo.form!.addEventListener('submit', (e) => { e.preventDefault(); campo.blur(); });
  botones.forEach((b) => b.addEventListener('click', () => { const f = b.dataset.filtro!, si = !activos.has(f); if (si) activos.add(f); else activos.delete(f); b.setAttribute('aria-pressed', String(si)); filtrar(); }));
  $('[data-limpiar]')!.addEventListener('click', () => { limpiar(); campo.focus(); });

  iniciarFicha((cat) => activar(cat, 'no'));

  // --- Enlaces directos: #menu-pastas y #p-margherita
  const porHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('menu-')) activar(h.slice(5), 'siempre');
  };
  activar(actual, 'no'); porHash(); addEventListener('hashchange', porHash);
  addEventListener('resize', marcar); document.fonts?.ready.then(marcar);
}

function iniciarFicha(activar: (cat: string) => void) {
  const d = $<HTMLDialogElement>('#ficha')!, visual = $('[data-visual]')!, forma = $<HTMLFormElement>('[data-forma]')!, ops = $('[data-opciones]')!, salida = $('[data-cantidad]')!;
  let id = '', n = 1, propia = false;
  const tarjetaDe = (x: string) => $<HTMLPictureElement>(`#menu [data-platillo="${x}"] picture`);

  const grupo = (titulo: string, clase: string, ayuda = '') => { const f = nuevo('fieldset'), l = nuevo('legend', '', titulo), c = nuevo('div', clase); f.append(l); if (ayuda) f.append(nuevo('p', 'ayuda', ayuda)); f.append(c); ops.append(f); return { f, c }; };
  const opcion = (tipo: string, name: string, valor: string, texto: string, precio = '', marcada = false) => { const l = nuevo('label', 'op'), i = nuevo('input'); i.type = tipo; i.name = name; i.value = valor; i.checked = marcada; l.append(i, nuevo('span', '', texto)); if (precio) l.append(nuevo('b', '', precio)); return l; };
  const sumas = (padre: Element, extras: Extra[], name: string) => { const c = nuevo('div', 'sumas'); extras.forEach((x, k) => { const l = nuevo('label'), i = nuevo('input'); i.type = 'checkbox'; i.name = name; i.value = String(k); l.append(i, nuevo('span', '', x.label), nuevo('b', '', `+${pesos(x.amount)}`)); c.append(l); }); padre.append(c); };
  const pares = (p: { choices?: Opcion; groups?: Opcion[] }) => [...(p.choices ? [p.choices] : []), ...(p.groups ?? [])];
  const cuantos = (o: Opcion) => /dos/i.test(o.label) ? 2 : 1;

  function leer(): { r: Renglon; falta: HTMLElement | null } {
    const { platillo: p, categoria: c } = buscarPlatillo(id)!, datos = new FormData(forma), precio = p.prices[Number(datos.get('precio') ?? 0)];
    let unitario = precio.amount, falta: HTMLElement | null = null; const detalle: string[] = [], nom = nombrePrecio(p, precio); if (nom) detalle.push(nom);
    pares(p).forEach((o, k) => { const v = datos.getAll(`g${k}`) as string[]; if (v.length) detalle.push(v.join(' y ')); if (v.length < cuantos(o)) falta ??= $(`[data-g="${k}"]`, ops); });
    for (const [name, lista] of [['suma', p.addons ?? []], ['extra', c.extras ? extrasPizza : []]] as const) for (const v of datos.getAll(name)) { const x = lista[Number(v)]; unitario += x.amount; detalle.push(name === 'extra' ? `Extra: ${x.label.replace(', etc.', '')}` : x.label); }
    return { r: { id, nombre: completo(p.name, c.id), detalle, unitario, n }, falta };
  }
  const total = () => { const { r } = leer(); $('[data-total]')!.textContent = pesos(r.unitario * n); salida.textContent = String(n); $<HTMLAnchorElement>('[data-directo]')!.href = mensaje([r]); };

  function llenar(x: string) {
    const { platillo: p, categoria: c } = buscarPlatillo(x)!; id = x; n = 1;
    $('[data-cat]')!.textContent = c.name; $('[data-nombre]')!.textContent = p.name;
    $('[data-desc]')!.textContent = p.description ?? (c.extras || c.id === 'paninis' ? c.note ?? '' : '');
    const ing = $('[data-ing]')!; ing.hidden = !p.ingredients?.length; $('p', ing)!.textContent = p.ingredients?.join(', ') ?? '';
    const pic = tarjetaDe(x), fid = fotoDe(x); visual.replaceChildren(); visual.hidden = false; d.style.width = ''; d.style.height = ''; d.style.gridTemplateColumns = '';
    if (pic) { visual.dataset.tipo = (fotos.fotos as Record<string, { tipo: string }>)[fid].tipo; visual.append(copiarFoto(pic, '(max-width: 760px) 100vw, 36rem')); }
    else if (p.ingredients?.length) { visual.dataset.tipo = 'letra'; visual.append(nuevo('span', '', `${p.ingredients.join(', ')}.`), nuevo('i', 'tricolor')); }
    else { visual.hidden = true; if (matchMedia('(min-width: 761px)').matches) { d.style.width = 'min(34rem, calc(100vw - 4rem))'; d.style.height = 'fit-content'; d.style.gridTemplateColumns = '1fr'; } }
    ops.replaceChildren();
    if (p.prices.length > 1) { const { c: k } = grupo('Tamaño', 'tamanos', p.prices.some((q) => !q.label) ? 'El menú publica dos precios. Pregunta la medida al ordenar.' : ''); p.prices.forEach((q, i) => k.append(opcion('radio', 'precio', String(i), q.label ?? 'Tamaño', pesos(q.amount), i === 0))); }
    pares(p).forEach((o, k) => { const max = cuantos(o), { f, c: caja } = grupo(o.label, 'chips'); f.dataset.g = String(k); f.dataset.max = String(max); o.options.forEach((v) => caja.append(opcion(max > 1 ? 'checkbox' : 'radio', `g${k}`, v, v))); });
    if (p.addons) { const { f, c: caja } = grupo('Agrega', ''); caja.remove(); sumas(f, p.addons, 'suma'); }
    if (c.extras) { const det = nuevo('details'); det.append(nuevo('summary', '', 'Ingredientes extra')); sumas(det, extrasPizza, 'extra'); ops.append(det); }
    total(); d.scrollTop = 0; forma.scrollTop = 0;
  }

  type ConMorfo = Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
  const morfo = (desde: Element | null, hacia: () => Element | null, cambio: () => void) => {
    const doc = document as ConMorfo, visible = desde && desde.getClientRects().length > 0;
    if (!doc.startViewTransition || quieto() || !visible) { cambio(); return; }
    const h = document.documentElement, a = desde as HTMLElement; h.classList.add('con-morfo'); a.style.setProperty('view-transition-name', 'plato'); let b: HTMLElement | null = null;
    doc.startViewTransition(() => { a.style.removeProperty('view-transition-name'); cambio(); b = hacia() as HTMLElement | null; b?.style.setProperty('view-transition-name', 'plato'); })
      .finished.catch(() => {}).finally(() => { b?.style.removeProperty('view-transition-name'); h.classList.remove('con-morfo'); });
  };
  const mostrar = (x: string, origen: Element | null) => { if (!buscarPlatillo(x)) return; morfo(origen, () => $('picture', visual), () => { llenar(x); abrir(d); }); };

  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-ficha]'); if (!b) return; const x = b.dataset.ficha!;
    propia = empujar(`#p-${x}`, { ficha: x }); mostrar(x, b.closest('[data-platillo]')?.querySelector('picture') ?? null);
  });
  d.addEventListener('close', () => { if (propia) { propia = false; history.back(); } else if (location.hash.startsWith('#p-')) reemplazar(location.pathname); });
  addEventListener('popstate', () => { if (d.open) { propia = false; d.close(); } else if (location.hash.startsWith('#p-')) { propia = true; mostrar(location.hash.slice(3), null); } });

  forma.addEventListener('change', (e) => {
    const f = (e.target as Element).closest<HTMLElement>('[data-g]');
    if (f) { f.querySelector('[data-falta]')?.remove(); const max = Number(f.dataset.max); if (max > 1) { const cajas = $$<HTMLInputElement>('input', f), llenas = cajas.filter((i) => i.checked).length >= max; cajas.forEach((i) => { i.disabled = llenas && !i.checked; }); } }
    total();
  });
  $('[data-menos]')!.addEventListener('click', () => { n = Math.max(1, n - 1); total(); }); $('[data-mas]')!.addEventListener('click', () => { n = Math.min(20, n + 1); total(); });
  forma.addEventListener('submit', (e) => {
    e.preventDefault(); const { r, falta } = leer();
    if (falta) { if (!falta.querySelector('[data-falta]')) { const p = nuevo('p', 'ayuda', Number(falta.dataset.max) > 1 ? 'Elige dos para agregarla.' : 'Elige una opción para agregarlo.'); p.dataset.falta = ''; p.setAttribute('role', 'alert'); falta.querySelector('legend')!.after(p); } falta.scrollIntoView({ block: 'center', behavior: quieto() ? 'auto' : 'smooth' }); $<HTMLInputElement>('input:not(:disabled)', falta)?.focus({ preventScroll: true }); return; }
    agregar(r); d.close();
  });

  const h = location.hash; if (h.startsWith('#p-') && buscarPlatillo(h.slice(3))) { activar(buscarPlatillo(h.slice(3))!.categoria.id); mostrar(h.slice(3), null); }
}
