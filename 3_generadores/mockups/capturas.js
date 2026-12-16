// Recorre el flujo completo de los cuatro programas en las pantallas del MVP, de crear la convocatoria a cerrar el apoyo, y toma las capturas que se usan como mock-ups en el Plan del MVP.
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
  persona(etq, v) { const de = etq ? ' de ' + etq : ''; ['Nombre', 'Apellido paterno', 'Apellido materno'].forEach((c, i) => { const el = [...document.querySelectorAll('main input')].find((x) => x.getAttribute('aria-label') === c + de); if (!el) throw new Error('no está ' + c + de); R.poner(el, v[i]); }); },
  archivo(el, nombre) { const d = new DataTransfer(); d.items.add(new File(['%PDF-1.4\\n1 0 obj<</Type/Catalog>>endobj\\ntrailer<</Root 1 0 R>>\\n%%EOF'], nombre, { type: 'application/pdf' })); el.files = d.files; el.dispatchEvent(new Event('change', { bubbles: true })); },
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
  globalThis.retrato = async () => { await js('window.scrollTo(0, document.body.scrollHeight); 1'); await medida(1600); const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(os.tmpdir(), 'falla.png'), Buffer.from(data, 'base64')); };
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
  const abrir = (folio) => haz(`R.fila(${JSON.stringify(folio)}).querySelector('.btn').click();`, 900);
  const elegirEn = async (ruta, etiqueta, programa) => { await ir(ruta); await haz(`R.campo('${etiqueta}', ${JSON.stringify(programa)});`, 200); };
  const persona = (etq, n) => haz(`R.persona(${JSON.stringify(etq)}, ${JSON.stringify(n)});`, 60);
  const llenar = async (pares, zona) => { for (const [e, v] of pares) await haz(`R.campo(${JSON.stringify(e)}, ${JSON.stringify(v)}${zona ? `, '${zona}'` : ''});`, 60); };
  const texto = (sel) => js(`document.querySelector(${JSON.stringify(sel)}).textContent.trim()`);
  const id = async () => (await js('location.pathname')).split('/').pop();
  const VERTICES = '430000, 2130000\n430450, 2130000\n430450, 2130450\n430000, 2130450';

  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Page.setInterceptFileChooserDialog', { enabled: true }); await medida(820);
  await entrar(); await hay('Programas de apoyo forestal'); await foto('m00_programas');

  // Lo propio de cada programa. Todo lo demás es el mismo recorrido.
  const PROGRAMAS = [
    { clave: 'CC', corto: 'Capturando Carbono', sigla: 'CC',
      conceptos: async (sup) => { await haz(`R.campo('Superficie', '${sup}');`, 400); }, sup: [11, 12, 10],
      visita: [['Número de árboles', '9500']] },
    { clave: 'PSAHEM', corto: 'Servicios Ambientales', sigla: 'CT', sup: [20, 22, 21],
      conceptos: async (sup) => { await haz(`document.querySelector('.concepto input[type=checkbox]').click();`, 300); await haz(`R.campo('Superficie', '${sup}');`, 400); }, visita: [['Cobertura arbolada', '80']] },
    { clave: 'PLAN', corto: 'Plantaciones', sigla: 'PS', sup: [3, 4, 2],
      conceptos: async (sup) => { await haz(`document.querySelector('.concepto input[type=checkbox]').click();`, 300); await haz(`R.campo('Superficie', '${sup}');`, 300); }, visita: [] },
    { clave: 'PEG', corto: 'Guardabosques', sigla: 'PEG', sup: [1, 1, 1], visita: null },
  ].filter((p) => !process.env.SOLO || process.env.SOLO.split(',').includes(p.clave));
  const GENTE = ['Ana Ejemplo Arriaga', 'Bruno Ejemplo Barrera', 'Carla Ejemplo Cedillo'].map((x) => x.split(' ')), CURPS = ['EEAA850315MMCJRN0', 'EEBB790822HMCJRR0', 'EECC900101MMCJDR0'];

  for (const [np, P] of PROGRAMAS.entries()) {
    const primero = np === 0, peg = P.clave === 'PEG', cierra = ['CC', 'PSAHEM'].includes(P.clave);
    console.log(`\n${P.clave}`);
    // ---------- Convocatoria: crear, publicar y consultarla sin cuenta
    let conv;
    if (!peg) {
      await entrar('ejecutora'); await ir('/configuracion/nueva'); await haz(`document.querySelector('.opcion.${P.clave} input').click();`, 900);
      await haz(`R.boton('Guardar borrador');`, 1200); await hay('Eliminar borrador');
      await haz(`const f = document.querySelectorAll('input[type=file]'); R.archivo(f[0], 'Convocatoria.pdf');`, 900); await haz(`R.campo('Convocatoria: nombre', 'Segunda convocatoria 2026 ${P.corto}');`, 200);
      if (primero) await foto('m01_crear_convocatoria');
      await haz(`R.boton('Publicar convocatoria');`, 1300); await hay('quedó publicada'); conv = await id(); if (primero) await foto('m02_publicar_convocatoria', 1500);
    } else { conv = (await fetch(URL + '/api/publico/convocatoria').then((r) => r.json())).convocatorias.find((x) => x.programa === 'PEG' && x.recepcion.abierta).id; }
    await entrar(); await ir(`/programas/${P.clave}`); await hay('Llenar mi solicitud'); await ir(`/convocatorias/${conv}`); await hay('Documentos que se piden'); if (primero) await foto('m03_convocatoria');

    // ---------- Tres solicitudes en línea con sus documentos adjuntos
    const claves = [];
    for (let i = 0; i < 3; i++) {
      await ir(`/solicitud-en-linea?convocatoria=${conv}`); await hay('Estás aplicando'); const [n, a, m] = GENTE[i], curp = CURPS[i] + (np + 1);
      if (peg) { await llenar([['Nombre del núcleo agrario', `Ejido de ejemplo ${i + 1}`], ['CURP de quien representa', curp]]); await persona('Presidencia del comisariado', GENTE[i]); await persona('Persona propuesta', GENTE[(i + 1) % 3]); await llenar([['CURP de la persona propuesta', CURPS[(i + 1) % 3] + '9'], ['Identificación', 'Credencial'], ['Superficie forestal', '350']]); }
      else { await persona('', [n, a, m]); await persona('Segunda persona beneficiaria', ['Diana', 'Ejemplo', 'Durán']); await llenar([['CURP', curp], ['Correo', 'persona@ejemplo.mx']]); }
      await haz(`R.casilla('${peg ? 'Pueblos indígenas' : 'Mujeres o pueblos'}');`, 100); await haz(`R.casilla('${peg ? 'Mujeres o grupo' : 'Personas afromexicanas'}');`, 100);
      await llenar([['Nombre del predio', `Paraje de ejemplo ${i + 1}`], ['Municipio', 'Texcoco']]); if (!peg) { await P.conceptos(P.sup[i]); await haz(`for (const s of document.querySelectorAll('.concepto select')) if (!s.value) R.poner(s, s.options[1].value);`, 300); }
      await espera(500); await haz(`for (const x of document.querySelectorAll('.docs input[type=file]')) R.archivo(x, 'documento.pdf');`, 2200); await hay('adjuntos');
      if (primero && !i) await foto('m04_solicitud_en_linea'); if (primero && i === 1) await haz(`R.boton('Quitar');`, 200);   // a la segunda le falta un documento
      await haz(`R.boton('Guardar mi solicitud');`, 1500); await hay('Tu solicitud quedó guardada'); claves.push(await texto('.clave-pre'));
      if (primero && i === 1) await foto('m05_preregistro');
      if (!i && (primero || peg)) { await haz(`R.boton('Ver mi Solicitud Única');`, 900); await foto(peg ? 'm07_formato_guardabosques' : 'm06_formato_oficial'); }
    }

    // ---------- Ventanilla: recibir, validar documento por documento, aviso, corrección en línea, turno y visita
    await entrar('ventanilla.texcoco'); const folios = [], ids = [];
    for (let i = 0; i < 3; i++) {
      await ir('/solicitudes/nueva'); if (primero && !i) await hay(claves[0]);
      await haz(`R.campo('Clave de pre-registro', '${claves[i]}');`, 150); await haz(`R.boton('Buscar');`, 1300); await hay('Se cargó el pre-registro'); if (primero && i === 1) await foto('m08_recibir_solicitud');
      await haz(`R.boton('Recibir solicitud');`, 1700); await hay('Solicitud recibida'); folios.push(await texto('h1.folio')); ids.push(await id());
      if (!i) { // el primer documento no es válido: se avisa y la persona lo corrige en línea
        await haz(`document.querySelectorAll('.validacion tbody tr').forEach((t, j) => t.querySelectorAll('input[type=radio]')[j === 0 ? 1 : 0].click());`, 300); await haz(`R.poner(document.querySelector('.motivo input'), 'La identificación no está vigente');`, 200);
        await haz(`R.boton('Guardar validación');`, 1300); await hay('persona solicitante notificada'); if (primero) await foto('m09_revisar_solicitud');
        await entrar(); await ir(`/consulta?folio=${folios[0]}`); await hay('La identificación no está vigente'); await haz(`R.campo('Tu clave de pre-registro', '${claves[0]}');`, 300); await haz(`R.archivo(document.querySelector('.docs input[type=file]'), 'corregido.pdf');`, 1500);
        await hay('Documento recibido'); await js(`if (document.querySelector('.docs')) throw new Error('el documento corregido no se recibió'); 1`);
        await entrar('ventanilla.texcoco'); await ir(`/solicitudes/${ids[0]}`); await haz(`document.querySelectorAll('.validacion tbody tr').forEach((t) => t.querySelector('input[type=radio]').click());`, 300); await haz(`R.boton('Guardar validación');`, 1300);
      } else { await haz(`const b = [...document.querySelectorAll('button')].find((x) => x.textContent.startsWith('Marcar todos')); if (b) b.click();`, 300); await haz(`document.querySelectorAll('.validacion tbody tr').forEach((t) => t.querySelector('input[type=radio]').click());`, 300); await haz(`R.boton('Guardar validación');`, 1300); }
      await hay('ya puedes turnar'); await haz(`R.boton('Turnar al área responsable');`, 1100); await hay('Expediente turnado');
      if (P.visita) {
        await haz(`R.boton('Registrar la visita');`); await persona('Quién hizo la visita', ['Elena', 'Ejemplo', 'Espinosa']); await llenar([['Superficie medida', String(P.sup[i])], ...P.visita, ['Vértices del polígono', VERTICES]]); await espera(200);
        if (primero && !i) await foto('m11_visita', 1500, '.tarjeta:has(.croquis)'); await haz(`R.boton('Guardar la visita');`, 1100); await hay('ha medidas');
      }
    }
    console.log('  folios', folios.join(' ')); await ir('/solicitudes'); await hay(folios[0]); if (primero) await foto('m10_bandeja', 1400);

    // ---------- Dictámenes: dos solicitudes cumplen y la tercera no
    await entrar('area.tecnica');
    for (let i = 0; i < 3; i++) {
      await elegirEn('/dictamen', 'Programa', P.corto); await abrir(folios[i]); await haz(`document.querySelectorAll('.puntos-j tbody tr').forEach((t, j) => { const no = ${i === 2} && j === 0; t.querySelectorAll('input[type=radio]')[no ? 1 : 0].click(); });`, 300);
      if (i === 2) await haz(`R.poner(document.querySelector('.puntos-j tbody tr input:not([type=radio])'), 'No corresponde con la solicitud');`, 200);
      else await haz(`document.querySelectorAll('td.panel select').forEach((s) => s.value === '' && R.poner(s, '${i}'));`, 400);
      if (i !== 2) await js(`if ([...document.querySelectorAll('td.panel select')].some((s) => s.value === '')) throw new Error('quedó un criterio sin calificar'); 1`);
      if (i === 2) await haz(`document.querySelectorAll('td.panel select').forEach((s) => s.value === '' && R.poner(s, '0'));`, 200);
      await haz(`R.boton('Emitir dictamen');`, 1300); await js(`if (!document.querySelector('.dictamen-final')) throw new Error('no se emitió el dictamen técnico: ' + [...document.querySelectorAll('.error')].map((x) => x.textContent).join(' | ')); 1`); if (primero && !i) await foto('m13_dictamen_tecnico');
      if (!i) console.log('  técnico:', await texto('.dictamen-final'));
    }
    await entrar('juridica');
    for (let i = 0; i < 3; i++) {
      await elegirEn('/dictamen', 'Programa', P.corto); await abrir(folios[i]); await haz(`document.querySelectorAll('.puntos-j tbody tr').forEach((t) => t.querySelector('input[type=radio]').click());`, 300); await haz(`R.boton('Emitir dictamen');`, 1300);
      await js(`if (!document.querySelector('.dictamen-final')) throw new Error('no se emitió el dictamen jurídico: ' + [...document.querySelectorAll('.error')].map((x) => x.textContent).join(' | ')); 1`); if (primero && !i) await foto('m14_dictamen_juridico');
    }

    // ---------- Comité: cierre de la recepción, listado, sesión con el presupuesto, acta y resultados
    const comite = async () => { await ir('/comite'); await haz(`R.boton('${P.corto}', '.filtros');`, 900); await haz(`const s = document.querySelector('main select'); R.poner(s, '${conv}');`, 900); };
    await entrar('ejecutora');
    if (cierra) { await comite(); await hay('El listado se emite cuando cierre la recepción'); await ir(`/configuracion/${conv}`); await haz(`R.boton('Cerrar la recepción');`, 300); await haz(`R.campo('Motivo', 'Se atendió la demanda de la convocatoria', '.panel-apoyo');`, 150); await haz(`R.boton('Confirmar el cierre');`, 1200); await hay('La recepción quedó cerrada'); }
    await comite();
    const trabada = await js(`document.querySelector('main').textContent.includes('Registrar la sesión') || document.querySelector('main').textContent.includes('Publicar resultados') && !document.querySelector('main').textContent.includes('Emitir el listado')`); if (trabada) throw new Error('hay una sesión anterior sin terminar');
    await haz(`R.boton('Emitir el listado preliminar');`, 1400); await hay('Listado emitido'); await hay('Solicitudes no factibles'); if (primero) await foto('m15_listado_preliminar');
    await llenar([['Lugar o plataforma', 'Conjunto SEDAGRO, Metepec']], '.panel-apoyo'); await haz(`R.boton('Convocar', '.panel-apoyo');`, 1500); await hay('Sesión ordinaria');
    await haz(`[...document.querySelectorAll('button')].filter((b) => b.textContent === 'Marcar todos').forEach((b) => b.click());`, 300); await haz(`document.querySelectorAll('.asistentes input').forEach((c) => !c.checked && c.click());`, 300);
    if (await js(`document.querySelector('main').textContent.includes('Vocales del comité')`)) await llenar([['Vocales del comité', '4'], ['Vocales presentes', '3']]);
    const montos = await js(`[...document.querySelectorAll('main table')].slice(0, 1).flatMap((t) => [...t.querySelectorAll('tbody tr')].map((r) => Number(r.lastElementChild.textContent.replace(/[^\\d.]/g, ''))))`);
    // alcanza para todas menos una, que queda en lista de espera
    const presupuesto = peg ? montos.slice(1).reduce((x, y) => x + y, 0) : montos[0]; if (presupuesto > 0) { await llenar([['Presupuesto disponible', String(presupuesto)]]); await haz(`R.boton('Generar las listas');`, 1200); await hay('Lista de espera'); }
    console.log('  montos', montos.join(' '), '· presupuesto', presupuesto);
    await llenar([['Número de acuerdo', `${P.sigla}-01/2026`]]); await espera(200); if (primero) await foto('m16_sesion_comite');
    await haz(`R.boton('Registrar la sesión');`, 1500); await hay('Listas aprobadas'); if (primero) await foto('m17_listas');
    await haz(`R.boton('Imprimir y adjuntar el acta');`, 1200); await hay('Acta de la sesión'); await haz(`R.archivo(document.querySelector('input[type=file]'), 'acta_firmada.pdf');`, 1300); await hay('acta_firmada.pdf');
    await comite(); await haz(`R.boton('Publicar resultados');`, 1700); await hay('Sesiones anteriores');
    await entrar(); await ir('/resultados'); await hay(folios[0]); if (primero) await foto('m18_resultados', 1700);
    await ir(`/consulta?folio=${folios[2]}`); await hay('No factible');

    // ---------- El apoyo: contrato, firma, pagos, informe, verificación y cierre
    let folio = folios[0];
    const A = (b, ms = 1200) => haz(`R.boton(${JSON.stringify(b)}, R.apoyo('${folio}'));`, ms), G = () => haz(`R.boton('Guardar', '.panel-apoyo');`, 1200), como = async (u) => { await entrar(u); await ir('/apoyos'); };
    const firmar = async () => {
      await como('area.tecnica'); await A('Generar el contrato');
      await como('ventanilla.texcoco'); await A('Notificar', 400); await G(); await A('Registrar la firma', 400); await haz(`const c = document.querySelector('.panel-apoyo input[type=checkbox]'); if (c) c.click();`, 200); if (primero) await foto('m21_contrato', 1200); await G();
    };
    const pagar = async (u = 'area.tecnica') => { await como(u); await A('Solicitar'); await como('finanzas'); await A('Dispersar', 400); if (P.clave === 'PSAHEM') await js(`if (document.querySelector('.panel-apoyo select').options.length !== 1) throw new Error('PSAHEM solo paga con cheque'); 1`); if (primero) await foto('m22_dispersion', 1200); await G(); await como('ventanilla.texcoco'); await A('Confirmar'); };
    await firmar();
    if (peg) {   // cada trimestre: la Delegación registra los reportes mensuales y se paga; al final, el informe del núcleo agrario
      for (let k = 1; k <= 4; k++) { await como('ventanilla.texcoco'); await A('Registrar los reportes', 400); await G(); await pagar(); }
      await como('ventanilla.texcoco'); await A('Recibir la evidencia d');
    } else {
      if (P.clave === 'PLAN') { await como('area.tecnica'); await haz(`R.boton('Todos', '.filtros');`); await A('Emitir el vale', 400); await llenar([['Especie', 'Pinus greggii'], ['Piezas', '3000'], ['Vivero', 'Vivero de PROBOSQUE en Metepec']], '.panel-apoyo'); await foto('m20_vale_planta', 1300, '.apoyo:has(.panel-apoyo)'); await haz(`R.boton('Emitir el vale', '.panel-apoyo');`, 1200); await como('ventanilla.texcoco'); await haz(`R.boton('Todos', '.filtros');`); await A('Registrar la entrega de planta'); }
      await pagar(); await como('ventanilla.texcoco'); await A('Recibir el informe final'); await A('Registrar la verificación', 400); await haz(`R.campo('Superficie con actividades', '100', '.panel-apoyo');`, 100); await haz(`R.casilla('Hay minuta', '.panel-apoyo');`, 200); if (primero) await foto('m23_comprobar_verificar', 1200); await G();
      await pagar();
    }
    await como('ventanilla.texcoco'); await haz(`R.boton('Todos', '.filtros');`); await js(`const s = R.apoyo('${folio}').querySelector('.estado').textContent; if (s !== 'Cerrado') throw new Error('no cerró: ' + R.apoyo('${folio}').innerText); 1`); await haz(`R.boton('Cerrados', '.filtros');`); await hay(folio); await js(`if (R.apoyo('${folio}').querySelector('.estado').textContent !== 'Cerrado') throw new Error('no cerró: ' + R.apoyo('${folio}').querySelector('.estado').textContent); 1`);
    await entrar(); await ir(`/consulta?folio=${folio}`); await hay('Acuses'); if (primero) await foto('m12_consulta'); console.log('  cerrado', folio, '·', await js(`[...document.querySelectorAll('.pasos li')].map((x) => x.className + ':' + x.querySelector('b').textContent).join(', ')`));
    if (primero) { await haz(`document.querySelector('.expediente a.sello').click();`, 1200); await hay('Acuse auténtico'); await foto('m27_verificar_acuse'); }
  }

  if (PROGRAMAS.some((p) => p.clave === 'PEG')) {
    // ---------- Baja de una persona con acuerdo del comité y reasignación a la siguiente de la lista de espera
    const peg = async () => { await ir('/comite'); await haz(`R.boton('Guardabosques', '.filtros');`, 900); await haz(`const s = document.querySelector('main select'), o = [...s.options].find((x) => x.textContent.includes('2026')); R.poner(s, o.value);`, 900); };
    await entrar('ejecutora'); await ir('/apoyos'); await haz(`R.campo('Programa', 'Guardabosques');`, 200); await haz(`R.boton('En curso', '.filtros');`); await haz(`R.boton('Dar de baja', R.apoyo('PB2608003'));`); await llenar([['Causa de la baja', 'Renuncia voluntaria'], ['Acuerdo del comité', 'PEG-02/2026']], '.panel-apoyo'); await haz(`R.boton('Confirmar la baja', '.panel-apoyo');`, 1200);
    await peg(); await hay('Reasignar presupuesto liberado'); await haz(`R.campo('Acuerdo del comité que autoriza', 'PEG-03/2026');`, 200); const espera1 = await texto('.tarjeta b.mono'); await haz(`R.boton('Reasignar al siguiente');`, 1400); await js(`if (document.querySelector('.error')) throw new Error(document.querySelector('.error').textContent); 1`);
    await ir('/apoyos'); await haz(`R.boton('En curso', '.filtros');`); await hay(espera1); console.log('  reasignado', espera1);
    // ---------- Fe de erratas en una convocatoria publicada
    const conv = (await fetch(URL + '/api/publico/convocatoria').then((r) => r.json())).convocatorias.find((x) => x.programa === 'PEG' && x.recepcion.abierta).id;
    await ir(`/configuracion/${conv}`); await js(`if ([...document.querySelectorAll('button')].some((b) => /Guardar|Eliminar/.test(b.textContent))) throw new Error('una convocatoria publicada no se edita'); 1`);
    await haz(`R.boton('Registrar fe de erratas');`, 300); await llenar([['Dato que se corrige', 'Fecha de cierre'], ['Debe decir', '2026-12-30'], ['Motivo', 'Cierre administrativo del ejercicio'], ['Número de oficio', 'OF-123/2026']], '.panel-apoyo'); await haz(`R.boton('Publicar fe de erratas');`, 1200); await hay('La fe de erratas quedó publicada');
    await entrar(); await ir(`/convocatorias/${conv}`); await hay('Debe decir'); await hay('30 de diciembre de 2026');
    // ---------- Captura directa en ventanilla, con documentos en papel y uno que falta
    await entrar('ventanilla.toluca'); await ir('/solicitudes/nueva'); await hay('PRE-EJEMPLO'); await haz(`document.querySelector('.opcion.PEG input').click();`, 1000);
    await llenar([['Nombre del núcleo agrario', 'Ejido capturado en ventanilla'], ['CURP de quien representa', 'EEFF700101HMCJRL05']]); await persona('Presidencia del comisariado', ['Fabio', 'Ejemplo', 'Flores']); await persona('Persona propuesta', ['Gala', 'Ejemplo', 'García']); await llenar([['CURP de la persona propuesta', 'EEGG990101MMCJRL08'], ['Nombre del predio', 'Paraje de ventanilla'], ['Municipio', 'Toluca']]);
    await espera(500); await haz(`const c = [...document.querySelectorAll('.docs input[type=checkbox]')]; c.slice(1).forEach((x) => x.click());`, 400); await haz(`R.boton('Recibir solicitud');`, 1600); await hay('Solicitud recibida'); await hay('Documentos por entregar a más tardar'); console.log('  ventanilla', await texto('h1.folio'));
  }
  if (!process.env.SOLO) {
    // ---------- Baja con reintegro, reasignación, padrón, informe y tablero
    await entrar('ejecutora'); await ir('/apoyos'); await haz(`R.boton('Bajas', '.filtros');`); await hay('Por reintegrar'); await foto('m24_bajas', 1300); await haz(`R.boton('Registrar el depósito');`, 1200); await hay('Reintegrado');
    await ir('/padron'); await hay('Padrón'); await foto('m19_padron', 1500); await ir('/informe'); await haz(`R.boton('Emitir');`, 1300); await hay('Emitido el'); await foto('m25_informe'); await ir('/tablero'); await foto('m26_tablero', 2400);
  }
  if (!process.env.SOLO || process.env.SOLO.includes('CALC')) {
    // ---------- La calculadora: un predio que cumple y otro que no llega a la densidad mínima
    await entrar('area.tecnica'); await ir('/calculadora'); await hay('Calculadora de masa forestal'); await haz(`const s = document.querySelector('main select'); R.poner(s, [...s.options].find((o) => o.textContent.includes('Capturando Carbono')).value);`, 500);
    await llenar([['Superficie del predio', '10'], ['Número de árboles', '4000']]); await espera(700); await hay('el mínimo para esta zona es 60%');
    await llenar([['Número de árboles', '7000']]); await espera(700); await hay('70'); await hay('$20,000'); await foto('m28_calculadora');
  }
  const angostas = [], enCelular = async (rutas) => { for (const r of rutas) { await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 1, mobile: true }); await ir(r); if (await js(`document.documentElement.scrollWidth > 376`)) angostas.push(r + ' ' + await js(`[...document.querySelectorAll('main *')].filter((x) => x.getBoundingClientRect().right > 376).slice(0, 4).map((x) => x.tagName + '.' + x.className).join(' ')`)); } await medida(820); };
  await entrar(); await enCelular(['/', '/programas/PEG', '/convocatorias/4', '/solicitud-en-linea', '/solicitud-en-linea?convocatoria=4', '/consulta', '/resultados', '/verificar']);
  await entrar('ventanilla.texcoco'); await enCelular(['/solicitudes', '/solicitudes/nueva', '/solicitudes/1', '/solicitudes/1/formato', '/apoyos']);
  await entrar('area.tecnica'); await enCelular(['/dictamen', '/calculadora', '/padron']);
  await entrar('ejecutora'); await enCelular(['/comite', '/informe', '/tablero', '/configuracion', '/configuracion/nueva', '/configuracion/1', '/administracion']);
  if (angostas.length) throw new Error('se salen de ancho en celular: ' + angostas.join(', '));
  if (fallas.length) throw new Error('errores en la consola: ' + fallas.join(' | '));
  console.log('recorrido completo'); ws.close(); edge.kill();
})().catch(async (e) => { console.error('FALLA', e.message); await globalThis.retrato?.(); edge?.kill(); process.exit(1); });
