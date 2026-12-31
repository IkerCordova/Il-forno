/** Única puerta a los datos del menú. Precios e ingredientes viven solo en src/data/menu.json. */
import datos from '../data/menu.json';
import fotos from '../data/fotos.json';

export interface Precio { label: string | null; amount: number }
export interface Opcion { label: string; options: string[] }
export interface Extra { label: string; amount: number }
export interface Platillo {
  id: string; name: string; description?: string; ingredients?: string[]; prices: Precio[];
  choices?: Opcion; groups?: Opcion[]; addons?: Extra[]; hot?: boolean;
}
export interface Categoria { id: string; name: string; short?: string; note?: string; extras?: 'pizza'; items: Platillo[] }

export const categorias = datos.categories as Categoria[];
export const extrasPizza = datos.extras.pizza as Extra[];
export const actualizado = datos.sourceUpdated;

export const pesos = (n: number) => `$${n.toLocaleString('es-MX')}`;
export const fotoDe = (id: string) => (fotos.menu as Record<string, string>)[id];
export const desde = (p: Platillo) => Math.min(...p.prices.map((x) => x.amount));

/** Dos precios sin tamaño publicado: se muestran tal cual, sin inventar la medida. */
export const nombrePrecio = (p: Platillo, x: Precio) => x.label ?? (p.prices.length > 1 ? `Tamaño de ${pesos(x.amount)}` : '');

const CARNE = /jam[oó]n|pepperoni|salchicha|tocino|salami|chorizo|chilorio|carne|arrachera|pollo|bolo[gñ]n?esa/i;
const MAR = /camar[oó]n|salm[oó]n|at[uú]n|anchoa/i;
const CHILE = /chile|picante|arrabiata/i;
const POLLO = /pollo/i;
const SIN_FILTRO = ['bebidas', 'pizza-dulce'];

export const filtros = [
  { id: 'sin-carne', nombre: 'Sin carne' },
  { id: 'mariscos', nombre: 'Con mariscos' },
  { id: 'chile', nombre: 'Con chile' },
  { id: 'pollo', nombre: 'Con pollo' },
] as const;

/** Etiquetas calculadas a partir de los ingredientes publicados. */
export function etiquetas(p: Platillo, cat: string): string[] {
  if (SIN_FILTRO.includes(cat)) return [];
  const base = [p.name, p.description ?? '', ...(p.ingredients ?? [])].join(' ');
  const elegir = (p.choices?.options ?? []).join(' ');
  const t: string[] = [];
  // El aderezo césar suele llevar anchoa: no se promete "sin carne".
  const dudoso = /césar/i.test((p.ingredients ?? []).join(' ')) || p.id === 'lasagna-bolognese';
  if (!CARNE.test(base) && !MAR.test(base) && !CARNE.test(elegir) && !dudoso) t.push('sin-carne');
  if (MAR.test(base)) t.push('mariscos');
  if (CHILE.test(base)) t.push('chile');
  if (POLLO.test(base) || p.addons?.some((a) => POLLO.test(a.label))) t.push('pollo');
  return t;
}

export const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const textoBusqueda = (p: Platillo, c: Categoria) => llano([p.name, p.description ?? '', ...(p.ingredients ?? []), ...(p.choices?.options ?? []), ...(p.groups?.flatMap((g) => g.options) ?? []), c.name].join(' '));

export const buscarPlatillo = (id: string) => {
  for (const c of categorias) { const p = c.items.find((i) => i.id === id); if (p) return { platillo: p, categoria: c }; }
  return undefined;
};
