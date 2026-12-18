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
    // The number lives in the link only: no visible text shows it, and the general buttons share one label.
    const textos = await page.$$eval('a[href*="wa.me"]', (as) => as.map((a) => (a.getAttribute('aria-label') || a.textContent).trim()));
    for (const t of textos) assert.doesNotMatch(t, /\d{3}/, `número visible: ${t}`);
    for (const sel of ['#hero-cta', '#contacto a[href*="wa.me"]', '[data-wa-flotante]'])
      assert.equal(await page.locator(sel).evaluate((a) => (a.getAttribute('aria-label') || a.textContent).trim()), 'Consultanos por WhatsApp', sel);
    assert.equal(await page.locator('footer a[href*="wa.me"]').count(), 0, 'sin WhatsApp en el pie');
    assert.equal(await page.locator('#plan article:has(#plan-nombre) a[href*="wa.me"]').count(), 0, 'card del plan sin WhatsApp');
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    assert.equal(ld.telephone, `+${WA_GYM}`, 'schema.org conserva el número');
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

  test(`${ancho}px · header fijo y menú: foco atrapado, Esc, anclas sin quedar tapadas`, async () => {
    const { ctx, page } = await abrir('/', ancho);
    const header = page.locator('header');
    const abrirMenu = page.getByRole('button', { name: 'Menú', exact: true });
    const menu = page.locator('#menu');
    const inscribite = header.getByRole('link', { name: 'Inscribite', exact: true });
    assert.equal(await inscribite.getAttribute('href'), '/inscripcion');
    assert.match(await inscribite.evaluate((a) => getComputedStyle(a).backgroundColor), /rgb\(23, 19, 15\)/, 'Inscribite es un botón relleno');
    assert.equal(await page.getByRole('link', { name: 'Inscribite online' }).count(), 0, 'hero sin link de inscripción');

    await page.evaluate(() => scrollTo(0, innerHeight * 3));
    await page.waitForTimeout(100);
    assert.equal(Math.round((await header.boundingBox()).y), 0, 'header fijo arriba al scrollear');
    assert.ok((await header.boundingBox()).height <= 80, 'header compacto');

    // Open: aria-expanded, focus inside, Tab never leaves the panel.
    assert.equal(await abrirMenu.getAttribute('aria-expanded'), 'false');
    await abrirMenu.focus();
    await page.keyboard.press('Enter');
    assert.ok(await menu.isVisible());
    assert.equal(await abrirMenu.getAttribute('aria-expanded'), 'true');
    const nombres = await menu.getByRole('link').allTextContents();
    assert.deepEqual(nombres.map((n) => n.trim()), ['Planes', 'Clases', 'Horarios', 'Comunidad', 'Reseñas', 'Preguntas', 'Contacto', 'Instagram']);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => !!document.activeElement.closest('#menu') || document.activeElement === document.body), `Tab ${i + 1} salió del menú`);
    }
    // Esc closes and gives focus back to the menu button.
    await page.keyboard.press('Escape');
    assert.equal(await menu.isVisible(), false, 'Esc cierra');
    await page.waitForFunction(() => document.querySelector('[aria-controls="menu"]').getAttribute('aria-expanded') === 'false'); // "close" fires async
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-controls')), 'menu', 'foco vuelve al botón');

    // Each section link closes the menu and lands just below the header.
    for (const [nombre, id] of [['Horarios', 'horarios'], ['Planes', 'plan'], ['Reseñas', 'resenas'], ['Contacto', 'contacto']]) {
      await abrirMenu.click();
      await menu.getByRole('link', { name: nombre }).click();
      await page.waitForFunction((h) => location.hash === h, `#${id}`);
      await page.waitForTimeout(200);
      assert.equal(await menu.isVisible(), false, `${nombre}: el menú se cierra`);
      const top = await page.locator(`#${id}`).evaluate((e) => e.getBoundingClientRect().top);
      const base = (await header.boundingBox()).height;
      assert.ok(top >= base - 1 && top < base + 40, `${nombre}: #${id} en ${top}, header mide ${base}`);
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

test('contenido: horarios en "hs" y card del pase libre', async () => {
  for (const ancho of [390, 768, 1440]) {
    const { ctx, page } = await abrir('/', ancho);
    const texto = await page.locator('main').innerText();
    assert.doesNotMatch(texto, /\d h\b/, 'quedó una hora con "h"');
    assert.match(await page.locator('#horarios').innerText(), /5 a 11 hs[\s\S]*15 a 22 hs/);
    assert.match(await page.locator('#clases').innerText(), /9 a 10 hs/);

    const card = page.locator('#plan article:has(#plan-nombre)');
    const [nombre, dias] = [await card.locator('#plan-nombre').boundingBox(), await card.getByText('Lunes a viernes', { exact: true }).boundingBox()];
    assert.ok(dias.y > nombre.y + nombre.height - 2 && Math.abs(dias.x - nombre.x) < 2, '"Lunes a viernes" debajo de "Pase libre", alineado a la izquierda');
    const items = card.locator('li');
    assert.deepEqual((await items.allInnerTexts()).map((t) => t.trim()), [
      'Mañana y tarde, en cualquiera de los dos turnos',
      'Espacio, barras y discos de sobra: sin filas ni choques',
      'Profes y dueños con experiencia en competencias de powerlifting',
      'Una comunidad que te banca en el último intento',
    ]);
    if (ancho >= 768) {
      const ys = await items.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
      assert.ok(ys[0] === ys[1] && ys[2] === ys[3] && ys[2] > ys[0], `2 y 2 parejos: ${ys}`);
    }
    assert.deepEqual((await card.locator('a').allInnerTexts()).map((t) => t.trim()), ['Quiero inscribirme']);
    const ases = page.locator('#plan article:has(#ases-titulo)');
    assert.equal(await ases.getByText('Consultar', { exact: true }).count(), 0, 'sin título "Consultar"');
    assert.ok(await ases.getByRole('link', { name: 'Consultar precio' }).isVisible());
    await ctx.close();
  }
});

test('header, volver arriba y WhatsApp flotante no se tapan (360–1440)', async () => {
  const choca = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  for (const ancho of [360, 390, 768, 980, 1024, 1280, 1440]) for (const alto of [560, 900]) {
    const { ctx, page } = await abrir('/', ancho, { ctx: { viewport: { width: ancho, height: alto } } });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight / 2));
    await page.waitForTimeout(300);
    const cajas = {};
    for (const [k, sel] of [['header', 'header'], ['arriba', '[data-arriba]'], ['whatsapp', '[data-wa-flotante]']]) {
      assert.ok(await page.locator(sel).isVisible(), `${k} visible en ${ancho}×${alto}`);
      cajas[k] = await page.locator(sel).boundingBox();
    }
    for (const [a, b] of [['header', 'arriba'], ['header', 'whatsapp'], ['arriba', 'whatsapp']])
      assert.ok(!choca(cajas[a], cajas[b]), `${a} y ${b} se tapan en ${ancho}×${alto}`);
    // At the very bottom the footer stays clear of the floating buttons.
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    const flotantes = [await page.locator('[data-arriba]').boundingBox(), await page.locator('[data-wa-flotante]').boundingBox()];
    for (const l of await page.locator('footer a, footer p').all()) {
      const c = await l.boundingBox();
      for (const f of flotantes) assert.ok(!choca(c, f), `pie tapado en ${ancho}×${alto}: ${await l.innerText()}`);
    }
    await ctx.close();
  }
});
