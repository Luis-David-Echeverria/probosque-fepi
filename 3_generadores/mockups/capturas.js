// Toma las capturas del MVP que se usan como mock-ups en el Plan del MVP.
// Antes: en 2_codigo_mvp, `npm run reiniciar-datos`, `npm run build` y `npm start` (http://localhost:3001).
// Las pantallas de dictaminación, asignación, resultados y tablero se toman aparte, con los datos de ejemplo:
// `npm run reiniciar-datos`, arrancar con DATOS_EJEMPLO=1 y correr `node capturas.js ejemplo`.
// No usa paquetes: abre el Edge instalado sin ventana y lo maneja por su puerto de depuración. Pide Node 22 o más reciente.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const URL = 'http://localhost:3001', PUERTO = 9333;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const readme = fs.readFileSync(path.join(__dirname, '../../2_codigo_mvp/README.md'), 'utf8');
const CLAVE = readme.match(/Contraseña de todos: `([^`]+)`/)[1]; // la de demostración, del README
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'capturas-'));
  const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
  let pagina;
  for (let i = 0; i < 40 && !pagina; i++) {
    await espera(250);
    pagina = await fetch(`http://127.0.0.1:${PUERTO}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null);
  }
  const ws = new WebSocket(pagina.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let n = 0; const pend = new Map();
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result); pend.delete(d.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
  const ir = async (ruta) => { await cdp('Page.navigate', { url: URL + ruta }); await espera(1200); };
  const foto = async (nombre, tope) => {   // tope: alto máximo en pixeles, para listas largas
    await espera(400);
    const alto = Math.min(await js('Math.ceil(document.documentElement.scrollHeight)'), tope || Infinity);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1180, height: alto, deviceScaleFactor: 1.5, mobile: false });
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(__dirname, nombre + '.png'), Buffer.from(data, 'base64'));
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1180, height: 820, deviceScaleFactor: 1.5, mobile: false });
    console.log('ok', nombre);
  };
  // escribe en un campo de React
  const PON = `(el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }`;
  const entrar = async (usuario) => {
    await ir('/'); await js('localStorage.clear(); sessionStorage.clear(); 1');
    await ir('/entrar');
    await js(`(() => { const pon = ${PON}; const c = document.querySelectorAll('form input'); pon(c[0], ${JSON.stringify(usuario)}); pon(c[1], ${JSON.stringify(CLAVE)}); document.querySelector('form button.btn').click(); return 1; })()`);
    await espera(1200);
  };

  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1180, height: 820, deviceScaleFactor: 1.5, mobile: false });

  if (process.argv[2] === 'ejemplo') {
    const SIN = (col) => `[...document.querySelectorAll('tbody tr')].find((t) => t.children[${col}] && t.children[${col}].textContent.includes('Sin dictamen'))`;
    const guardar = `[...document.querySelectorAll('td.panel button')].find((b) => b.textContent.includes('Guardar')).click()`;
    // área responsable: dictamen técnico con la tabla de puntos
    await entrar('area.tecnica');
    await js(`${SIN(4)}.querySelector('button').click(); 1`); await espera(300);
    await js(`(() => { const pon = ${PON}; document.querySelectorAll('td.panel select').forEach((s, i) => pon(s, String(i % 2))); return 1; })()`);
    await foto('m11_dictamen');
    while (await js(`!!${SIN(4)}`)) {
      if (!(await js(`!!document.querySelector('td.panel')`))) { await js(`${SIN(4)}.querySelector('button').click(); 1`); await espera(300); }
      await js(`${guardar}; 1`); await espera(900);
    }
    // Unidad Jurídica: dictamen jurídico de lo que falta
    await entrar('juridica');
    while (await js(`!!${SIN(5)}`)) { await js(`${SIN(5)}.querySelector('button').click(); 1`); await espera(300); await js(`${guardar}; 1`); await espera(900); }
    // instancia ejecutora: tablero, asignación con presupuesto y publicación de resultados
    await entrar('ejecutora'); await foto('m14_tablero');
    await ir('/asignacion');
    const TARJETA = `[...document.querySelectorAll('.tarjeta')].find((t) => t.querySelector('h2') && t.querySelector('h2').textContent.includes('Hidrol'))`;
    await js(`(() => { const pon = ${PON}; const i = ${TARJETA}.querySelectorAll('input'); pon(i[0], '3000000'); pon(i[1], 'CT-01/2026'); return 1; })()`);
    await espera(1200); await foto('m12_asignacion');
    await js(`[...${TARJETA}.querySelectorAll('button')].find((b) => b.textContent.includes('Aprobar')).click(); 1`); await espera(1200);
    await ir('/resultados'); await foto('m13_resultados');
    // seguimiento de los apoyos, expediente con acuses y verificación pública de un acuse
    await entrar('ejecutora'); await ir('/apoyos'); await foto('m15_apoyos', 1420);
    await entrar('ventanilla.toluca'); await ir('/apoyos');
    await js(`document.querySelector('.apoyo h2 a').click(); 1`); await espera(1200); await foto('m16_expediente');
    await ir('/'); await js('localStorage.clear(); sessionStorage.clear(); 1');
    const acuses = (await fetch(URL + '/api/publico/folio/PB2603001').then((r) => r.json())).acuses;
    await ir('/verificar/' + acuses[acuses.length - 1].codigo); await foto('m17_verificar');
    ws.close(); edge.kill(); return;
  }

  // públicas
  await ir('/');
  await js(`document.querySelector('.mapa-claves button').click(); 1`);   // deja elegida la primera Delegación para que se vea su ficha
  await foto('m1_convocatoria');
  await ir('/calculadora');
  await js(`(() => { const pon = ${PON}; const s = document.querySelector('select'); const o = [...s.options].find((x) => x.value); if (o) pon(s, o.value); return 1; })()`);
  await espera(400);
  await js(`(() => { const pon = ${PON}; document.querySelectorAll('input[type=number]').forEach((i) => pon(i, '60')); return 1; })()`);
  await foto('m8_calculadora');

  // la persona llena su solicitud en línea (datos ficticios) y recibe su clave de pre-registro
  const CAMPO = `(etq) => { const l = [...document.querySelectorAll('label')].find((x) => x.textContent.trim().startsWith(etq)); return l && l.querySelector('input, select'); }`;
  const marcaDos = `(titulo) => { const sec = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes(titulo)).parentElement; [...sec.querySelectorAll('input[type=checkbox]')].slice(0, 2).forEach((c) => c.click()); }`;
  await ir('/solicitud-en-linea');
  await js(`(() => { const pon = ${PON}; const campo = ${CAMPO};
    pon(campo('CURP'), 'XEXX010101HMCXXX00'); pon(campo('Nombre o denominación'), 'Persona de ejemplo Uno');
    pon(campo('Nombre del predio'), 'Predio de ejemplo Los Pinos'); pon(campo('Localidad'), 'Localidad de ejemplo');
    const m = campo('Municipio'); pon(m, [...m.options].find((o) => o.textContent.trim() === 'Toluca').value);
    [...document.querySelectorAll('.programas button')].find((b) => b.textContent.includes('Hidrol')).click(); return 1; })()`);   // primero el programa
  await espera(400);
  await js(`[...document.querySelectorAll('label.marca-linea')].find((l) => l.textContent.includes('Cuenca alta')).querySelector('input').click(); 1`);
  await espera(400);
  await js(`(() => { const pon = ${PON}; const campo = ${CAMPO}; pon(document.querySelector('label.sup input'), '100'); pon(campo('Cobertura arbolada'), '80'); return 1; })()`);
  await espera(900);
  await js(`(${marcaDos})('Documentos que ya tengo'); 1`);
  await foto('m9_preregistro');
  await js(`[...document.querySelectorAll('button.btn')].find((b) => b.textContent.includes('Guardar pre-registro')).click(); 1`);
  await espera(1500);
  const clave = (await js(`(document.querySelector('.clave-pre') || {}).textContent || ''`)).trim();
  console.log('clave', clave);
  await foto('m10_comprobante');

  // ventanilla: trae el pre-registro con la clave, coteja y recibe
  await entrar('ventanilla.toluca');
  await ir('/solicitudes/nueva');
  await js(`(() => { const pon = ${PON}; const campo = ${CAMPO}; pon(campo('Clave de pre-registro'), ${JSON.stringify(clave)});
    [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Traer datos')).click(); return 1; })()`);
  await espera(1200);
  // marca los dos primeros documentos de la sección IV; los demás quedan como faltantes
  await js(`(${marcaDos})('Documentos entregados'); 1`);
  await foto('m2_nueva');
  await js(`[...document.querySelectorAll('button.btn')].find((b) => b.textContent.includes('Recibir solicitud')).click(); 1`);
  await espera(1800);
  const folio = (await js(`(document.querySelector('h1.folio') || {}).textContent || ''`)).trim();
  console.log('folio', folio, await js('location.pathname'));
  if (folio) await foto('m4_detalle');
  await ir('/solicitudes'); await foto('m3_bandeja');
  if (folio) {
    await ir('/consulta');
    await js(`(() => { const pon = ${PON}; const i = document.querySelector('main input'); pon(i, ${JSON.stringify(folio)}); (i.form ? i.form.querySelector('button') : document.querySelector('main button')).click(); return 1; })()`);
    await espera(900); await foto('m5_consulta');
  }

  // instancia ejecutora y sistemas
  await entrar('ejecutora'); await ir('/configuracion'); await foto('m6_configuracion');
  await entrar('admin'); await ir('/administracion'); await foto('m7_usuarios');

  ws.close(); edge.kill();
})().catch((e) => { console.error(e); process.exit(1); });
