// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import tailwindcss from '@tailwindcss/vite';

// Keystatic local mode writes files with node:fs, which the adapter's workerd dev runtime can't do,
// so `astro dev` runs on plain Node and the Cloudflare adapter only applies to build/preview.
const isDev = process.argv.includes('dev');
// On Cloudflare's builder, fail loudly instead of shipping a localhost canonical or a Keystatic stuck in local mode.
for (const v of ['SITE_URL', 'PUBLIC_KEYSTATIC_REPO', 'PUBLIC_KEYSTATIC_GITHUB_APP_SLUG'])
  if (process.env.WORKERS_CI && !process.env[v]) throw new Error(`Falta ${v} en las variables de build de Cloudflare.`);

// Static by default: every page is prerendered. Only Keystatic's injected routes (/keystatic, /api/keystatic) run on demand.
export default defineConfig({
  // Real URL comes from SITE_URL in Cloudflare's build settings; the fallback only serves local builds and tests.
  site: process.env.SITE_URL ?? 'http://localhost:4321',
  integrations: [react(), keystatic()],
  adapter: isDev ? undefined : cloudflare({
    imageService: 'compile',
    // The Keystatic Reader API reads content with node:fs at build time.
    prerenderEnvironment: 'node',
  }),
  session: false,
  // /inscripcion.html instead of /inscripcion/index.html: Cloudflare serves it at /inscripcion with no trailing-slash redirect.
  build: { format: 'file' },
  vite: { plugins: [tailwindcss()] },
});
