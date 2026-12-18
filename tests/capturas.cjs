// Capturas por sección para revisar el responsive. Con el build servido: npm run capturas [anchos...]  → capturas/
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');

const BASE = process.env.BASE_URL || 'http://localhost:4321';
const anchos = process.argv.slice(2).map(Number).filter(Boolean);
const ANCHOS = anchos.length ? anchos : [390, 768, 980, 1440];
mkdirSync('capturas', { recursive: true });

(async () => {
  const browser = await chromium.launch();
  for (const ancho of ANCHOS) {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: ancho < 800 ? 844 : 900 }, reducedMotion: 'reduce' });
    await ctx.route(/google\.com/, (r) => r.abort());
    const page = await ctx.newPage();
    for (const [ruta, nombre] of [['/', 'inicio'], ['/inscripcion', 'inscripcion']]) {
      await page.goto(BASE + ruta, { waitUntil: 'networkidle' });
      await page.screenshot({ path: `capturas/${ancho}-${nombre}-00-arriba.png` });
      await page.getByRole('button', { name: 'Menú', exact: true }).click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: `capturas/${ancho}-${nombre}-menu.png` });
      await page.keyboard.press('Escape');
      if (ruta !== '/') continue;
      // Sticky header hidden only for the per-section shots, so it never lands on top of a section.
      const oculto = await page.addStyleTag({ content: 'header { visibility: hidden }' });
      const secciones = await page.$$('main > section, footer');
      for (const [i, s] of secciones.entries()) {
        const id = await s.evaluate((e) => e.id || (e.tagName === 'FOOTER' ? 'pie' : e.getAttribute('aria-labelledby')?.replace('-titulo', '')));
        await s.screenshot({ path: `capturas/${ancho}-${nombre}-${String(i + 1).padStart(2, '0')}-${id}.png` });
      }
      await oculto.evaluate((e) => e.remove());
    }
    await ctx.close();
  }
  await browser.close();
})();
