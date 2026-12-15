// Pruebas de dictaminación, asignación y resultados (HU-30, HU-31, HU-34, HU-35, HU-36), con una base en memoria.
import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir } from '../src/db.js';
import { crearApp } from '../src/app.js';
import { levantar } from '../utiles/pruebas.js';
import { puntaje, asignar } from '../src/reglas.js';
import { CRITERIOS_2026 } from '../src/semilla.js';

const criterios = CRITERIOS_2026.PSAHEM.map(([numero, texto, opciones]) => ({ numero, texto, opciones }));
const todas = (indice) => Object.fromEntries(criterios.map((c) => [c.numero, indice]));
const { api, T, estado, visitar, juridico, aprobar } = await levantar(test), { toluca, area, ejecutora } = T;
const cat = (await api('/catalogos', { token: toluca })).datos;
const alta = cat.conceptos.find((k) => k.clave === 'PSA-ALTA').id;
async function turnada(nombre, superficie, fecha) {   // una solicitud completa y turnada
  const s = (await api('/solicitudes', { method: 'POST', token: toluca, body: { tipo: 'propietario', nombre, predio: 'Predio de prueba', municipio_id: cat.municipios.find((m) => m.nombre === 'Toluca').id,
    conceptos: [{ id: alta, superficie }], entregados: [1, 2, 3, 4], fecha_recepcion: fecha } })).datos;
  await api(`/solicitudes/${s.id}/turnar`, { method: 'POST', token: toluca });
  await visitar(s, { cobertura: 80 });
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
test('El dictamen jurídico revisa cada punto del expediente y no se puede ir al comité mientras falte un dictamen', async () => {
  assert.equal((await api(`/dictamen/${uno.id}/juridico`, { method: 'PUT', token: area, body: {} })).estado, 403);
  const incompleto = await api(`/dictamen/${uno.id}/juridico`, { method: 'PUT', token: T.juridica, body: { puntos: { propiedad: true } } });
  assert.equal(incompleto.estado, 400); assert.match(incompleto.datos.error, /Falta revisar 3 puntos/);
  assert.equal((await juridico(uno, ['litigio'])).datos.resultado, 'no_procedente');
  assert.match((await api('/dictamen', { token: area })).datos.filas.find((f) => f.id === uno.id).motivo_juridico, /No cumple: sin conflictos ni litigios/);
  for (const s of [uno, dos]) assert.equal((await juridico(s)).datos.resultado, 'procedente');
  await assert.rejects(aprobar('PSAHEM', 400000, 'CT-01/2026'), /primero cierra la recepción/);   // CONV-092
  await estado('cerrada');
  await assert.rejects(aprobar('PSAHEM', 400000, 'CT-01/2026'), /Faltan dictámenes en 1/);
  assert.equal((await juridico(tres)).estado, 200);
});
test('HU-34, HU-35 y HU-36: con presupuesto para una sola, gana el puntaje más alto, la otra queda en espera y los totales publicados salen de los registros', async () => {
  assert.equal((await api('/publico/resultados')).datos.length, 0);
  await aprobar('PSAHEM', 400000, 'CT-01/2026');
  const [r] = (await api('/publico/resultados')).datos;
  assert.deepEqual(r.beneficiarias.map((f) => [f.folio, f.monto]), [[dos.folio, 350000]]);
  assert.deepEqual(r.espera.map((f) => f.folio), [uno.folio]); assert.deepEqual(r.no_factibles.map((f) => f.folio), [tres.folio]);
  assert.deepEqual(r.totales, { beneficiarias: 1, superficie: 100, monto: 350000, espera: 1, monto_espera: 350000 });
  assert.ok(!JSON.stringify(r).includes('Persona de prueba'));
  assert.equal((await api(`/publico/folio/${dos.folio}`)).datos.resultado[0].lista, 'beneficiaria');
  assert.equal((await api(`/dictamen/${uno.id}/tecnico/${alta}`, { method: 'PUT', token: area, body: { factible: false, motivo: 'Cambio tardío' } })).estado, 400);
  await assert.rejects(aprobar('PSAHEM', 900000, 'CT-02/2026'), /No hay expedientes/);
});
test('El tablero cuenta las solicitudes por Delegación y por programa', async () => {
  const t = (await api('/tablero', { token: ejecutora })).datos;
  assert.equal(t.total, 3); assert.equal(t.porDelegacion.find((d) => d.nombre === 'Toluca').turnada, 3);
  assert.equal(t.porPrograma[0].superficie, 250);
});
test('Los datos de ejemplo se cargan completos y con las mismas reglas', async () => {
  const { cargarEjemplo, avanzarEjemplo } = await import('../src/ejemplo.js'), otra = await abrir(null); await cargarEjemplo(otra);
  const q = async (sql) => (await otra.query(sql)).rows, s = crearApp(otra).locals.servicios; await avanzarEjemplo(otra, s);
  // al menos cinco solicitudes dictaminadas de cada programa, para que el comité tenga qué repartir
  const listas = await q(`select k.programa, count(*)::int as n from solicitud_conceptos sc join solicitudes s on s.id=sc.solicitud_id join conceptos k on k.id=sc.concepto_id join convocatorias c on c.id=s.convocatoria_id
    where c.ejercicio=2026 and sc.tecnico is not null and s.juridico is not null group by 1 order by 1`);
  assert.deepEqual(listas.map((x) => [x.programa, x.n]), [['CC', 6], ['PEG', 5], ['PLAN', 6], ['PSAHEM', 8]]);
  assert.deepEqual((await s.cargar('', [], '2026-03-26')).map((a) => [a.municipio, a.etapa.clave]), [['Toluca', 'cerrado'], ['Lerma', 'cerrado'], ['Metepec', 'verificar'], ['Texcoco', 'cerrado'], ['Atlacomulco', 'reintegro'],
    ['Zacualpan', 'cerrado'], ['Amanalco', 'comprobar'], ['Villa del Carbón', 'dispersar']]);
  assert.deepEqual((await q('select programa, fecha, estado from sesiones_comite where convocatoria_id=(select id from convocatorias where ejercicio=2026)')), [{ programa: 'PLAN', fecha: '2026-03-26', estado: 'convocada' }]);
  await otra.close();
});
