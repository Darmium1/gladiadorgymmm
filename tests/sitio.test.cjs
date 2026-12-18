// E2E del sitio construido. Correr con el build servido (npm run build && npx astro preview) y: npm run test:e2e
// shortcut: usa el Playwright global del entorno (sin @playwright/test en el proyecto); si se suma CI, instalarlo como devDependency.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:4321';
const WA_GYM = '5493764690178';
const WA_LUCERO = '5493764106447';
const ALIAS = 'mauricio.maidana.mm';
const WA_JUMP = '5493764149132';
// WhatsApp de cada clase: la de su profe, o el general si no tiene.
const WA_CLASE = { 'Funcional Adultos': WA_LUCERO, 'Funcional Kids': WA_LUCERO, 'Cardio Jump': WA_JUMP, 'Gladiador Fusión': WA_GYM };
const ANCHOS = [390, 1440];

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

async function abrir(ruta, ancho, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: ancho < 800 ? 844 : 900 }, reducedMotion: opts.motion ?? 'reduce', ...opts.ctx });
  // The map embed is a third party; keep it out of the tests (and out of console errors).
  await ctx.route(/google\.com/, (r) => r.abort());
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/google|ERR_FAILED/.test(m.text()) && errores.push(m.text()));
  await page.goto(BASE + ruta, { waitUntil: 'networkidle' });
  return { ctx, page, errores };
}

const waNumero = (href) => new URL(href).pathname.slice(1);

for (const ancho of ANCHOS) {
  test(`${ancho}px · links internos y externos válidos, sin overflow ni errores`, async () => {
    for (const ruta of ['/', '/inscripcion']) {
      const { ctx, page, errores } = await abrir(ruta, ancho);
      const links = await page.$$eval('a[href]', (as) => as.map((a) => ({ href: a.getAttribute('href'), abs: a.href, target: a.target, rel: a.rel, nombre: (a.getAttribute('aria-label') || a.textContent).trim() })));
      assert.ok(links.length > 5, 'hay links');
      for (const l of links) {
        assert.ok(l.nombre, `link sin nombre: ${l.href}`);
        const u = new URL(l.abs);
        if (u.origin === new URL(BASE).origin) {
          if (u.hash) {
            const res = await ctx.request.get(u.origin + u.pathname);
            assert.equal(res.status(), 200, l.href);
            const html = await res.text();
            assert.ok(html.includes(`id="${u.hash.slice(1)}"`), `ancla inexistente: ${l.href}`);
          } else {
            assert.equal((await ctx.request.get(l.abs, { maxRedirects: 0 })).status(), 200, `${l.href} (sin redirect)`);
          }
        } else {
          assert.match(u.hostname, /^(wa\.me|www\.instagram\.com|maps\.app\.goo\.gl)$/, `dominio externo inesperado: ${l.abs}`);
          assert.equal(l.target, '_blank', l.abs);
          assert.match(l.rel, /noopener/, l.abs);
        }
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 0, `overflow horizontal de ${overflow}px en ${ruta}`);
      assert.deepEqual(errores, [], `errores de consola en ${ruta}`);
      await ctx.close();
    }
  });

  test(`${ancho}px · cada WhatsApp apunta al número correcto`, async () => {
    const { ctx, page } = await abrir('/', ancho);
    const was = await page.$$eval('a[href*="wa.me"]', (as) => as.map((a) => ({ href: a.href, clase: a.closest('#clases li:has(h3)')?.querySelector('h3').textContent.trim() })));
    assert.ok(was.length >= 7, `pocos links de WhatsApp: ${was.length}`);
    for (const w of was) assert.equal(waNumero(w.href), w.clase ? WA_CLASE[w.clase] : WA_GYM, `${w.clase ?? 'general'}: ${w.href}`);
    const clases = was.filter((w) => w.clase);
    assert.deepEqual(clases.map((w) => w.clase), Object.keys(WA_CLASE), 'una consulta por clase');
    for (const w of clases) assert.match(new URL(w.href).searchParams.get('text'), new RegExp(w.clase));
    await ctx.close();
  });

  test(`${ancho}px · botones y links: nombre accesible y área táctil`, async () => {
    for (const ruta of ['/', '/inscripcion']) {
      const { ctx, page } = await abrir(ruta, ancho);
      const chicos = await page.$$eval('a, button, summary, input, select', (els) =>
        els.filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden' && (r.height < 24 || r.width < 24) && !e.closest('[aria-hidden]') && e.type !== 'radio' && !e.classList.contains('sr-only'); })
          .map((e) => `${e.tagName} ${e.textContent.trim().slice(0, 30)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
      assert.deepEqual(chicos, [], `targets < 24px en ${ruta}`);
      const sinNombre = await page.$$eval('button', (bs) => bs.filter((b) => !(b.getAttribute('aria-label') || b.textContent.trim())).length);
      assert.equal(sinNombre, 0);
      await ctx.close();
    }
  });

  test(`${ancho}px · navegación: anclas, FAQ, WhatsApp flotante`, async () => {
    const { ctx, page } = await abrir('/', ancho);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('rel')), 'home', 'primer Tab va a la marca');
    assert.equal(await page.locator('text=Saltar al contenido').count(), 0, 'sin skip link');

    if (ancho >= 1024) {
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Horarios' }).click();
      await page.waitForFunction(() => location.hash === '#horarios');
      const top = await page.locator('#horarios').evaluate((e) => e.getBoundingClientRect().top);
      assert.ok(Math.abs(top) < 40, `#horarios no quedó arriba (${top})`);
    } else {
      assert.equal(await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Horarios' }).isVisible(), false, 'nav de anclas oculto en mobile');
    }

    const faq = page.locator('#preguntas details').first();
    await faq.locator('summary').click();
    assert.equal(await faq.getAttribute('open'), '');
    assert.ok(await faq.locator('p').isVisible());

    const flotante = page.locator('[data-wa-flotante]');
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(150);
    assert.equal(await flotante.isVisible(), false, 'flotante oculto sobre el hero');
    await page.evaluate(() => scrollTo(0, innerHeight * 2));
    await page.waitForTimeout(400);
    assert.ok(await flotante.isVisible(), 'flotante visible al bajar');

    await page.getByRole('link', { name: 'Inscribite', exact: true }).click();
    await page.waitForURL(/\/inscripcion$/);
    assert.ok(await page.locator('[data-wa-flotante]').isVisible(), 'flotante visible en /inscripcion');
    assert.equal(await page.getByRole('link', { name: 'Inscribite', exact: true }).getAttribute('aria-current'), 'page');
    await ctx.close();
  });

  test(`${ancho}px · volver arriba: oculto al cargar, aparece al bajar, sube y enfoca el inicio`, async () => {
    for (const ruta of ['/', '/inscripcion']) {
      // Low viewport: /inscripcion at 1440×900 is shorter than two screens, so it never passes the threshold.
      const { ctx, page } = await abrir(ruta, ancho, { ctx: { viewport: { width: ancho, height: 600 } } });
      const boton = page.getByRole('button', { name: 'Volver arriba' });
      assert.equal(await boton.isVisible(), false, `oculto al cargar en ${ruta}`);
      await page.evaluate(() => scrollTo(0, innerHeight * 1.5));
      await page.waitForTimeout(300);
      assert.ok(await boton.isVisible(), `visible al bajar en ${ruta}`);
      const [a, w] = [await boton.boundingBox(), await page.locator('[data-wa-flotante]').boundingBox()];
      assert.ok(a.width >= 44 && a.height >= 44, 'área táctil ≥ 44px');
      assert.ok(a.y + a.height <= w.y, 'no se superpone con WhatsApp');
      assert.ok(Math.abs(a.x + a.width / 2 - (w.x + w.width / 2)) < 1, 'alineado con WhatsApp');
      await boton.click();
      await page.waitForFunction(() => scrollY === 0);
      assert.deepEqual(await page.evaluate(() => [document.activeElement.tagName, document.activeElement.matches(':focus-visible')]), ['HEADER', false], 'foco al header, sin anillo al clickear');
      await page.waitForTimeout(300);
      assert.equal(await boton.isVisible(), false, `se oculta arriba en ${ruta}`);
      await ctx.close();
    }
  });

  test(`${ancho}px · formulario de inscripción`, async () => {
    const { ctx, page } = await abrir('/inscripcion', ancho, { ctx: { permissions: ['clipboard-read', 'clipboard-write'] } });
    let destino = null;
    await ctx.route('https://wa.me/**', (r) => { destino = r.request().url(); r.fulfill({ status: 200, body: 'ok' }); });
    const enviar = page.getByRole('button', { name: 'Enviar por WhatsApp' });
    const error = page.locator('#error');

    // Vacío: no navega, muestra error.
    await enviar.click();
    await page.waitForTimeout(150);
    assert.equal(destino, null);
    assert.match(await error.textContent(), /Revisá el campo/);
    assert.equal(await page.locator('#inscripcion [data-invalido][aria-invalid="true"]').count(), 4, 'marca los 4 campos vacíos');

    await page.getByLabel('Nombre y apellido').fill('  Ana Pérez  ');
    await page.getByLabel('Edad').fill('5');
    await page.getByLabel('Teléfono').fill('3764 123456');
    await page.getByLabel('¿Qué querés lograr?').selectOption('Ganar fuerza');
    await enviar.click();
    assert.equal(destino, null, 'edad fuera de rango no envía');
    assert.ok(await page.getByLabel('Edad').evaluate((e) => !e.validity.valid));

    await page.getByLabel('Edad').fill('23');
    await enviar.click();
    assert.equal(destino, null, 'sin forma de pago no envía');
    assert.equal(await error.textContent(), 'Elegí cómo vas a pagar.');

    // Transferencia: muestra alias y copia.
    assert.equal(await page.locator('#panel-transferencia').isVisible(), false);
    await page.getByLabel('Transferencia').check();
    assert.equal(await error.textContent(), '', 'el error se limpia al corregir');
    assert.equal(await page.locator('#inscripcion [data-invalido]').count(), 0);
    assert.ok(await page.locator('#panel-transferencia').isVisible());
    assert.equal((await page.locator('#alias').textContent()).trim(), ALIAS);
    await page.getByRole('button', { name: 'Copiar alias' }).click();
    await page.waitForFunction(() => document.querySelector('#copiado').textContent.length > 0);
    assert.match(await page.locator('#copiado').textContent(), /Alias copiado/);
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), ALIAS);

    await enviar.click();
    await page.waitForTimeout(300);
    assert.ok(destino, 'navega a WhatsApp');
    assert.equal(waNumero(destino), WA_GYM);
    const msg = new URL(destino).searchParams.get('text');
    assert.equal(msg, ['¡Hola! Quiero inscribirme en Gladiador.', 'Nombre: Ana Pérez', 'Edad: 23', 'Teléfono: 3764 123456', 'Objetivo: Ganar fuerza', `Forma de pago: Transferencia al alias ${ALIAS}. Te mando el comprobante por acá.`].join('\n'));

    // Pago en el gym: cambia panel y mensaje.
    destino = null;
    await page.goBack().catch(() => {});
    await page.goto(BASE + '/inscripcion', { waitUntil: 'networkidle' });
    await page.getByLabel('Nombre y apellido').fill('Ana');
    await page.getByLabel('Edad').fill('40');
    await page.getByLabel('Teléfono').fill('3764 123456');
    await page.getByLabel('¿Qué querés lograr?').selectOption('Otro');
    await page.getByLabel('Pago en el gym').check();
    assert.ok(await page.locator('#panel-gym').isVisible());
    assert.equal(await page.locator('#panel-transferencia').isVisible(), false);
    await enviar.click();
    await page.waitForTimeout(300);
    const msg2 = new URL(destino).searchParams.get('text');
    assert.match(msg2, /Forma de pago: Pago en el gym\.$/);
    assert.doesNotMatch(msg2, /alias/);
    await ctx.close();
  });

  test(`${ancho}px · reduced-motion muestra todo sin animar; con motion todo termina visible`, async () => {
    const r = await abrir('/', ancho, { motion: 'reduce' });
    assert.equal(await r.page.evaluate(() => document.documentElement.classList.contains('motion')), false);
    const ocultos = await r.page.$$eval('[data-reveal], [data-hero-item], [data-linea], [data-disco]', (els) =>
      els.filter((e) => getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).opacity !== '1' || !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(e).transform)).length);
    assert.equal(ocultos, 0, 'con reduced-motion nada queda oculto ni desplazado');
    await r.ctx.close();

    const m = await abrir('/', ancho, { motion: 'no-preference' });
    assert.ok(await m.page.evaluate(() => document.documentElement.classList.contains('motion')));
    await m.page.waitForTimeout(1200); // hero timeline ≈ 1s
    assert.ok(['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(await m.page.locator('[data-linea]').first().evaluate((e) => getComputedStyle(e).transform)), 'titular termina en su lugar');
    // Scroll to the bottom in steps so every reveal fires once.
    await m.page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
    await m.page.waitForFunction(() => [...document.querySelectorAll('[data-reveal]')].every((e) => getComputedStyle(e).opacity === '1'), null, { timeout: 4000 }).catch(() => {});
    const pendientes = await m.page.$$eval('[data-reveal]', (els) => els.filter((e) => getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).opacity !== '1').map((e) => `${e.closest('section')?.id}:${getComputedStyle(e).visibility}:${getComputedStyle(e).opacity}`));
    assert.deepEqual(pendientes, [], 'todos los reveals terminan visibles');
    assert.deepEqual(m.errores, []);
    await m.ctx.close();
  });
}
