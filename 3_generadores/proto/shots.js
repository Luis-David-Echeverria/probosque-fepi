const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const out = [];
  const log = (n, ok, d) => { out.push({ prueba: n, ok, detalle: d }); console.log(ok ? 'OK ' : 'FALLA', n, '|', d); };
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'file://' + __dirname + '/local.html';
  await p.goto(url + '#solicitudes'); await p.waitForTimeout(400);
  // 1. cálculo de plazo
  const f = await p.evaluate(() => [fechaLimite('2026-03-03'), fechaLimite('2026-03-25'), fechaLimite('2026-03-10')]);
  log('Plazo de cinco días hábiles', JSON.stringify(f) === JSON.stringify(['2026-03-10', '2026-03-27', '2026-03-18']), f.join(', '));
  const est = await p.evaluate(() => sol.map(s => s.folio + ':' + estado(s)).join(' '));
  log('Estados de los ejemplos', est === 'PB2601001:vencida PB2601002:pendiente PB2601003:completa PB2601004:pendiente PB2601005:completa', est);
  await p.screenshot({ path: 'p1_solicitudes.png', fullPage: true });
  // 2. alta de una solicitud
  await p.goto(url + '#nueva'); await p.waitForTimeout(300);
  const antes = await p.locator('#docs .check').count();
  await p.fill('#nombre', 'Ejido de ejemplo Tres'); await p.fill('#predio', 'Predio de ejemplo Los Pinos'); await p.fill('#p-psahem', '100');
  for (const n of [1, 2, 3, 4, 5]) await p.check('#d-' + n);
  log('Lista de documentos para núcleo agrario con PSAHEM', antes === 6, antes + ' documentos (1 a 6)');
  await p.selectOption('#tipo', 'propietario'); const fis = await p.locator('#docs .check').count(); await p.selectOption('#tipo', 'nucleo');
  log('Lista de documentos para persona física', fis === 4, fis + ' documentos (1 a 4)');
  await p.fill('#p-rfi', '5'); const conRfi = await p.locator('#d-9').count(); await p.fill('#p-rfi', '');
  log('El proyecto técnico aparece solo con Restauración Forestal Integral', conRfi === 1 && (await p.locator('#d-9').count()) === 0, 'documento 9');
  for (const n of [1, 2, 3, 4, 5]) await p.check('#d-' + n);
  await p.screenshot({ path: 'p2_nueva.png', fullPage: true });
  await p.click('button[type=submit]'); await p.waitForTimeout(300);
  const folio = await p.locator('.folio').innerText(); const txt = await p.locator('.acuse').innerText();
  log('Folio con el patrón PB + año + delegación + consecutivo', folio === 'PB2601006', folio);
  log('Comprobante con faltante y fecha límite', txt.includes('6. Acta de asamblea de elección') && txt.includes('20/03/2026'), 'falta el documento 6; límite 20/03/2026');
  await p.screenshot({ path: 'p3_comprobante.png', fullPage: true });
  // 3. consulta por folio
  await p.goto(url + '#consulta'); await p.waitForTimeout(300);
  await p.fill('#folio', 'PB2601006'); await p.click('#fc button'); await p.waitForTimeout(100);
  const res = await p.locator('#res').innerText();
  log('Consulta por folio sin datos personales', res.includes('20/03/2026') && !res.includes('Ejido de ejemplo Tres') && !res.includes('Los Pinos'), 'muestra estado, faltante y fecha');
  await p.screenshot({ path: 'p4_consulta.png', fullPage: true });
  await p.fill('#folio', 'PB2609999'); await p.click('#fc button');
  log('Folio inexistente', (await p.locator('#res').innerText()).includes('No hay ninguna solicitud'), 'mensaje de error');
  // 4. municipio de otra delegación
  await p.goto(url + '#nueva'); await p.waitForTimeout(200);
  await p.fill('#nombre', 'Persona de ejemplo C'); await p.fill('#predio', 'Predio de ejemplo'); await p.fill('#p-cc', '4'); await p.selectOption('#municipio', 'Texcoco');
  await p.click('button[type=submit]');
  log('No recibe predios de otra Delegación', (await p.locator('#err').innerText()).includes('Texcoco'), await p.locator('#err').innerText());
  await p.click('#limpiar');
  // 5. configuración
  await p.goto(url + '#configuracion'); await p.waitForTimeout(200);
  await p.screenshot({ path: 'p5_configuracion.png', fullPage: true });
  await p.fill('#c-cierre', '2026-03-18'); await p.locator('#c-cierre').dispatchEvent('change');
  const lim = await p.evaluate(() => sol.find(s => s.folio === 'PB2601004').limite);
  log('Cambiar el cierre recalcula los plazos', lim === '2026-03-18', 'PB2601004 pasa de 19/03 a ' + lim);
  log('Sin errores de consola', errs.length === 0, errs.join(' / ') || 'ninguno');
  // teléfono y tema oscuro
  const ph = await b.newContext({ viewport: { width: 400, height: 800 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  const q = await ph.newPage(); await q.goto(url + '#nueva'); await q.waitForTimeout(300);
  const ov = await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  log('Sin desbordamiento a 400 px', ov <= 0, 'exceso ' + ov + ' px');
  await q.screenshot({ path: 'phone_dark.png' });
  require('fs').writeFileSync('pruebas.json', JSON.stringify(out, null, 1));
  await b.close();
})();
