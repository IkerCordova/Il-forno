/** Movimiento ligado al scroll. Con "menos movimiento" nada de esto corre y la página queda completa. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { $, $$, empujar, irA, limitar, quieto, usarSuave } from './util';

export function iniciarMovimiento() {
  gsap.registerPlugin(ScrollTrigger);
  const nav = $('[data-nav]'), portada = $('[data-portada]');
  const solida = () => nav?.toggleAttribute('data-solido', !portada || scrollY > innerHeight * 0.86 - 70); solida(); addEventListener('scroll', solida, { passive: true });
  // La portada queda fija debajo de la carta: si el foco vuelve a ella, se muestra
  portada?.addEventListener('focusin', () => { if (scrollY > innerHeight * 0.4) scrollTo({ top: 0 }); });
  // Anclas internas
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'); if (!a || e.defaultPrevented) return; const id = a.hash.slice(1), d = id && document.getElementById(id); if (!d) return;
    e.preventDefault(); const pista = id === 'inicio' ? 0 : d.getBoundingClientRect().top + scrollY - (id === 'conoce' ? 0 : (nav?.offsetHeight ?? 0) - 1); irA(pista); empujar(a.hash);
    d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true });
  });
  const mapa = $<HTMLIFrameElement>('[data-mapa]'); if (mapa) new IntersectionObserver(([x], o) => { if (x.isIntersecting) { mapa.src = mapa.dataset.src!; o.disconnect(); } }, { rootMargin: '500px' }).observe(mapa);
  if (quieto()) return;

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const l = new Lenis({ lerp: 0.12, wheelMultiplier: 1 }); l.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => l.raf(t * 1000));
    usarSuave({ scrollTo: (y) => l.scrollTo(y, { duration: 1.1, force: true }), stop: () => l.stop(), start: () => l.start() });
  }

  const texto = $('[data-texto]');
  if (texto) gsap.to(texto, { yPercent: -38, opacity: 0, ease: 'none', scrollTrigger: { start: 0, end: () => innerHeight * 0.62, scrub: true } });
  const esquinas = $$('[data-esquina]'); if (esquinas.length) gsap.to(esquinas, { opacity: 0, ease: 'none', scrollTrigger: { start: 0, end: () => innerHeight * 0.25, scrub: true } });

  const rotulo = $('[data-rotulo]');
  if (rotulo) gsap.fromTo(rotulo, { '--abre': 0 }, { '--abre': 1, ease: 'power2.out', scrollTrigger: { trigger: '#menu', start: 'top 92%', end: 'top 30%', scrub: true } });
  $$('.gira img').forEach((i) => gsap.fromTo(i, { rotation: -15 }, { rotation: 15, ease: 'none', scrollTrigger: { trigger: i.closest('.imagen'), start: 'top bottom', end: 'bottom top', scrub: true } }));

  const fila = $('[data-cinta-fila]');
  if (fila) gsap.to(fila, { x: () => -Math.max(0, fila.scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: fila, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });

  // La boca del horno se abre hasta llenar la pantalla
  const pista = $('[data-horno-pista]'), arco = $('[data-arco]');
  if (pista && arco) {
    pista.dataset.viva = ''; const [a, b, c] = $$('h2 span', pista), sobre = $('[data-horno-texto]')!;
    const pinta = (p: number) => {
      const alto = matchMedia('(max-aspect-ratio: 1/1), (max-width: 860px)').matches, abre = gsap.parseEase('power2.inOut')(limitar((p - 0.06) / 0.62)), t0 = alto ? 41 : 20, l0 = alto ? 9 : 35;
      const l = l0 * (1 - abre), t = t0 * (1 - abre), sale = limitar((p - 0.1) / 0.28), entra = limitar((p - 0.64) / 0.16);
      arco.style.setProperty('--l', `${l}%`); arco.style.setProperty('--t', `${t}%`); arco.style.setProperty('--r', `${((100 - 2 * l) / 2) * (1 - abre * abre)}vw`); arco.style.setProperty('--z', String(1.22 - 0.22 * abre)); arco.style.setProperty('--v', String(entra));
      for (const [e, x] of [[a, alto ? 0 : -40], [b, 0], [c, alto ? 0 : 40]] as const) { e.style.transform = `translate(${x * sale}%, ${alto || e === b ? -40 * sale : 0}%)`; e.style.opacity = String(1 - sale); }
      sobre.style.opacity = String(entra); sobre.style.transform = `translateY(${(1 - entra) * 28}px)`;
    };
    pinta(0); ScrollTrigger.create({ trigger: pista, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => pinta(s.progress), onRefresh: (s) => pinta(s.progress) });
  }
  $$('[data-deriva] img').forEach((i) => gsap.fromTo(i, { '--y': '-5%' }, { '--y': '5%', ease: 'none', scrollTrigger: { trigger: i, start: 'top bottom', end: 'bottom top', scrub: true } }));
  const mesa = $('[data-mesa]'); if (mesa && mesa.scrollWidth > mesa.clientWidth) {
    const paseo = gsap.fromTo(mesa, { scrollLeft: 0 }, { scrollLeft: () => (mesa.scrollWidth - mesa.clientWidth) * 0.42, ease: 'none', scrollTrigger: { trigger: mesa, start: 'top 85%', end: 'top 15%', scrub: true, onLeave: (s) => s.kill() } });
    // En cuanto alguien toca la foto, el recorrido es suyo
    ['pointerdown', 'touchstart', 'keydown'].forEach((t) => mesa.addEventListener(t, () => { paseo.scrollTrigger?.kill(); paseo.kill(); }, { once: true, passive: true }));
  }
}
