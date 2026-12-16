// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://isteroid.github.io',
  base: '/ruscolor-site',
  vite: {
    plugins: [tailwindcss()],
  },
});
