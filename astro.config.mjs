import { defineConfig } from 'astro/config';

// Sin variables compila para el dominio del restaurante. `npm run build:demo` compila la versión de GitHub Pages.
const site = process.env.SITIO ?? 'https://www.ilfornopizzeriatepic.com';
const base = process.env.BASE ?? '/';

export default defineConfig({
  site,
  base,
  devToolbar: { enabled: false },
  // Direcciones del sitio anterior: siguen funcionando y llevan a su sección nueva
  redirects: { '/menú': `${base}#menu`, '/galería': `${base}#galeria`, '/contacto': `${base}#ubicacion` },
});
