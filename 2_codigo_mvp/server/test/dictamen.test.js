// Pruebas de dictaminación, asignación y resultados (HU-30, HU-31, HU-34, HU-35, HU-36), con una base en memoria.
import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir } from '../src/db.js';
import { crearApp } from '../src/app.js';
import { puntaje, asignar } from '../src/reglas.js';
import { CLAVE_DEMO, CRITERIOS_2026 } from '../src/semilla.js';

const criterios = CRITERIOS_2026.PSAHEM.map(([numero, texto, opciones]) => ({ numero, texto, opciones }));
const todas = (indice) => Object.fromEntries(criterios.map((c) => [c.numero, indice]));
const db = await abrir(null);
const srv = crearApp(db).listen(0);
const base = `http://localhost:${srv.address().port}/api`;
test.after(() => { srv.close(); return db.close(); });
async function api(ruta, { token, ...o } = {}) {
  const r = await fetch(base + ruta, { ...o, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: o.body && JSON.stringify(o.body) });
  return { estado: r.status, datos: await r.json() };
}
const entrar = async (usuario) => (await api('/login', { method: 'POST', body: { usuario, clave: CLAVE_DEMO } })).datos.token;
const toluca = await entrar('ventanilla.toluca'), area = await entrar('area.tecnica'), juridica = await entrar('juridica'), ejecutora = await entrar('ejecutora');
const cat = (await api('/catalogos', { token: toluca })).datos;
const alta = cat.conceptos.find((k) => k.clave === 'PSA-ALTA').id;
async function turnada(nombre, superficie, fecha) {   // una solicitud completa y turnada
  const s = (await api('/solicitudes', { method: 'POST', token: toluca, body: { tipo: 'propietario', nombre, predio: 'Predio de prueba', municipio_id: cat.municipios.find((m) => m.nombre === 'Toluca').id,
    conceptos: [{ id: alta, superficie }], entregados: [1, 2, 3, 4], fecha_recepcion: fecha } })).datos;
  await api(`/solicitudes/${s.id}/turnar`, { method: 'POST', token: toluca });
  return s;
}
const uno = await turnada('Persona de prueba Uno', 100, '2026-03-03'), dos = await turnada('Persona de prueba Dos', 100, '2026-03-04'), tres = await turnada('Persona de prueba Tres', 50, '2026-03-05');

test('RN-8: la tabla de puntos de PSAHEM tiene 12 criterios y un máximo de 100 puntos (PSAH-035)', () => {
  assert.equal(criterios.length, 12);
  assert.deepEqual(puntaje(criterios, todas(0)), { puntos: 100, faltan: [], maximo: 100 });
  assert.deepEqual(puntaje(criterios, { 1: 0 }).faltan.length, 11);
});
test('RN-9: se asigna del puntaje más alto hacia abajo, el empate lo decide la fecha de registro y lo que no alcanza va a lista de espera (PSAH-036, PSAH-037)', () => {
  const f = (folio, puntos, fecha, monto) => ({ folio, puntos, fecha, monto });
  const r = asignar([f('A', 70, '2026-02-10', 400), f('B', 90, '2026-02-12', 500), f('C', 70, '2026-02-05', 300), f('D', 60, '2026-02-01', 100)], 900);
  assert.deepEqual(r.lista.map((x) => [x.folio, x.lista]), [['B', 'beneficiaria'], ['C', 'beneficiaria'], ['A', 'espera'], ['D', 'espera']]);
  assert.deepEqual([r.asignado, r.en_espera, r.disponible], [800, 500, 100]);
});
test('RN-9: sin tabla de puntos publicada cuenta el orden de recepción (CC-039, PLAN-064)', () => {
  const r = asignar([{ folio: 'B', puntos: null, fecha: '2026-02-12', monto: 10 }, { folio: 'A', puntos: null, fecha: '2026-02-03', monto: 10 }], 10);
  assert.deepEqual(r.lista.map((x) => [x.folio, x.lista]), [['A', 'beneficiaria'], ['B', 'espera']]);
});


test('HU-30: el dictamen técnico pide calificar toda la tabla y guarda el puntaje; solo lo emite el área responsable', async () => {
  const ruta = `/dictamen/${uno.id}/tecnico/${alta}`;
  assert.equal((await api(ruta, { method: 'PUT', token: toluca, body: {} })).estado, 403);
  const incompleto = await api(ruta, { method: 'PUT', token: area, body: { factible: true, sup_factible: 100, respuestas: { 1: 0 } } });
  assert.equal(incompleto.estado, 400); assert.match(incompleto.datos.error, /criterios/);
  assert.equal((await api(ruta, { method: 'PUT', token: area, body: { factible: true, sup_factible: 120, respuestas: todas(0) } })).estado, 400);   // más de lo solicitado
  assert.equal((await api(ruta, { method: 'PUT', token: area, body: { factible: true, sup_factible: 100, respuestas: todas(1) } })).datos.puntos, 58);
  assert.equal((await api(`/dictamen/${dos.id}/tecnico/${alta}`, { method: 'PUT', token: area, body: { factible: true, sup_factible: 100, respuestas: todas(0) } })).datos.puntos, 100);
  assert.equal((await api(`/dictamen/${tres.id}/tecnico/${alta}`, { method: 'PUT', token: area, body: { factible: false, motivo: 'Cobertura menor al mínimo' } })).estado, 200);
});
test('HU-31 y HU-34: el dictamen jurídico va por separado, y no se asigna mientras falte un dictamen', async () => {
  assert.equal((await api(`/dictamen/${uno.id}/juridico`, { method: 'PUT', token: area, body: { procedente: true } })).estado, 403);
  for (const s of [uno, dos]) assert.equal((await api(`/dictamen/${s.id}/juridico`, { method: 'PUT', token: juridica, body: { procedente: true } })).estado, 200);
  const falta = await api('/asignacion/PSAHEM', { method: 'POST', token: ejecutora, body: { presupuesto: 400000, acuerdo: 'CT-01/2026' } });
  assert.equal(falta.estado, 400); assert.match(falta.datos.error, /Faltan dictámenes/);
  assert.equal((await api(`/dictamen/${tres.id}/juridico`, { method: 'PUT', token: juridica, body: { procedente: true } })).estado, 200);
});
test('HU-34, HU-35 y HU-36: con presupuesto para una sola, gana el puntaje más alto, la otra queda en espera y los totales publicados salen de los registros', async () => {
  assert.equal((await api('/publico/resultados')).datos.length, 0);
  assert.equal((await api('/asignacion/PSAHEM', { method: 'POST', token: ejecutora, body: { presupuesto: 400000, acuerdo: 'CT-01/2026' } })).estado, 201);
  const [r] = (await api('/publico/resultados')).datos;
  assert.deepEqual(r.beneficiarias.map((f) => [f.folio, f.monto]), [[dos.folio, 350000]]);
  assert.deepEqual(r.espera.map((f) => f.folio), [uno.folio]); assert.deepEqual(r.no_factibles.map((f) => f.folio), [tres.folio]);
  assert.deepEqual(r.totales, { beneficiarias: 1, superficie: 100, monto: 350000, espera: 1, monto_espera: 350000 });
  assert.ok(!JSON.stringify(r).includes('Persona de prueba'));
  assert.equal((await api(`/publico/folio/${dos.folio}`)).datos.resultado[0].lista, 'beneficiaria');
  assert.equal((await api(`/dictamen/${uno.id}/tecnico/${alta}`, { method: 'PUT', token: area, body: { factible: false, motivo: 'Cambio tardío' } })).estado, 400);
  assert.equal((await api('/asignacion/PSAHEM', { method: 'POST', token: ejecutora, body: { presupuesto: 900000, acuerdo: 'CT-02/2026' } })).estado, 400);
});
test('El tablero cuenta las solicitudes por Delegación y por programa', async () => {
  const t = (await api('/tablero', { token: ejecutora })).datos;
  assert.equal(t.total, 3); assert.equal(t.porDelegacion.find((d) => d.nombre === 'Toluca').turnada, 3);
  assert.equal(t.porPrograma[0].superficie, 250);
});
test('Los datos de ejemplo se cargan completos y con las mismas reglas', async () => {
  const otra = await abrir(null); await (await import('../src/ejemplo.js')).cargarEjemplo(otra);
  const n = async (sql) => (await otra.query(sql)).rows[0].n;
  assert.equal(await n('select count(*)::int as n from solicitudes'), 15);
  assert.equal(await n(`select count(*)::int as n from solicitud_conceptos where tecnico='factible' and puntos between 40 and 100`), 8);
  // la segunda parte deja Capturando Carbono publicado, con un apoyo cerrado, uno en pago y uno por notificar, y sus acuses
  const s = crearApp(otra).locals.servicios; await (await import('../src/ejemplo.js')).avanzarEjemplo(otra, s);
  assert.deepEqual((await s.cargar('', [], '2026-03-10')).map((a) => [a.municipio, a.etapa.clave]), [['Lerma', 'notificar'], ['Texcoco', 'cerrado'], ['Atlacomulco', 'recibido']]);
  assert.equal(await n(`select count(*)::int as n from constancias c join solicitudes s on s.id=c.solicitud_id join predios p on p.id=s.predio_id join municipios m on m.id=p.municipio_id where m.nombre='Texcoco'`), 14);
  await otra.close();
});
