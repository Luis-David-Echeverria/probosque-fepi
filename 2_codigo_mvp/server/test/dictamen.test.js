// Pruebas de dictaminación, asignación y resultados (HU-08, HU-09, HU-12 y HU-13), con una base en memoria.
import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir } from '../src/db.js';
import { crearApp } from '../src/app.js';
import { levantar } from '../utiles/pruebas.js';
import { puntaje, asignar, hoyReal } from '../src/reglas.js';
import { CRITERIOS_2026 } from '../src/semilla.js';

const criterios = CRITERIOS_2026.PSAHEM.map(([numero, texto, opciones]) => ({ numero, texto, opciones }));
const todas = (indice) => Object.fromEntries(criterios.map((c) => [c.numero, indice]));
const { api, T, con, pedir, turnar, estado, visitar, tecnico, juridico, aprobar } = await levantar(test), { toluca, area, ejecutora } = T, alta = con('PSA-ALTA');
async function turnada(nombre, superficie, fecha) {   // una solicitud completa y turnada
  const s = await turnar(pedir(nombre, 'PSA-ALTA', superficie, { fecha_recepcion: fecha }));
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
test('RN-9: lo que solo entrega planta no gasta presupuesto ni se queda en espera (PLAN-027, PLAN-030)', () => {
  const r = asignar([{ folio: 'A', puntos: 3, fecha: '2026-02-12', monto: 100 }, { folio: 'B', puntos: 1, fecha: '2026-02-03', monto: 0 }], 50);
  assert.deepEqual(r.lista.map((x) => [x.folio, x.lista]), [['A', 'espera'], ['B', 'beneficiaria']]);
});
test('Cada programa tiene sus criterios de prioridad (CC-081, PLAN-063, PSAH-032, PEGR-031)', () => {
  assert.deepEqual(Object.entries(CRITERIOS_2026).map(([k, l]) => [k, l.length, l.reduce((s, [, , o]) => s + Math.max(...o.map((x) => x[1])), 0)]), [['PSAHEM', 12, 100], ['PEG', 9, 42], ['CC', 9, 9], ['PLAN', 6, 6]]);
});

test('HU-08: el dictamen técnico revisa cada punto, pide calificar la tabla y el resultado sale al final; solo lo emite el área responsable', async () => {
  const ruta = `/dictamen/${uno.id}/tecnico/${alta}`;
  assert.equal((await api(ruta, { method: 'PUT', token: toluca, body: {} })).estado, 403);
  assert.match((await api(ruta, { method: 'PUT', token: area, body: { puntos: { identidad: true } } })).datos.error, /Falta revisar 5 puntos/);
  assert.match((await tecnico(uno, alta, { respuestas: { 1: 0 } })).datos.error, /criterios 2, 3/);
  assert.equal((await tecnico(uno, alta, { sup_factible: 120 })).estado, 400);   // más de lo solicitado
  assert.deepEqual((await tecnico(uno, alta, { respuestas: todas(1) })).datos, { ok: true, resultado: 'factible', puntos: 58, motivo: null });
  assert.equal((await tecnico(dos, alta)).datos.puntos, 100);
  const no = (await tecnico(tres, alta, { fallan: ['incendios'] })).datos; assert.equal(no.resultado, 'no_factible'); assert.match(no.motivo, /^No cumple: sin áreas afectadas por incendios/);
  const f = (await api('/dictamen', { token: area })).datos.filas, de = (s) => f.find((x) => x.id === s.id);   // ya dictaminadas siguen en la lista, con la redacción del dictamen
  assert.match(de(dos).textos.tecnico, /Todos se cumplen, por lo que se considera FACTIBLE\.$/); assert.match(de(tres).textos.tecnico, /por lo que se considera NO FACTIBLE\.$/);
});
test('El dictamen jurídico revisa cada punto, y lo que no tiene sus dos dictámenes no detiene al comité', async () => {
  assert.equal((await api(`/dictamen/${uno.id}/juridico`, { method: 'PUT', token: area, body: {} })).estado, 403);
  const incompleto = await api(`/dictamen/${uno.id}/juridico`, { method: 'PUT', token: T.juridica, body: { puntos: { propiedad: true } } });
  assert.equal(incompleto.estado, 400); assert.match(incompleto.datos.error, /Falta revisar 3 puntos/);
  assert.match((await api(`/dictamen/${uno.id}/juridico`, { method: 'PUT', token: T.juridica, body: { puntos: { propiedad: true, plano: true, litigio: false, incumplidas: true } } })).datos.error, /observación/);
  assert.equal((await juridico(uno, ['litigio'])).datos.resultado, 'no_procedente');
  assert.match((await api('/dictamen', { token: area })).datos.filas.find((f) => f.id === uno.id).motivo_juridico, /No cumple: sin conflictos ni litigios/);
  await assert.rejects(aprobar('PSAHEM', 400000, 'CT-01/2026'), /primero cierra la recepción/);   // CONV-092
  for (const s of [uno, dos, tres]) assert.equal((await juridico(s)).datos.resultado, 'procedente');
  await turnada('Persona de prueba Cuatro', 30, '2026-03-06');                                     // sin dictámenes: se queda para otra sesión
  await estado('PSAHEM', 'cerrada');
});
test('HU-12 y HU-13: con presupuesto para una sola, gana el puntaje más alto, la otra queda en espera y los totales publicados salen de los registros', async () => {
  assert.equal((await api('/publico/resultados')).datos.length, 0);
  await aprobar('PSAHEM', 400000, 'CT-01/2026');
  const [r] = (await api('/publico/resultados')).datos;
  assert.deepEqual(r.beneficiarias.map((f) => [f.folio, f.monto]), [[dos.folio, 350000]]);
  assert.deepEqual(r.espera.map((f) => f.folio), [uno.folio]); assert.deepEqual(r.no_factibles.map((f) => f.folio), [tres.folio]);
  assert.deepEqual(r.totales, { beneficiarias: 1, superficie: 100, monto: 350000, espera: 1, monto_espera: 350000 });
  assert.ok(!JSON.stringify(r).includes('Persona de prueba'));
  assert.equal((await api(`/publico/folio/${dos.folio}`)).datos.resultado[0].lista, 'beneficiaria');
  assert.equal((await api(`/dictamen/${uno.id}/tecnico/${alta}`, { method: 'PUT', token: area, body: {} })).estado, 400);
  await assert.rejects(aprobar('PSAHEM', 900000, 'CT-02/2026'), /Todavía no hay solicitudes con sus dos dictámenes/);
});
test('El tablero cuenta las solicitudes por Delegación y por programa', async () => {
  const t = (await api('/tablero', { token: ejecutora })).datos;
  assert.equal(t.total, 4); assert.equal(t.porDelegacion.find((d) => d.nombre === 'Toluca').turnada, 4);
  assert.equal(t.porPrograma[0].superficie, 280);
});
test('Los datos de ejemplo se cargan completos y con las mismas reglas', async () => {
  const { cargarEjemplo, avanzarEjemplo } = await import('../src/ejemplo.js'), otra = await abrir(null); await cargarEjemplo(otra);
  const q = async (sql) => (await otra.query(sql)).rows, s = crearApp(otra).locals.servicios; await avanzarEjemplo(otra, s);
  // al menos cinco solicitudes dictaminadas de cada programa, para que el comité tenga qué repartir
  const listas = await q(`select k.programa, count(*)::int as n from solicitud_conceptos sc join solicitudes s on s.id=sc.solicitud_id join conceptos k on k.id=sc.concepto_id join convocatorias c on c.id=s.convocatoria_id
    where c.ejercicio=2026 and sc.tecnico is not null and s.juridico is not null group by 1 order by 1`);
  assert.deepEqual(listas.map((x) => [x.programa, x.n]), [['CC', 6], ['PEG', 5], ['PLAN', 6], ['PSAHEM', 8]]);
  assert.deepEqual((await s.cargar('', [], '2026-03-26')).map((a) => [a.municipio, a.etapa.clave]), [['Toluca', 'cerrado'], ['Lerma', 'cerrado'], ['Metepec', 'verificar'], ['Texcoco', 'cerrado'], ['Atlacomulco', 'reintegro'],
    ['Zacualpan', 'cerrado'], ['Amanalco', 'comprobar'], ['Villa del Carbón', 'dispersar'], ['Temoaya', 'reportes'], ['Ocuilan', 'dispersar']]);
  assert.deepEqual((await q(`select programa, fecha from sesiones_comite where estado='convocada'`)), [{ programa: 'PLAN', fecha: hoyReal() }]);
  assert.equal((await q(`select 1 from ajustes where clave='fecha_simulada'`)).length, 0);   // al terminar, el sistema trabaja con la fecha real
  await otra.close();
});
