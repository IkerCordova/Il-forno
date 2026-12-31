# Il Forno Pizzería: sitio web

Sitio estático hecho con Astro, TypeScript, Three.js y GSAP. No necesita servidor ni base de datos.

## Usarlo

```bash
npm install
npm run dev
```

```bash
npm run build
```

La carpeta `dist/` es lo que se publica en cualquier hosting estático. Necesita servirse desde la raíz del dominio.

### Demostración en GitHub Pages

```bash
npm run build:demo
```

Compila en `dist-demo/` la versión que vive en `/Il-forno/`. El contenido de esa carpeta va en la rama `gh-pages`. Lleva `noindex` para no aparecer en Google ni competir con el sitio oficial del restaurante.

## Cambiar el menú

Todo sale de un solo archivo: `src/data/menu.json`. La carta, el buscador, los filtros, la ficha de cada platillo, el mensaje de WhatsApp y los datos para Google se generan de ahí.

- **Precio:** cambia `amount`.
- **Platillo nuevo:** copia un bloque de `items` y ponle un `id` único.
- **Foto de un platillo:** pon el archivo en `src/assets/fotos/`, descríbelo en `fotos` dentro de `src/data/fotos.json` y relaciónalo en `menu` dentro del mismo archivo. Sin foto, el platillo aparece en la lista tipográfica.
- **Horario, teléfonos, dirección y enlaces:** `src/data/negocio.json`.

Después de cambiar algo, `npm run build` y se vuelve a publicar.

## Dónde está cada cosa

| Carpeta | Qué hay |
|---|---|
| `src/data` | Menú, negocio, fotos y trazos del logotipo |
| `src/lib` | Funciones que leen esos datos |
| `src/components` | Una pieza por sección |
| `src/scripts/escena.ts` | El horno y la pizza en 3D |
| `src/scripts/portada.ts` | La entrada de tres segundos |
| `src/scripts/carta.ts` | Categorías, búsqueda, filtros y ficha |
| `src/scripts/pedido.ts` | El mensaje de WhatsApp |
| `herramientas` | Iconos y vista previa en un archivo |

## Comportamientos que conviene conocer

- La entrada corre una vez por visita. No corre con "reducir movimiento", con ahorro de datos ni al llegar por un enlace directo a una sección.
- Si el equipo no tiene tarjeta gráfica o memoria suficiente, la portada usa una imagen fija de la misma escena. Con `?3d` en la dirección se fuerza la versión 3D para probarla.
- Cada categoría y cada platillo tienen su enlace: `/#menu-pastas`, `/#p-margherita`. Sirven para códigos QR y publicaciones.
- "Tu pedido" no cobra ni confirma. Arma un mensaje para el WhatsApp del restaurante.
- Las direcciones `/menú`, `/galería` y `/contacto` del sitio anterior llevan a su sección nueva.
