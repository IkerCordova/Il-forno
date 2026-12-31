/** Entrada de tres segundos y portada viva. La foto fija siempre está debajo: si algo falla, la página sigue completa. */
import gsap from 'gsap';
import type { Escena } from './escena';
import { DURACION } from './tiempo';
import { $, $$, quieto } from './util';

type Red = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

function soporta3D() {
  const n = navigator as Red;
  if (quieto() || n.connection?.saveData || (n.deviceMemory ?? 8) <= 2) return false;
  // Sin tarjeta gráfica se usa la portada fija. "?3d" la fuerza para poder probarla.
  const forzar = new URLSearchParams(location.search).has('3d');
  return !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !forzar });
}

export function iniciarPortada() {
  const html = document.documentElement, seccion = $('[data-portada]'), canvas = $<HTMLCanvasElement>('#horno');
  if (!seccion || !canvas) return;
  const chico = matchMedia('(max-width: 860px), (pointer: coarse)').matches;
  let escena: Escena | null = null, enIntro = html.classList.contains('con-intro');
  let tl: gsap.core.Timeline | null = null, ultimaPose = '', lentos = 0, cuadros = 0, vivaHasta = Infinity;
  const punta = { x: 0, y: 0 };

  const cargar = async (turno?: () => Promise<unknown> | void) => {
    if (!soporta3D()) return null;
    try { const { crearEscena } = await import('./escena'); return await crearEscena(canvas, import.meta.env.BASE_URL, turno); }
    catch { return null; }
  };

  // Un solo reloj: el ticker de GSAP mueve la intro, el scroll y la escena
  const cuadro = (tiempo: number, delta: number) => {
    if (!escena || document.hidden) return;
    const avance = scrollY / innerHeight; if (avance > 1.02 && !enIntro) return;
    const e = escena.estado;
    e.reloj = tiempo; e.scroll += (avance - e.scroll) * 0.14; e.px += (punta.x - e.px) * 0.06; e.py += (punta.y - e.py) * 0.06;
    if (!enIntro) {
      const quiere = tiempo < vivaHasta ? 1 : 0; e.vida += (quiere - e.vida) * 0.03;
      const clave = [e.scroll, e.px, e.py].map((x) => x.toFixed(4)).join();
      if (e.vida < 0.01 && clave === ultimaPose) return; // nada se mueve: no se dibuja
      ultimaPose = clave;
    }
    escena.pose();
    cuadros++; if (delta > 34) lentos++;
    if (cuadros === 24) { if (lentos > 12 && !escena.aligerar()) vivaHasta = 0; cuadros = lentos = 0; }
  };
  const encender = (s: Escena) => {
    escena = s; gsap.ticker.add(cuadro);
    let espera = 0; addEventListener('resize', () => { clearTimeout(espera); espera = window.setTimeout(() => { s.medir(); s.pose(); }, 120); });
    if (!chico) addEventListener('pointermove', (ev) => { punta.x = (ev.clientX / innerWidth) * 2 - 1; punta.y = (ev.clientY / innerHeight) * 2 - 1; }, { passive: true });
  };
  const vivir = () => { if (chico) vivaHasta = gsap.ticker.time + 7; };

  if (!enIntro) {
    gsap.ticker.lagSmoothing(0);
    const arranca = () => cargar().then((s) => { if (!s) return; s.estado.t = DURACION; s.estado.scroll = scrollY / innerHeight; s.pose(); encender(s); vivir(); canvas.dataset.lista = ''; });
    if ('requestIdleCallback' in window) requestIdleCallback(arranca, { timeout: 1500 }); else setTimeout(arranca, 300);
    return;
  }

  // --- Entrada
  (window as unknown as { introLista: boolean }).introLista = true;
  try { sessionStorage.setItem('ilforno-intro', '1'); } catch { /* modo privado */ }
  const intro = $('[data-intro]')!, logo = $('[data-logo-intro]')!, marca = $('[data-logo-nav] img')!, saltar = $('[data-saltar]')!, nav = $('[data-nav]')!, barra = $('.barra-movil');
  const textos = $$('h1 span, .bajada, .acciones', seccion), lados = $$('[data-esquina]', seccion);
  let salto = false;

  const terminar = () => {
    if (!enIntro) return; enIntro = false; gsap.ticker.lagSmoothing(0);
    if (escena) { escena.estado.t = DURACION; escena.estado.vida = 1; }
    html.classList.remove('con-intro'); gsap.set([nav, marca, barra, $('[data-texto]'), ...lados, ...textos].filter(Boolean), { clearProps: 'all' });
    ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((t) => removeEventListener(t, omitir)); vivir();
    dispatchEvent(new Event('ilforno:entrada'));
  };
  const omitir = () => { salto = true; if (tl) tl.timeScale(6); };
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((t) => addEventListener(t, omitir, { passive: true }));

  const reproducir = () => {
    // El titular ya se pintó debajo de la entrada; se guarda para revelarlo al final
    gsap.set([$('[data-texto]'), ...lados], { visibility: 'hidden' });
    setTimeout(() => tl?.progress(1), 4600); // tope para equipos lentos
    const plumas = $$<SVGPathElement>('.pluma', logo), dur = [0.17, 0.05, 0.13, 0.13, 0.1, 0.08, 0.16], reloj = { t: 0 };
    tl = gsap.timeline({ onComplete: terminar, defaults: { ease: 'none' } });
    tl.to(reloj, { t: DURACION, duration: DURACION, onUpdate() { if (escena) escena.estado.t = reloj.t; } }, 0);
    tl.to('.brasa', { opacity: 0, duration: escena ? 0.35 : 0.9, ease: 'power1.inOut' }, escena ? 0 : 1.9);
    if (!escena) tl.fromTo('[data-fija] img', { scale: 1.18, transformOrigin: '50% 100%' }, { scale: 1, duration: 1.6, ease: 'power3.out', clearProps: 'transform' }, 1.9);
    tl.to('.velo', { opacity: 1, duration: 0.45 }, 1.0);
    let a = 1.2; plumas.forEach((p, i) => { tl!.to(p, { strokeDashoffset: 0, duration: dur[i], ease: 'sine.inOut' }, a); a += dur[i] * 0.94; });
    tl.fromTo(logo, { '--abre': 0 }, { '--abre': 1, duration: 0.55, ease: 'power3.out' }, 1.95);
    tl.to($$('.palabra', logo), { opacity: 1, duration: 0.3 }, 2.08);
    tl.to('.velo', { opacity: 0, duration: 0.55 }, 2.7);
    tl.add(() => {
      gsap.set([nav, barra].filter(Boolean), { visibility: 'visible' }); gsap.set(marca, { opacity: 0 }); gsap.from($$('.lado, .abrir, .llamar', nav), { opacity: 0, duration: 0.5 });
      const o = logo.getBoundingClientRect(), d = marca.getBoundingClientRect();
      gsap.to(logo, { x: d.left + d.width / 2 - (o.left + o.width / 2), y: d.top + d.height / 2 - (o.top + o.height / 2), scale: d.width / o.width, duration: salto ? 0.15 : 0.64, ease: 'power3.inOut' });
    }, 2.66);
    tl.set($('[data-texto]'), { visibility: 'visible' }, 2.85).set(lados, { visibility: 'visible' }, 2.85);
    tl.fromTo(textos, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.07, ease: 'power3.out' }, 3.04);
    tl.fromTo(lados, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 3.3);
    tl.to(saltar, { opacity: 0, duration: 0.2 }, 2.7);
    tl.set({}, {}, 3.7);
    if (salto) tl.timeScale(6);
  };

  // La espera cuenta desde que se abrió la página: en una red lenta la entrada corre con la foto fija
  const espera = Math.max(250, 2400 - performance.now());
  const limite = new Promise<null>((r) => { const v = setInterval(() => { if (salto) { clearInterval(v); r(null); } }, 60); setTimeout(() => { clearInterval(v); r(null); }, espera); });
  let tarde = false; const alTerminar = new Promise((r) => addEventListener('ilforno:entrada', r, { once: true }));
  const carga = cargar(() => (tarde ? alTerminar : undefined));
  Promise.race([carga, limite]).then((s) => {
    if (s) { s.estado.t = 0; s.pose(); canvas.style.transition = 'none'; canvas.dataset.lista = ''; encender(s); }
    else { tarde = true; carga.then((s2) => { // llegó después: entra suave, ya con la portada puesta
      if (!s2) return; const entra = () => { s2.estado.t = DURACION; s2.pose(); encender(s2); canvas.dataset.lista = ''; };
      if (enIntro) addEventListener('ilforno:entrada', entra, { once: true }); else entra();
    }); }
    reproducir();
  });
}
