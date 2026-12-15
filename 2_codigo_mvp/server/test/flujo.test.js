// Pruebas del flujo completo que pide cada servicio: convocatoria nueva, cierre, refrendo, visita, sesión del comité, Guardabosques, planta, padrón e informe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levantar } from '../utiles/pruebas.js';
import { areaPoligono, quorum, primeraSesion, limitePlanta, recepcion, montoPorReportes, etapa } from '../src/reglas.js';
import { COMITES } from '../src/semilla.js';

const { db, api, T, get, post, put, hoy, estado, visitar, juridico, aprobar, ASISTEN } = await levantar(test);
const cat = (await get('/catalogos', 'toluca')).datos, con = (clave) => cat.conceptos.find((k) => k.clave === clave).id, mun = (n) => cat.municipios.find((m) => m.nombre === n).id;
const base = (nombre, clave, superficie, extra = {}) => ({ tipo: 'propietario', nombre, predio: `Predio de ${nombre}`, municipio_id: mun('Toluca'), conceptos: [{ id: con(clave), superficie }], entregados: [1, 2, 3, 4, 10], fecha_recepcion: '2026-03-10', ...extra });
const recibir = async (b, quien = 'toluca') => (await post('/solicitudes', quien, b));
const turnada = async (b) => { const s = (await recibir(b)).datos; await post(`/solicitudes/${s.id}/turnar`, 'toluca'); return s; };
const apoyoDe = async (s) => (await get('/apoyos', 'ejecutora')).datos.find((a) => a.folio === s.folio);
const paso = (a, quien, body = {}) => post(`/apoyos/${a.id}/avanzar`, quien, body);
const ejido = (nombre, propuesta) => base(nombre, 'PEG', 1, { tipo: 'nucleo_agrario', formato: { propuesta, presidente: 'Presidencia de prueba' }, entregados: [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].map((n) => 100 + n), fecha_recepcion: '2026-03-24' });

test('RN-13: nadie aplica en borrador, fuera de fechas, con la recepción cerrada ni después de la sesión del comité', () => {
  const k = { programa: 'CC', programa_nombre: 'Carbono', params: {} }, c = { estado: 'publicada', inicio: '2026-01-28', cierre: '2026-03-27' }, peg = { programa: 'PEG', params: { permanente: true, inicio: '2026-03-24', cierre: '2026-12-31' } };
  assert.equal(recepcion(k, c, '2026-03-27').abierta, true);
  assert.equal(recepcion(k, c, '2026-03-28').abierta, false); assert.equal(recepcion(k, { ...c, estado: 'cerrada' }, '2026-03-10').abierta, false); assert.equal(recepcion(k, { ...c, estado: 'borrador' }, '2026-03-10').abierta, false);
  assert.match(recepcion(k, c, '2026-03-10', ['CC']).motivo, /comité ya sesionó/);
  assert.equal(recepcion(peg, { ...c, estado: 'cerrada' }, '2026-06-01', ['PEG']).abierta, true); assert.equal(recepcion(peg, c, '2026-03-23').abierta, false);   // PEGC-026
});
test('RN-14 a RN-17: superficie del polígono, anticipación de la sesión, quórum y vale de planta', () => {
  assert.equal(areaPoligono([[0, 0], [1000, 0], [1000, 500], [0, 500]]), 50); assert.equal(areaPoligono([[0, 0], [1, 1]]), null);
  assert.equal(primeraSesion('2026-03-12', 'ordinaria', 3, ['2026-03-16']), '2026-03-18'); assert.equal(primeraSesion('2026-03-12', 'extraordinaria', 3, []), '2026-03-13');
  assert.deepEqual(quorum(COMITES.PLAN, ['presidencia', 'secretaria', 'conafor', 'semarnat', 'contraloria']), { total: 7, presentes: 4, minimo: 4, faltan: [], hay: true });   // PLAN-111
  assert.deepEqual(quorum(COMITES.PLAN, ['presidencia', 'secretaria', 'conafor', 'semarnat', 'uach']).faltan, ['contraloria']);
  assert.equal(quorum(COMITES.PSAHEM, ['presidencia', 'secretaria', 'contraloria'], { total: 5, presentes: 2 }).hay, true);
  assert.equal(quorum(COMITES.PEG, ['secretaria', 'dpf', 'daf', 'uippe', 'uj']).hay, true);   // PEGR-097
  assert.equal(limitePlanta('2026-04-01'), '2026-05-01');
});

test('Crear la convocatoria: nace en borrador con los programas elegidos, se publica y recibe solicitudes con su propio folio', async () => {
  const nueva = { ejercicio: 2027, nombre: 'Convocatoria 2027', inicio: '2027-01-27', cierre: '2027-03-26', programas: ['CC', 'PEG'], documentos: 'Convocatoria 2027\nReglas de operación 2027' };
  assert.equal((await post('/convocatorias', 'toluca', nueva)).estado, 403);
  assert.equal((await post('/convocatorias', 'ejecutora', { ...nueva, programas: [] })).estado, 400);
  const c = (await post('/convocatorias', 'ejecutora', nueva)).datos;
  assert.equal(c.estado, 'borrador'); assert.deepEqual(c.conceptos.map((k) => k.clave), ['CC', 'PEG']); assert.equal(c.requisitos.length, 26); assert.equal(c.conceptos[1].params.cierre, '2027-12-31');
  assert.equal((await post('/convocatorias', 'ejecutora', nueva)).estado, 409);
  assert.equal((await get('/publico/convocatoria')).datos.ejercicio, 2026);   // el borrador no desplaza a la vigente
  await hoy('2027-02-01');
  assert.equal((await put('/convocatoria', 'ejecutora', { ...c, estado: 'publicada', fecha_simulada: '2027-02-01' })).estado, 200);
  const pub = (await get('/publico/convocatoria')).datos; assert.equal(pub.ejercicio, 2027); assert.equal(pub.recibe, true); assert.equal(pub.documentos.length, 2);
  const s = (await recibir(base('Persona 2027', 'CC', 10, { conceptos: [{ id: c.conceptos[0].id, superficie: 10 }], fecha_recepcion: '2027-02-01' }))).datos;
  assert.equal(s.folio, 'PB2701001');
  // refrendo: el folio de 2026 llena la solicitud de 2027; si no está, se captura a mano
  await hoy('2026-03-10'); const previa = (await recibir(base('Persona con historia', 'CC', 12, { curp: 'PEPX800101HMCRRS09' }))).datos;
  await hoy('2027-02-01');
  const r = (await get(`/refrendo/${previa.folio}`, 'toluca')).datos;
  assert.deepEqual([r.nombre, r.predio, r.conceptos, r.doc_legal_vigente], ['Persona con historia', 'Predio de Persona con historia', [{ id: c.conceptos[0].id, superficie: 12 }], true]);
  const no = await get('/refrendo/PB2501999', 'toluca'); assert.equal(no.estado, 404); assert.match(no.datos.error, /no se encuentran en la base/);
  assert.equal((await post('/publico/refrendo', null, { folio: previa.folio })).estado, 404);   // en línea, sin la CURP no se muestra nada
  assert.equal((await post('/publico/refrendo', null, { folio: previa.folio, curp: 'pepx800101hmcrrs09' })).datos.nombre, 'Persona con historia');
  await hoy('2026-03-10');
  assert.match((await get(`/refrendo/${previa.folio}`, 'toluca')).datos.error, /misma convocatoria/);
});

test('Cerrar la recepción: nadie más puede aplicar, ni en línea ni en ventanilla', async () => {
  await estado('cerrada');
  assert.equal((await recibir(base('Persona tardía', 'CC', 10))).estado, 400);
  assert.match((await post('/publico/preregistros', null, base('Persona tardía', 'CC', 10))).datos.error, /cerró la recepción/);
  assert.equal((await get('/publico/convocatoria')).datos.recibe, false);
  await estado('publicada');
});

test('Modificar la solicitud: se corrigen datos y conceptos antes de turnarla, sin cambiar folio ni lo ya entregado', async () => {
  const s = (await recibir(base('Persona con un error', 'CC', 10, { entregados: [1, 2] }))).datos;
  const r = await put(`/solicitudes/${s.id}`, 'toluca', base('Persona corregida', 'PSA-ALTA', 60));
  assert.equal(r.estado, 200); assert.equal(r.datos.folio, s.folio); assert.equal(r.datos.persona, 'Persona corregida'); assert.deepEqual(r.datos.conceptos.map((k) => [k.clave, k.superficie]), [['PSA-ALTA', 60]]);
  assert.deepEqual(r.datos.documentos.filter((d) => d.entregado).map((d) => d.numero), [1, 2]); assert.equal(r.datos.acuses.at(-1).tipo, 'modificacion');
  assert.equal((await put(`/solicitudes/${s.id}`, 'toluca', base('Persona corregida', 'PSA-ALTA', 6000))).estado, 400);
  assert.equal((await put(`/solicitudes/${s.id}`, 'valle', base('Persona corregida', 'PSA-ALTA', 60))).estado, 403);
  const t = await turnada(base('Persona turnada', 'PSA-ALTA', 60));
  assert.equal((await put(`/solicitudes/${t.id}`, 'toluca', base('Otro nombre', 'PSA-ALTA', 60))).estado, 400);
});

let plan, tarde;
test('Visita en campo: la registra la Delegación, mide el polígono y el dictamen técnico no puede pasarse de lo medido', async () => {
  plan = await turnada(base('Persona Planta', 'PFC', 8));
  const tecnico = (b) => put(`/dictamen/${plan.id}/tecnico/${con('PFC')}`, 'area', b);
  assert.match((await tecnico({ factible: true, sup_factible: 8 })).datos.error, /visita en campo/);
  assert.equal((await visitar(plan, {}, 'valle')).estado, 403);
  const v = { fecha: '2026-03-10', tecnico: 'Personal técnico de prueba', conceptos: [{ id: con('PFC'), superficie: 7 }], poligono: [[430000, 2130000], [430350, 2130000], [430350, 2130200], [430000, 2130200]] };
  assert.equal((await post(`/solicitudes/${plan.id}/visita`, 'toluca', { ...v, fecha: '2026-03-11' })).estado, 400);   // todavía no llega ese día
  assert.equal((await post(`/solicitudes/${plan.id}/visita`, 'toluca', { ...v, poligono: [[1, 1]] })).estado, 400);
  const d = (await post(`/solicitudes/${plan.id}/visita`, 'toluca', v)).datos;
  assert.equal(d.visita.superficie_poligono, 7); assert.equal(d.acuses.at(-1).tipo, 'visita');
  assert.match((await tecnico({ factible: true, sup_factible: 8 })).datos.error, /0 a 7/);
  assert.equal((await tecnico({ factible: true, sup_factible: 7 })).estado, 200);
  assert.equal((await post(`/solicitudes/${plan.id}/visita`, 'toluca', v)).estado, 400);   // ya dictaminada
});
test('La calculadora revisa lo medido en la visita: sin el mínimo del concepto no se puede dictaminar factible', async () => {
  const s = await turnada(base('Persona sin árboles', 'CC', 10)); await visitar(s, { arboles: 2000 });   // 20% de densidad
  const f = (await get('/dictamen', 'area')).datos.filas.find((x) => x.id === s.id);
  assert.equal(f.calculo.densidad, 20); assert.equal(f.calculo.elegible, false);
  assert.match((await put(`/dictamen/${s.id}/tecnico/${con('CC')}`, 'area', { factible: true, sup_factible: 10 })).datos.error, /mínimo/);
  assert.equal((await put(`/dictamen/${s.id}/tecnico/${con('CC')}`, 'area', { factible: false, motivo: 'Densidad menor al mínimo' })).estado, 200);
});

test('Sesión del comité: listado preliminar, anticipación, quórum, votación y listas según el presupuesto', async () => {
  await juridico(plan);
  const otra = await turnada(base('Persona Planta Dos', 'PFC', 10)); await visitar(otra, {});
  const sesion = (b = {}) => post('/comite/PLAN/sesiones', 'ejecutora', { tipo: 'ordinaria', fecha: '2026-03-13', hora: '11:00', lugar: 'Metepec', ...b });
  assert.match((await post('/comite/PLAN/listado', 'ejecutora', {})).datos.error, /Faltan dictámenes en 1/);
  await put(`/dictamen/${otra.id}/tecnico/${con('PFC')}`, 'area', { factible: true, sup_factible: 10 }); await juridico(otra);
  assert.match((await sesion()).datos.error, /listado preliminar/);
  await db.query('update conceptos set monto=null where id=$1', [con('PFC')]);                                   // un concepto sin monto publicado no llega al comité con $0
  assert.match((await post('/comite/PLAN/listado', 'ejecutora', {})).datos.error, /no tiene monto/);
  await db.query('update conceptos set monto=10000 where id=$1', [con('PFC')]);
  assert.equal((await post('/comite/PLAN/listado', 'ejecutora', {})).estado, 201);
  await put(`/dictamen/${otra.id}/tecnico/${con('PFC')}`, 'area', { factible: true, sup_factible: 9 });
  assert.match((await sesion()).datos.error, /emítelo de nuevo/);                                                // el dictamen cambió después del listado
  await post('/comite/PLAN/listado', 'ejecutora', {});
  assert.match((await sesion({ fecha: '2026-03-12' })).datos.error, /a partir del 2026-03-13/);                  // tres días hábiles (PLAN-109)
  const s = (await sesion()).datos; assert.equal(s.estado, 'convocada');
  const celebrar = (b) => post(`/comite/sesiones/${s.id}/celebrar`, 'ejecutora', { asistentes: ASISTEN, votos: { favor: 5, contra: 1 }, presupuesto: 100000, acuerdo: 'PS-01/2026', ...b });
  assert.match((await celebrar()).datos.error, /convocada para el 2026-03-13/);
  await hoy('2026-03-13');
  tarde = await turnada(base('Persona que llegó después', 'PFC', 2, { fecha_recepcion: '2026-03-13' }));        // entra después del listado: no la resuelve esta sesión
  assert.match((await celebrar({ asistentes: ['presidencia', 'secretaria', 'conafor'] })).datos.error, /Contraloría/);
  assert.match((await celebrar({ asistentes: ['presidencia', 'secretaria', 'contraloria'] })).datos.error, /No hay quórum: asistieron 2 de 7/);
  assert.match((await celebrar({ votos: { favor: 9, contra: 0 } })).datos.error, /votos/);
  const r = (await celebrar()).datos;
  assert.deepEqual([r.beneficiarias.map((f) => [f.folio, f.monto]), r.espera.map((f) => [f.folio, f.monto])], [[[plan.folio, 70000]], [[otra.folio, 90000]]]);
  assert.equal((await get('/publico/resultados')).datos.length, 0);                                              // aprobadas, pero todavía no publicadas
  assert.match((await recibir(base('Persona tardía', 'PFC', 5, { fecha_recepcion: '2026-03-13' }))).datos.error, /comité ya sesionó/);
  assert.equal((await post(`/comite/sesiones/${s.id}/publicar`, 'ejecutora', {})).estado, 200);
  assert.equal((await post(`/comite/sesiones/${s.id}/publicar`, 'ejecutora', {})).estado, 400);
  const [pub] = (await get('/publico/resultados')).datos; assert.equal(pub.beneficiarias.length, 1); assert.ok(!JSON.stringify(pub).includes('Persona Planta'));
  assert.equal((await get(`/publico/folio/${tarde.folio}`)).datos.resultado.length, 0);
});

test('Entrega de planta: el área emite el vale, la Delegación registra la entrega y hay 30 días para recogerla', async () => {
  const a = await apoyoDe(plan), vale = { especie: 'Pinus greggii', piezas: 7700, vivero: 'Vivero de prueba' };
  assert.equal((await post(`/apoyos/${a.id}/planta`, 'toluca', vale)).estado, 403);
  assert.match((await post(`/apoyos/${a.id}/planta`, 'area', { ...vale, piezas: 20000 })).datos.error, /hasta 17500 piezas/);
  const con = (await post(`/apoyos/${a.id}/planta`, 'area', vale)).datos; assert.equal(con.planta.limite, '2026-04-12'); assert.equal(con.planta.vale, 'VP-2026-001');
  assert.equal((await post(`/apoyos/${a.id}/planta/entregar`, 'valle')).estado, 403);
  assert.equal((await post(`/apoyos/${a.id}/planta/entregar`, 'toluca')).datos.planta.entregada, '2026-03-13');
});

test('Guardabosques: lo pide un núcleo agrario, se prioriza por puntos y se paga según los reportes mensuales', async () => {
  await hoy('2026-03-24');
  assert.match((await recibir({ ...ejido('Ejido sin persona', ''), })).datos.error, /persona propuesta/);
  const docs = (await post('/publico/requisitos', null, { conceptos: [con('PEG')], tipo: 'nucleo_agrario' })).datos.map((d) => d.numero - 100);
  assert.deepEqual(docs, [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]);   // los del formato oficial, sin el contrato, que se firma después (FORM-021)
  assert.match((await recibir({ ...ejido('Ejido mixto', 'Persona A'), conceptos: [{ id: con('PEG'), superficie: 1 }, { id: con('CC'), superficie: 5 }] })).datos.error, /propio formato/);
  assert.match((await recibir({ ...ejido('Persona física', 'Persona A'), tipo: 'propietario' })).datos.error, /núcleo agrario/);
  const s = await turnada(ejido('Ejido Uno', 'Guardabosque Uno')), dos = await turnada(ejido('Ejido Dos', 'Guardabosque Dos'));
  assert.equal(s.documentos.length, 14);
  const puntos = (si) => Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i + 1, i < si ? 0 : 1]));
  assert.equal((await put(`/dictamen/${s.id}/tecnico/${con('PEG')}`, 'area', { factible: true, respuestas: puntos(9) })).datos.puntos, 42);   // PEGR-031 a PEGR-039, sin visita
  await put(`/dictamen/${dos.id}/tecnico/${con('PEG')}`, 'area', { factible: true, respuestas: puntos(2) });
  for (const x of [s, dos]) await juridico(x);
  await aprobar('PEG', 30000, 'CASPEG-01/2026');
  assert.equal(await apoyoDe(dos), undefined);                                                                     // alcanza para uno: gana el puntaje más alto
  assert.equal((await recibir(ejido('Ejido Tres', 'Guardabosque Tres'))).estado, 201);                             // sigue abierto todo el ejercicio (PEGC-026)
  let a = await apoyoDe(s);
  await paso(a, 'area'); await paso(a, 'toluca', { medio: 'Teléfono' }); a = (await paso(a, 'toluca', { documento_bancario: true })).datos;
  assert.deepEqual(a.pagos.map((p) => p.monto), [6387.5, 6387.5, 6387.5, 6387.5]); assert.equal(a.etapa.clave, 'reportes');
  assert.equal((await paso(a, 'toluca', { esperados: 3, entregados: 4 })).estado, 400);
  a = (await paso(a, 'toluca', { esperados: 3, entregados: 2 })).datos; assert.equal(a.pagos[0].monto, montoPorReportes(6387.5, 3, 2));
  await paso(a, 'area'); await paso(a, 'finanzas', { medio: 'transferencia' }); a = (await paso(a, 'toluca')).datos; assert.deepEqual([a.etapa.clave, a.etapa.pago], ['reportes', 2]);
  a = (await paso(a, 'toluca', { esperados: 3, entregados: 1 })).datos; assert.equal(a.etapa.clave, 'incumplimiento');   // tres reportes sin entregar (PEGR-073)
  const bien = [1, 2, 3, 4].map((numero) => ({ numero, reportes_esperados: 3, reportes_entregados: 3, solicitada: 'x', dispersada: 'x', recibida: 'x' })), firmado = { programa: 'PEG', contrato: 'x', notificada: 'x', firmada: 'x' };
  assert.equal(etapa(firmado, bien, '2026-12-01').clave, 'informar'); assert.equal(etapa({ ...firmado, comprobada: 'x' }, bien, '2026-12-01').clave, 'cerrado');   // PEGR-059
  a = (await post(`/apoyos/${a.id}/baja`, 'ejecutora', { motivo: 'No entregó tres reportes mensuales', acuerdo: 'CASPEG-02/2026' })).datos; assert.equal(a.etapa.clave, 'reintegro');
});

test('Padrón e informe anual: salen de los mismos registros y no los ve la ventanilla', async () => {
  assert.equal((await get('/padron', 'toluca')).estado, 403);
  const p = (await get('/padron', 'ejecutora')).datos;
  assert.deepEqual(p.beneficiarias.map((x) => x.folio), [plan.folio]); assert.deepEqual(p.incumplidas.map((x) => [x.persona, x.nucleo]), [['Guardabosque Uno', 'Ejido Uno']]);
  const i = (await get('/informe', 'ejecutora')).datos, x = i.programas.find((y) => y.clave === 'PLAN');
  assert.deepEqual([x.recibidas, x.beneficiarias, x.en_espera, x.asignado, x.planta, x.sesiones], [3, 1, 1, 70000, 7700, 1]); assert.equal(i.emitido, null);
  assert.equal((await post('/informe', 'ejecutora', {})).estado, 201); assert.equal((await get('/informe', 'ejecutora')).datos.emitido.usuario, 'Instancia ejecutora');
  // quien debe un reintegro aparece marcado en el siguiente dictamen jurídico
  await hoy('2026-03-25'); const { rows } = await db.query(`select persona_id from solicitudes where folio=$1`, [p.incumplidas[0].folio]);
  const s = await turnada({ ...ejido('Ejido Uno', 'Guardabosque Cuatro'), persona_id: rows[0].persona_id, fecha_recepcion: '2026-03-25' });
  assert.equal((await get('/dictamen', 'juridica')).datos.filas.find((f) => f.id === s.id).incumplida, true);
  assert.equal((await api('/comite', { token: T.valle })).estado, 403);
});
