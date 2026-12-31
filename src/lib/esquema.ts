/** Datos estructurados para buscadores, generados del mismo menú que se ve en la página. */
import { categorias } from './menu';
import { negocio as n } from './negocio';
export function esquema(sitio: string) {
  return {
    '@context': 'https://schema.org', '@type': 'Restaurant', '@id': `${sitio}#restaurante`, name: n.nombre, slogan: n.lema, url: sitio, image: [`${sitio}og.jpg`], logo: `${sitio}icono-192.png`,
    telephone: n.telefono.marcar, email: n.correo, servesCuisine: ['Italiana', 'Pizza'], currenciesAccepted: 'MXN',
    address: { '@type': 'PostalAddress', streetAddress: `${n.direccion.calle}, ${n.direccion.colonia}`, addressLocality: n.direccion.ciudad, addressRegion: n.direccion.estado, postalCode: n.direccion.cp, addressCountry: 'MX' },
    geo: { '@type': 'GeoCoordinates', latitude: n.mapa.lat, longitude: n.mapa.lng },
    openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: `${n.horario.abre}:00`, closes: `${n.horario.cierra}:00` },
    sameAs: [n.enlaces.instagram, n.enlaces.facebook],
    hasMenu: { '@type': 'Menu', name: 'Menú de Il Forno', url: `${sitio}#menu`, inLanguage: 'es-MX', hasMenuSection: categorias.map((c) => ({ '@type': 'MenuSection', name: c.name, ...(c.note && { description: c.note }), hasMenuItem: c.items.map((p) => ({ '@type': 'MenuItem', name: p.name, ...((p.description || p.ingredients?.length) && { description: p.description ?? p.ingredients!.join(', ') }), offers: p.prices.map((x) => ({ '@type': 'Offer', price: x.amount, priceCurrency: 'MXN', ...(x.label && { name: x.label }) })) })) })) },
  };
}
