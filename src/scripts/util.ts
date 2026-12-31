export const $ = <T extends Element = HTMLElement>(s: string, en: ParentNode = document) => en.querySelector<T>(s);
export const $$ = <T extends Element = HTMLElement>(s: string, en: ParentNode = document) => [...en.querySelectorAll<T>(s)];
export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** El historial puede estar bloqueado en vistas incrustadas: nunca debe impedir abrir un platillo. */
export const empujar = (hash: string, estado: unknown = null) => { try { history.pushState(estado, '', hash); return true; } catch { return false; } };
export const reemplazar = (hash: string) => { try { history.replaceState(null, '', hash); } catch { /* vista incrustada */ } };

/** Scroll único: Lenis en escritorio, nativo en el resto. Se registra desde movimiento.ts. */
type Suave = { scrollTo(y: number): void; stop(): void; start(): void };
let suave: Suave | null = null;
export const usarSuave = (l: Suave) => { suave = l; };
export const irA = (y: number) => suave ? suave.scrollTo(y) : scrollTo({ top: y, behavior: quieto() ? 'auto' : 'smooth' });
export const pausarScroll = (si: boolean) => si ? suave?.stop() : suave?.start();
/** Copia una foto que ya está en la página y le pide al navegador el tamaño que toca. */
export function copiarFoto(p: HTMLPictureElement, sizes: string) {
  const c = p.cloneNode(true) as HTMLPictureElement;
  c.removeAttribute('style'); c.querySelectorAll('source').forEach((s) => { s.sizes = sizes; });
  const i = c.querySelector('img')!; i.sizes = sizes; i.loading = 'eager'; i.style.transform = ''; return c;
}
