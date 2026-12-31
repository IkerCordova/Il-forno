import { abrir } from './dialogos';
import { $, $$, copiarFoto } from './util';
export function iniciarGaleria() {
  const luz = $<HTMLDialogElement>('#luz'); if (!luz) return;
  const marco = $('[data-luz-marco]')!, pie = $('[data-luz-pie]')!, textos: string[] = JSON.parse($('#fotos-galeria')!.textContent!);
  const fotos = [$<HTMLPictureElement>('[data-mesa] picture')!, ...$$<HTMLPictureElement>('[data-mosaico] picture')]; let i = 0;
  const cerca = (si: boolean, e?: MouseEvent) => {
    const img = $('img', marco)!; marco.toggleAttribute('data-cerca', si);
    if (e && si) { const r = img.getBoundingClientRect(); img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; }
    img.style.transform = si ? 'scale(2.2)' : '';
  };
  const ver = (k: number) => { i = (k + fotos.length) % fotos.length; const c = copiarFoto(fotos[i], '100vw'); const g = c.querySelector('img')!; g.removeAttribute('style'); marco.replaceChildren(c); marco.removeAttribute('data-cerca'); pie.textContent = `${textos[i]}. ${i + 1} de ${fotos.length}`; };
  document.addEventListener('click', (e) => {
    const t = e.target as Element, a = t.closest<HTMLElement>('[data-luz]'), ir = t.closest<HTMLElement>('[data-luz-ir]');
    if (a) { ver(Number(a.dataset.luz)); abrir(luz); } else if (ir) ver(i + Number(ir.dataset.luzIr)); else if (t.closest('[data-luz-marco]')) { if (t instanceof HTMLImageElement) cerca(!marco.hasAttribute('data-cerca'), e); else luz.close(); }
  });
  marco.addEventListener('pointermove', (e) => { if (!marco.hasAttribute('data-cerca')) return; const r = marco.getBoundingClientRect(); $('img', marco)!.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; });
  luz.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') ver(i + 1); if (e.key === 'ArrowLeft') ver(i - 1); });
  let x0: number | null = null; marco.addEventListener('touchstart', (e) => { x0 = marco.hasAttribute('data-cerca') || e.touches.length > 1 ? null : e.touches[0].clientX; }, { passive: true });
  marco.addEventListener('touchend', (e) => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) ver(i + (d < 0 ? 1 : -1)); }, { passive: true });
}
