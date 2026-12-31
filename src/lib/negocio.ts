import n from '../data/negocio.json';
export const negocio = n;
export const whatsapp = (texto: string) => `https://wa.me/${n.whatsapp.numero}?text=${encodeURIComponent(texto)}`;
export const saludo = 'Hola, Il Forno. Quiero hacer un pedido.';

/** Estado calculado con la hora de Tepic, no con la del visitante. */
export function abierto(ahora = new Date()) {
  const hora = Number(new Intl.DateTimeFormat('en-US', { timeZone: n.zonaHoraria, hour: 'numeric', hourCycle: 'h23' }).format(ahora));
  const si = hora >= n.horario.abre && hora < n.horario.cierra;
  return { si, texto: si ? 'Abierto, cierra a las 11:00 pm' : hora < n.horario.abre ? 'Cerrado, abre a la 1:00 pm' : 'Cerrado, abre mañana a la 1:00 pm' };
}
