// Recorre el flujo completo del MVP en sus pantallas, de crear la convocatoria al informe anual, y toma las capturas que se usan como mock-ups en el Plan del MVP.
// Si una pantalla no responde como debe, el recorrido se detiene y dice en qué paso, así que también sirve como prueba de la interfaz.
// Antes: en 2_codigo_mvp, `npm run reiniciar-datos`, `npm run build` y arrancar con DATOS_EJEMPLO=1 (http://localhost:3001).
// No usa paquetes: abre el Edge instalado sin ventana y lo maneja por su puerto de depuración. Pide Node 22 o más reciente.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const URL = 'http://localhost:3001', PUERTO = 9333;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const readme = fs.readFileSync(path.join(__dirname, '../../2_codigo_mvp/README.md'), 'utf8');
const CLAVE = readme.match(/Contraseña de todos: `([^`]+)`/)[1]; // la de demostración, del README
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let edge;

// Funciones que se cargan en la página para usarla como una persona: por lo que dicen las etiquetas y los botones.
const AYUDA = `window.R = {
  zona: (sel) => (sel ? (typeof sel === 'string' ? document.querySelector(sel) : sel) : document.querySelector('main')) || (() => { throw new Error('no está la zona ' + sel); })(),
  poner(el, v) { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); },
  campo(etq, v, sel) { const l = [...R.zona(sel).querySelectorAll('label.campo, label.sup')].find((x) => x.textContent.trim().startsWith(etq)); if (!l) throw new Error('no está el campo ' + etq); const el = l.querySelector('input, select, textarea');
    if (el.tagName === 'SELECT') { const o = [...el.options].find((x) => x.textContent.trim().startsWith(v)); if (!o) throw new Error('no está la opción ' + v + ' en ' + etq); v = o.value; } R.poner(el, v); },
  boton(t, sel) { const b = [...R.zona(sel).querySelectorAll('button, a')].find((x) => x.textContent.trim().startsWith(t)); if (!b) throw new Error('no está el botón ' + t); if (b.disabled) throw new Error('el botón ' + t + ' está apagado'); b.click(); },
  casilla(t, sel) { const l = [...R.zona(sel).querySelectorAll('label.marca-linea')].find((x) => x.textContent.trim().startsWith(t)); if (!l) throw new Error('no está la casilla ' + t); l.querySelector('input').click(); },
  fila(...ts) { const f = [...document.querySelectorAll('main tbody tr')].find((x) => ts.every((t) => x.textContent.includes(t))); if (!f) throw new Error('no está el renglón ' + ts.join(' · ')); return f; },
  apoyo(folio) { const a = [...document.querySelectorAll('article.apoyo')].find((x) => x.textContent.includes(folio)); if (!a) throw new Error('no está el apoyo ' + folio); return a; },
  hay(t) { if (!document.querySelector('main').textContent.includes(t)) throw new Error('la pantalla no dice: ' + t + ' · errores: ' + [...document.querySelectorAll('.error')].map((x) => x.textContent).join(' | ')); },
}; 1`;

(async () => {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'capturas-'));
  edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
  let pagina;
  for (let i = 0; i < 40 && !pagina; i++) {
    await espera(250);
    pagina = await fetch(`http://127.0.0.1:${PUERTO}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null);
  }
  const ws = new WebSocket(pagina.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let n = 0; const pend = new Map(), fallas = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result); pend.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') fallas.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`${await donde()}: ${r.exceptionDetails.exception?.description?.split('\n')[0] || r.exceptionDetails.text}`);
    return r.result.value;
  };
  const donde = async () => (await cdp('Runtime.evaluate', { expression: 'location.pathname', returnByValue: true })).result.value;
  const ir = async (ruta) => { await cdp('Page.navigate', { url: URL + ruta }); await espera(1100); await js(AYUDA); };
  const haz = async (codigo, ms = 500) => { await js(`(() => { ${codigo} })(); 1`); await espera(ms); };
  const hay = (t) => js(`R.hay(${JSON.stringify(t)}); 1`);
  const medida = (height) => cdp('Emulation.setDeviceMetricsOverride', { width: 1180, height, deviceScaleFactor: 1.5, mobile: false });
  const foto = async (nombre, tope, sel) => {   // tope: alto máximo en pixeles; sel: toma solo esa parte
    await js('window.scrollTo(0, 0); 1'); await espera(300);
    const alto = await js('Math.ceil(document.documentElement.scrollHeight)'); await medida(Math.max(820, Math.min(alto, 6000))); await espera(200);
    const c = sel ? await js(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: Math.max(0, b.x - 12), y: Math.max(0, b.y - 12), width: Math.min(1180, b.width + 24), height: b.height + 24 }; })()`) : { x: 0, y: 0, width: 1180, height: alto };
    if (tope) c.height = Math.min(c.height, tope);
    const { data } = await cdp('Page.captureScreenshot', { format: 'png', clip: { ...c, scale: 1 } });
    fs.writeFileSync(path.join(__dirname, nombre + '.png'), Buffer.from(data, 'base64'));
    await medida(820); console.log('captura', nombre);
  };
  const entrar = async (usuario) => {
    await ir('/'); await js('sessionStorage.clear(); 1');
    if (!usuario) return ir('/');
    await ir('/entrar');
    await haz(`const c = document.querySelectorAll('form input'); R.poner(c[0], ${JSON.stringify(usuario)}); R.poner(c[1], ${JSON.stringify(CLAVE)});`, 200);
    await haz(`document.querySelector('form button.btn').click();`, 1200);
    if (await donde() === '/entrar') throw new Error('no entró ' + usuario);
  };
  const fechaTrabajo = async (f) => { await entrar('ejecutora'); await ir('/configuracion'); await haz(`R.boton('2026', '.filtros');`, 700); await haz(`R.campo('Fecha de trabajo', '${f}');`, 200); await haz(`R.boton('Guardar');`, 900); await hay('Cambios guardados'); };

  await cdp('Page.enable'); await cdp('Runtime.enable'); await medida(820);

  // ---------- 1. Crear, publicar y consultar la convocatoria
  await entrar('ejecutora'); await ir('/configuracion');
  await haz(`R.boton('Crear convocatoria');`);
  await haz(`R.campo('Inicio de recepción', '2027-01-27'); `, 200); await haz(`R.campo('Cierre de recepción', '2027-03-26');`, 200);
  await haz(`R.campo('Convocatoria, reglas', 'Convocatoria 2027\\nReglas de operación 2027\\nSolicitud Única FO-PB-501A');`, 200);
  await foto('m01_crear_convocatoria');
  await haz(`R.boton('Crear en borrador');`, 1000); await hay('quedó en borrador');
  await haz(`R.boton('Publicar convocatoria');`, 1000); await hay('quedó publicada');
  await haz(`R.boton('Pasar a borrador');`, 1000);
  await haz(`R.boton('2026', '.filtros');`, 900); await hay('Programas y conceptos'); await foto('m02_publicar_convocatoria', 1500);
  await entrar(); await haz(`document.querySelector('.mapa-claves button').click();`); await hay('Recibimos solicitudes'); await foto('m03_convocatoria');

  // ---------- 2. Solicitud en línea con refrendo, y el formato oficial ya lleno
  await ir('/solicitud-en-linea'); await haz(`R.casilla('Ya participé');`, 200);
  await haz(`R.campo('Folio anterior', 'PB2501999');`, 150); await haz(`R.campo('CURP registrada', 'EJPX800404HMCJMX03');`, 150); await haz(`R.boton('Buscar');`, 700); await hay('no se encuentran en la base');
  await haz(`R.campo('Folio anterior', 'PB2503001');`, 150); await haz(`R.boton('Buscar');`, 1100); await hay('Se cargaron los datos del folio PB2503001');
  await hay('Apoyo estimado'); await foto('m04_solicitud_en_linea');
  await haz(`R.boton('Guardar mi solicitud');`, 1200); await hay('Tu solicitud quedó guardada');
  const clave = (await js(`document.querySelector('.clave-pre').textContent`)).trim(); await foto('m05_preregistro');
  await haz(`R.boton('Ver mi Solicitud Única');`, 700); await hay('Declaratoria de no litigio'); await foto('m06_formato_oficial');
  // Guardabosques usa su propio formato
  await ir('/solicitud-en-linea'); await haz(`R.boton('Programa Estatal de Guardabosques');`, 600);
  await haz(`R.campo('Nombre o denominación', 'Ejido de ejemplo en línea');`, 100); await haz(`R.campo('Presidente(a)', 'Presidencia de ejemplo');`, 100); await haz(`R.campo('Nombre del predio', 'Monte de ejemplo');`, 100);
  await haz(`R.campo('Municipio', 'Temoaya');`, 100); await haz(`R.campo('Nombre de la persona', 'Guadalupe'); R.campo('Primer apellido', 'Ejemplo'); R.campo('Segundo apellido', 'Línea');`, 100); await haz(`R.campo('CURP de la persona', 'EELG920715MMCJNX05'); R.campo('Identificación', 'Credencial');`, 100); await haz(`R.campo('Nacionalidad', 'Mexicana'); R.campo('Superficie forestal', '350');`, 100);
  await haz(`R.boton('Guardar mi solicitud');`, 1200); await haz(`R.boton('Ver mi Solicitud Única');`, 700); await hay('Superficie forestal a vigilar'); await foto('m07_formato_guardabosques');

  // ---------- 3. Ventanilla: recibe, completa, modifica, turna y registra la visita
  await entrar('ventanilla.texcoco'); await ir('/solicitudes/nueva');
  await haz(`R.campo('Clave de pre-registro', ${JSON.stringify(clave)});`, 150); await haz(`R.boton('Traer datos');`, 1200); await hay('Se cargó el pre-registro');
  await haz(`document.querySelectorAll('.docs input').forEach((c) => !c.checked && c.click());`, 400); await haz(`const c = [...document.querySelectorAll('.docs input')]; c[c.length - 1].click();`, 300);
  await foto('m08_recibir_solicitud');
  await haz(`R.boton('Recibir solicitud');`, 1500); await hay('Solicitud recibida'); const folio = (await js(`document.querySelector('h1.folio').textContent`)).trim(); const id = (await js('location.pathname')).split('/').pop();
  await haz(`R.boton('Modificar');`, 1500); await hay('Modificar ' + folio); await haz(`R.campo('Localidad', 'Localidad corregida');`, 150); await haz(`R.boton('Guardar cambios');`, 1300); await hay('Localidad corregida'); await hay('Modificación de la solicitud');
  await haz(`document.querySelectorAll('.docs input').forEach((c) => !c.checked && c.click());`, 900);
  await foto('m09_revisar_solicitud');
  await haz(`R.boton('Turnar al área responsable');`, 1000); await hay('Expediente turnado');
  await haz(`R.boton('Ver la Solicitud Única');`, 1000); await hay('Versión: 15');
  await ir('/solicitudes'); await haz(`R.fila(${JSON.stringify(folio)}).querySelector('a').click();`, 1100);
  const visitar = async (sup, medida, valor) => {
    await haz(`R.boton('Registrar la visita');`); await haz(`R.campo('Quién hizo la visita', 'Personal técnico de ejemplo');`, 100); await haz(`R.campo('Superficie medida', '${sup}');`, 100); if (medida) await haz(`R.campo('${medida}', '${valor}');`, 100);
    const l = Math.round(Math.sqrt(sup * 10000)); await haz(`R.campo('Vértices del polígono', '430000, 2130000\\n${430000 + l}, 2130000\\n${430000 + l}, ${2130000 + l}\\n430000, ${2130000 + l}');`, 300);
  };
  await visitar(11, 'Número de árboles', 9500); await haz(`R.boton('Guardar la visita');`, 1000); await hay('11 ha medidas');
  await entrar('ventanilla.toluca'); await ir('/solicitudes'); await foto('m10_bandeja');
  await haz(`R.boton('Por visitar');`, 300); await haz(`R.fila('PSAHEM').querySelector('a').click();`, 1100); await visitar(66, 'Cobertura arbolada', 78); await foto('m11_visita', 0, '.tarjeta:has(.croquis)');
  await haz(`R.boton('Guardar la visita');`, 1000); await hay('cobertura de 78%');
  await entrar(); await ir('/consulta'); await haz(`R.campo('Folio o clave', 'PB2501002');`, 100); await haz(`R.boton('Consultar');`, 900); await hay('Seguimiento del apoyo'); await foto('m12_consulta');

  // ---------- 4. Dictamen técnico y jurídico de todo lo pendiente
  await entrar('area.tecnica'); await ir('/calculadora'); await hay('Calculadora');
  let capturado = false;
  for (await ir('/dictamen'); await js(`!!document.querySelector('tbody .btn')`);) {
    await haz(`document.querySelector('tbody .btn').click();`, 300); await haz(`document.querySelectorAll('td.panel select').forEach((s, i) => R.poner(s, String(i % 2)));`, 300);
    if (!capturado && await js(`document.querySelectorAll('td.panel select').length > 5`)) { await foto('m13_dictamen_tecnico'); capturado = true; }
    const antes = await js(`document.querySelectorAll('tbody tr').length`); await haz(`R.boton('Guardar dictamen');`, 900); if (await js(`document.querySelectorAll('tbody tr').length`) >= antes) throw new Error('no se guardó el dictamen técnico: ' + await js(`(document.querySelector('td.panel .error') || {}).textContent`));
  }
  await entrar('juridica'); capturado = false;
  for (await ir('/dictamen'); await js(`!!document.querySelector('tbody .btn')`);) {
    await haz(`document.querySelector('tbody .btn').click();`, 300); await haz(`document.querySelectorAll('.puntos-j tr').forEach((t) => t.querySelector('input').click());`, 300);
    if (!capturado) { await foto('m14_dictamen_juridico'); capturado = true; }
    await haz(`R.boton('Guardar dictamen');`, 900);
  }

  // ---------- 5. Comité: Plantaciones sesiona hoy; PSAHEM, al cerrar la recepción
  const sesionar = async (presupuesto, acuerdo, vocales) => {
    await haz(`document.querySelectorAll('.asistentes input').forEach((c) => c.click());`, 200);
    if (vocales) { await haz(`R.campo('Vocales del comité', '5');`, 100); await haz(`R.campo('Vocales presentes', '4');`, 100); }
    await haz(`R.campo('Presupuesto disponible', '${presupuesto}');`, 200); await haz(`R.boton('Generar las listas');`, 1100); await haz(`R.campo('Votos a favor', '5');`, 100); await haz(`R.campo('Número de acuerdo', '${acuerdo}');`, 200);
  };
  await entrar('ejecutora'); await ir('/comite'); await haz(`R.boton('Plantaciones');`); await hay('Asistentes'); await sesionar(230000, 'PS-01/2026'); await haz(`R.boton('Registrar la sesión');`, 1300); await hay('Listas aprobadas'); await haz(`R.boton('Publicar resultados');`, 1300); await hay('Sesiones anteriores');
  await haz(`R.boton('Pago por Servicios');`); await hay('El listado se emite cuando cierre la recepción');
  await ir('/configuracion'); await haz(`R.boton('2026', '.filtros');`, 900); await haz(`R.boton('Cerrar la recepción');`, 1200); await hay('La recepción quedó cerrada');
  await ir('/comite'); await haz(`R.boton('Pago por Servicios');`); await haz(`R.boton('Emitir el listado preliminar');`, 1200); await hay('Listado emitido'); await foto('m15_listado_preliminar');
  await haz(`R.campo('Tipo de sesión', 'Extraordinaria');`, 200); await haz(`R.campo('Lugar o plataforma', 'Conjunto SEDAGRO, Metepec');`, 100); await haz(`R.boton('Convocar', '.panel-apoyo');`, 1200); await hay('Sesión extraordinaria 1');
  await fechaTrabajo('2026-03-27'); await ir('/comite'); await haz(`R.boton('Pago por Servicios');`); await sesionar(3200000, 'CT-01/2026', true); await foto('m16_sesion_comite');
  await haz(`R.boton('Registrar la sesión');`, 1300); await hay('Listas aprobadas'); await foto('m17_listas');
  await haz(`R.boton('Ver el acta');`, 1000); await hay('Acta de la sesión'); await ir('/comite'); await haz(`R.boton('Pago por Servicios');`); await haz(`R.boton('Publicar resultados');`, 1500); await hay('Sesiones anteriores');
  await entrar(); await hay('La recepción 2026 está cerrada'); await ir('/resultados'); await hay('Lista de espera'); await foto('m18_resultados', 1500);

  // ---------- 6. Contrato, pagos, planta, comprobación y verificación
  await entrar('area.tecnica'); await ir('/padron'); await haz(`R.campo('Ejercicio', '2025', 'main .entre');`, 900); await hay('Personas incumplidas'); await foto('m19_padron');
  await ir('/apoyos'); const apoyo = await js(`[...document.querySelectorAll('article.apoyo')].find((a) => a.textContent.includes('Plantación forestal') || a.textContent.includes('Plantaciones')).querySelector('h2 a').textContent`);
  const enApoyo = (codigo, ms) => haz(`const a = R.apoyo(${JSON.stringify(apoyo)}); ${codigo}`, ms);
  await enApoyo(`R.boton('Emitir el vale', a);`); await haz(`R.campo('Especie', 'Pinus greggii');`, 100); await haz(`R.campo('Piezas', '5000');`, 100); await haz(`R.campo('Vivero', 'Vivero de PROBOSQUE en Metepec');`, 200);
  await foto('m20_vale_planta', 0, 'article.apoyo:has(.panel-apoyo)'); await haz(`R.boton('Emitir el vale', '.panel-apoyo');`, 1000); await hay('VP-2026');
  await enApoyo(`R.boton('Generar el contrato', a);`, 1000);
  const duena = await js(`fetch('/api/publico/folio/${apoyo}').then((r) => r.json()).then((r) => r.folio.slice(4, 6))`), VENTANILLA = { '01': 'toluca', '02': 'naucalpan', '03': 'texcoco', '04': 'tejupilco', '05': 'atlacomulco', '06': 'coatepec', '07': 'valle', '08': 'amecameca', '09': 'jilotepec' };
  await entrar('ventanilla.' + VENTANILLA[duena]); await ir('/apoyos');
  await enApoyo(`R.boton('Notificar', a);`); await haz(`R.boton('Guardar', '.panel-apoyo');`, 1000); await enApoyo(`R.boton('Registrar la firma', a);`); await haz(`R.casilla('Entregó la copia', '.panel-apoyo');`, 200);
  await foto('m21_contrato', 0, 'article.apoyo:has(.panel-apoyo)'); await haz(`R.boton('Guardar', '.panel-apoyo');`, 1000); await enApoyo(`R.boton('Registrar la entrega de planta', a);`, 1000); await haz(`R.boton('Todos', '.filtros');`); await hay('entregadas el');
  await entrar('area.tecnica'); await ir('/apoyos'); await enApoyo(`R.boton('Solicitar la ministración', a);`, 1000);
  await entrar('finanzas'); await ir('/apoyos'); await enApoyo(`R.boton('Dispersar', a);`); await foto('m22_dispersion', 0, 'article.apoyo:has(.panel-apoyo)'); await haz(`R.boton('Guardar', '.panel-apoyo');`, 1000);
  await haz(`R.boton('Todos', '.filtros');`); await hay('PB2509001'); await haz(`R.boton('Dispersar', R.apoyo('PB2509001'));`); await haz(`R.boton('Guardar', '.panel-apoyo');`, 1000);
  await entrar('ventanilla.jilotepec'); await ir('/apoyos'); await haz(`R.boton('Confirmar', R.apoyo('PB2509001'));`, 1000); await haz(`R.boton('Cerrados', '.filtros');`); await hay('PB2509001');
  await entrar('ventanilla.valle'); await ir('/apoyos'); await haz(`R.boton('Recibir el informe final', R.apoyo('PB2507001'));`, 1000); await haz(`R.boton('Registrar la verificación', R.apoyo('PB2507001'));`); await haz(`R.campo('Superficie con actividades', '90', '.panel-apoyo');`, 100); await haz(`R.casilla('Hay minuta', '.panel-apoyo');`, 200);
  await foto('m23_comprobar_verificar', 0, 'article.apoyo:has(.panel-apoyo)'); await haz(`R.boton('Guardar', '.panel-apoyo');`, 1000); await haz(`R.boton('Todos', '.filtros');`); await hay('Siguiente paso: solicitar la ministración 2');

  // ---------- 7. Bajas y reintegros, reasignación, informe y tablero
  await entrar('ejecutora'); await ir('/apoyos'); await haz(`R.boton('Bajas', '.filtros');`); await hay('PB2505001'); await foto('m24_bajas', 0, 'article.apoyo'); await haz(`R.boton('Registrar el depósito', R.apoyo('PB2505001'));`, 1000);
  await haz(`R.boton('En curso', '.filtros');`); await haz(`R.boton('Dar de baja', R.apoyo(${JSON.stringify(apoyo)}));`); await haz(`R.campo('Causa', 'Renuncia voluntaria', '.panel-apoyo');`, 100); await haz(`R.campo('Acuerdo', 'PS-02/2026', '.panel-apoyo');`, 200); await haz(`R.boton('Confirmar la baja', '.panel-apoyo');`, 1000);
  await haz(`R.boton('Bajas', '.filtros');`); await haz(`R.boton('Registrar el depósito', R.apoyo(${JSON.stringify(apoyo)}));`, 1000);
  await ir('/comite'); await haz(`R.boton('Plantaciones');`); await hay('Reasignar presupuesto liberado');
  await haz(`R.campo('Acuerdo del comité que autoriza', 'PS-03/2026');`, 200); await haz(`R.boton('Reasignar al siguiente');`, 1300); await haz(`R.boton('Plantaciones');`, 300);
  await ir('/informe'); await haz(`R.campo('Ejercicio', '2025', 'main .entre');`, 900); await haz(`R.boton('Emitir el informe');`, 1200); await hay('Emitido el'); await foto('m25_informe');
  await ir('/tablero'); await hay('Solicitudes por Delegación'); await foto('m26_tablero');
  await ir('/administracion'); await hay('emitir informe anual'); await entrar('admin'); await ir('/administracion'); await hay('ventanilla.jilotepec');

  // ---------- 8. Cualquiera comprueba un acuse
  await entrar(); const acuses = (await fetch(`${URL}/api/publico/folio/${folio}`).then((r) => r.json())).acuses;
  await ir('/verificar/' + acuses[acuses.length - 1].codigo); await hay('Acuse auténtico'); await foto('m27_verificar_acuse');

  // ---------- 9. En celular ninguna pantalla se sale de ancho
  const angostas = [];
  const enCelular = async (rutas) => { for (const r of rutas) {
    await ir(r); await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await espera(250);
    const sobra = await js('document.documentElement.scrollWidth - innerWidth'); if (sobra > 1) angostas.push(`${r} (${sobra} px)`);
    if (process.env.CELULAR) { const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(process.env.CELULAR, 'c' + r.replace(/\W/g, '_') + '.png'), Buffer.from(data, 'base64')); }
    await medida(820);
  } };
  await enCelular(['/', '/solicitud-en-linea', '/consulta', '/resultados', '/verificar']);
  await entrar('ventanilla.texcoco'); await enCelular(['/solicitudes', '/solicitudes/nueva', `/solicitudes/${id}`, `/solicitudes/${id}/formato`, '/apoyos']);
  await entrar('area.tecnica'); await enCelular(['/dictamen', '/calculadora', '/padron']);
  await entrar('ejecutora'); await enCelular(['/comite', '/informe', '/tablero', '/configuracion', '/administracion']);
  if (angostas.length) throw new Error('se salen de ancho en celular: ' + angostas.join(', '));
  if (fallas.length) throw new Error('errores en la consola: ' + fallas.join(' | '));
  console.log('recorrido completo'); ws.close(); edge.kill();
})().catch((e) => { console.error('FALLA', e.message); edge?.kill(); process.exit(1); });
