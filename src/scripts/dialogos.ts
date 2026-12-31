import { $, $$, pausarScroll } from './util';
export function abrir(d: HTMLDialogElement) { if (!d.open) d.showModal(); pausarScroll(true); }
export function iniciarDialogos() {
  document.addEventListener('click', (e) => {
    const t = e.target as Element;
    const a = t.closest<HTMLElement>('[data-abre]'); if (a) { const d = $<HTMLDialogElement>(`#${a.dataset.abre}`); if (d) abrir(d); return; }
    const c = t.closest('[data-cierra]'); if (c) { c.closest('dialog')?.close(); return; }
    if (t instanceof HTMLDialogElement) { const r = t.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) t.close(); }
  });
  $$<HTMLDialogElement>('dialog').forEach((d) => { d.setAttribute('data-lenis-prevent', ''); d.addEventListener('close', () => { if (!$('dialog[open]')) pausarScroll(false); }); });
}
