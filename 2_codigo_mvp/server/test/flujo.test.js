// Pruebas del flujo completo que pide cada servicio: convocatoria nueva, cierre, refrendo, visita, sesión del comité, Guardabosques, planta, padrón e informe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levantar } from '../utiles/pruebas.js';
import { areaPoligono, quorum, primeraSesion, limitePlanta, recepcion, montoPorReportes, etapa } from '../src/reglas.js';
import { COMITES } from '../src/semilla.js';

const { db, api, T, conv, con, mun, pedir, recibir, turnar, get, post, put, hoy, estado, subir, validar, visitar, tecnico, juridico, aprobar, ASISTEN } = await levantar(test);
const base = (nombre, clave, superficie, extra = {}) => pedir(nombre, clave, superficie, { fecha_recepcion: '2026-03-10', ...extra });
const apoyoDe = async (s) => (await get('/apoyos', 'ejecutora')).datos.find((a) => a.folio === s.folio);
const paso = (a, quien, body = {}) => post(`/apoyos/${a.id}/avanzar`, quien, body);
const ejido = (nombre, propuesta, extra = {}) => pedir(nombre, 'PEG', 1, { fecha_recepcion: '2026-03-24', ...extra, formato: { propuesta_nombre: propuesta, propuesta_ap1: 'Prueba', ...extra.formato } });

test('RN-13: nadie aplica en borrador, fuera de fechas, con la recepción cerrada ni después de la sesión del comité', () => {
  const c = { programa: 'CC', estado: 'publicada', inicio: '2026-01-28', cierre: '2026-03-27' }, peg = { programa: 'PEG', estado: 'publicada', inicio: '2026-03-24', cierre: '2026-12-31' };
  assert.equal(recepcion(c, '2026-03-27').abierta, true); assert.equal(recepcion(c, '2026-01-27').abierta, false);
  assert.equal(recepcion(c, '2026-03-28').abierta, false); assert.equal(recepcion({ ...c, estado: 'cerrada' }, '2026-03-10').abierta, false); assert.equal(recepcion({ ...c, estado: 'borrador' }, '2026-03-10').abierta, false);
  assert.match(recepcion(c, '2026-03-10', true).motivo, /comité ya sesionó/);
  assert.equal(recepcion(peg, '2026-06-01', true).abierta, true); assert.equal(recepcion(peg, '2026-03-23').abierta, false);   // PEGC-026
});
test('RN-14 a RN-17: superficie del polígono, anticipación de la sesión, quórum y vale de planta', () => {
  assert.equal(areaPoligono([[0, 0], [1000, 0], [1000, 500], [0, 500]]), 50); assert.equal(areaPoligono([[0, 0], [1, 1]]), null);
  assert.equal(primeraSesion('2026-03-12', 'ordinaria', 3), '2026-03-18'); assert.equal(primeraSesion('2026-03-12', 'extraordinaria', 3), '2026-03-13');
  assert.deepEqual(quorum(COMITES.PLAN, ['presidencia', 'secretaria', 'conafor', 'semarnat', 'contraloria']), { total: 7, presentes: 4, minimo: 4, faltan: [], hay: true });   // PLAN-111
  assert.deepEqual(quorum(COMITES.PLAN, ['presidencia', 'secretaria', 'conafor', 'semarnat', 'uach']).faltan, ['contraloria']);
  assert.equal(quorum(COMITES.PSAHEM, ['presidencia', 'secretaria', 'contraloria'], { total: 5, presentes: 2 }).hay, true);
  assert.equal(quorum(COMITES.PEG, ['secretaria', 'dpf', 'daf', 'uippe', 'uj']).hay, true);   // PEGR-097
  assert.equal(limitePlanta('2026-04-01'), '2026-05-01');
});

test('Crear la convocatoria: es de un solo programa, nace en borrador y se publica con sus tres documentos', async () => {
  await hoy('2026-12-15');
  const nueva = { programa: 'CC', ejercicio: 2026, inicio: '2026-12-15', cierre: '2026-12-30' }, plantilla = (await get('/convocatorias/plantilla/CC', 'ejecutora')).datos;
  assert.equal(plantilla.nombre, 'Segunda convocatoria 2026 Capturando Carbono'); assert.deepEqual(plantilla.documentos.map((d) => d.tipo), ['reglas', 'formatos']);
  assert.equal((await post('/convocatorias', 'toluca', nueva)).estado, 403);
  assert.match((await post('/convocatorias', 'ejecutora', { ...nueva, programa: 'RHF' })).datos.error, /Elige el programa/);
  assert.match((await post('/convocatorias', 'ejecutora', { ...nueva, inicio: '2026-12-14' })).datos.error, /antes de hoy/);
  assert.match((await post('/convocatorias', 'ejecutora', { ...nueva, cierre: '2027-01-15' })).datos.error, /31 de diciembre de 2026/);
  const r = await post('/convocatorias', 'ejecutora', { ...nueva, documentos: plantilla.documentos }); assert.equal(r.estado, 201); const c = r.datos;
  assert.deepEqual([c.estado, c.nombre, c.conceptos.map((k) => k.clave), c.requisitos.length], ['borrador', plantilla.nombre, ['CC'], 9]);
  assert.ok(!(await get('/publico/convocatoria')).datos.convocatorias.some((x) => x.id === c.id)); assert.equal((await get('/convocatorias', 'ejecutora')).datos.filter((x) => x.estado === 'borrador').length, 1);
  assert.match((await post(`/convocatorias/${c.id}/publicar`, 'ejecutora')).datos.error, /falta adjuntar el archivo de «Convocatoria»/);
  const archivo = (await subir('ejecutora', 'convocatoria.pdf')).datos.id;
  assert.equal((await put(`/convocatorias/${c.id}`, 'ejecutora', { ...nueva, nombre: c.nombre, semblanza: c.semblanza, documentos: [...plantilla.documentos, { tipo: 'convocatoria', nombre: 'Segunda convocatoria', archivo }] })).estado, 200);
  const pub = (await post(`/convocatorias/${c.id}/publicar`, 'ejecutora')).datos; assert.deepEqual([pub.estado, pub.recepcion.abierta, pub.publicada_en], ['publicada', true, '2026-12-15']);
  const s = (await recibir(pedir('Persona Nueva', 'CC', 10, { conceptos: [{ id: c.conceptos[0].id, superficie: 10 }], fecha_recepcion: '2026-12-15' }))).datos;
  assert.deepEqual([s.folio, s.fecha_limite, s.convocatoria], ['PB2601001', '2026-12-22', plantilla.nombre]);
  assert.equal((await (await fetch(`${api.base}/publico/archivos/${archivo}`)).text()), '%PDF-1.4 prueba');

  // publicada ya no se modifica ni se elimina: solo con fe de erratas, que deja qué decía, qué dice, por qué y quién
  assert.equal((await put(`/convocatorias/${c.id}`, 'ejecutora', { ...nueva, cierre: '2026-12-20' })).estado, 409); assert.equal((await api(`/convocatorias/${c.id}`, { method: 'DELETE', token: T.ejecutora })).estado, 409);
  const errata = { campo: 'cierre', debe_decir: '2026-12-31', motivo: 'Error en la fecha', oficio: 'PB/123/2026' };
  assert.match((await post(`/convocatorias/${c.id}/erratas`, 'ejecutora', { ...errata, oficio: '' })).datos.error, /oficio/); assert.equal((await post(`/convocatorias/${c.id}/erratas`, 'ejecutora', { ...errata, campo: 'estado' })).estado, 400);
  assert.equal((await post(`/convocatorias/${c.id}/erratas`, 'ejecutora', errata)).datos.cierre, '2026-12-31');
  const vista = (await get(`/publico/convocatorias/${c.id}`)).datos; assert.deepEqual([vista.erratas[0].dice, vista.erratas[0].debe_decir], ['2026-12-30', '2026-12-31']); assert.ok(!JSON.stringify(vista).includes('Instancia ejecutora'));

  // cerrar la recepción: nadie más puede aplicar, ni en línea ni en ventanilla
  assert.equal((await post(`/convocatorias/${c.id}/cerrar`, 'ejecutora', {})).estado, 400); assert.equal((await post(`/convocatorias/${c.id}/cerrar`, 'ejecutora', { motivo: 'Se alcanzó la meta' })).datos.estado, 'cerrada');
  const tarde = pedir('Persona Tardía', 'CC', 10, { conceptos: [{ id: c.conceptos[0].id, superficie: 10 }], fecha_recepcion: '2026-12-15' });
  assert.match((await recibir(tarde)).datos.error, /cerró la recepción/); assert.match((await post('/publico/preregistros', null, tarde)).datos.error, /cerró la recepción/);
  await db.query('delete from documentos'); await db.query('delete from constancias'); await db.query('delete from solicitud_conceptos'); await db.query('delete from solicitudes'); await hoy('2026-03-10');   // las demás pruebas empiezan sin solicitudes
});
test('Un borrador se puede eliminar', async () => {
  const c = (await post('/convocatorias', 'ejecutora', { programa: 'PEG', ejercicio: 2026, inicio: '2026-03-10', cierre: '2026-12-31' })).datos;
  assert.equal((await api(`/convocatorias/${c.id}`, { method: 'DELETE', token: T.ejecutora })).estado, 200); assert.equal((await get(`/convocatorias/${c.id}`, 'ejecutora')).estado, 404);
});
test('Refrendo: el folio del año anterior llena la solicitud; si no está, se captura a mano', async () => {
  const previa = (await recibir(base('Persona Con Historia', 'CC', 12, { curp: 'PEPX800101HMCRRS09' }))).datos;
  await hoy('2027-02-01');
  const c = (await post('/convocatorias', 'ejecutora', { programa: 'CC', ejercicio: 2027, inicio: '2027-02-01', cierre: '2027-03-26' })).datos; assert.equal(c.nombre, 'Convocatoria 2027 Capturando Carbono');
  const r = (await get(`/refrendo/${previa.folio}?convocatoria=${c.id}`, 'toluca')).datos;
  assert.deepEqual([r.partes.ap1, r.predio, r.conceptos, r.doc_legal_vigente], ['Con Historia', 'Predio de Persona Con Historia', [{ id: c.conceptos[0].id, superficie: 12 }], true]);
  const no = await get(`/refrendo/PB2501999?convocatoria=${c.id}`, 'toluca'); assert.equal(no.estado, 404); assert.match(no.datos.error, /no se encuentran en la base/);
  assert.equal((await post('/publico/refrendo', null, { folio: previa.folio, convocatoria: c.id })).estado, 404);   // en línea, sin la CURP no se muestra nada
  assert.equal((await post('/publico/refrendo', null, { folio: previa.folio, curp: 'pepx800101hmcrrs09', convocatoria: c.id })).datos.nombre, 'Persona Con Historia');
  assert.match((await get(`/refrendo/${previa.folio}?convocatoria=${conv.PSAHEM}`, 'toluca')).datos.error, /otro programa/);
  await hoy('2026-03-10'); assert.match((await get(`/refrendo/${previa.folio}?convocatoria=${conv.CC}`, 'toluca')).datos.error, /mismo ejercicio/);
});

test('Modificar la solicitud: se corrigen datos y conceptos antes de turnarla, sin cambiar folio ni lo ya validado', async () => {
  const s = (await recibir(base('Persona Con Error', 'PSA-ALTA', 50, { entregados: [1, 2] }))).datos;
  await put(`/solicitudes/${s.id}/documentos`, 'toluca', { documentos: [{ id: s.documentos[0].id, entregado: true, estado: 'valido' }] });
  const r = await put(`/solicitudes/${s.id}`, 'toluca', base('Persona Corregida', 'PSA-MEDIA', 60));
  assert.equal(r.estado, 200); assert.equal(r.datos.folio, s.folio); assert.equal(r.datos.persona, 'Persona Corregida'); assert.deepEqual(r.datos.conceptos.map((k) => [k.clave, k.superficie]), [['PSA-MEDIA', 60]]);
  assert.deepEqual(r.datos.documentos.filter((d) => d.entregado).map((d) => [d.numero, d.estado]), [[1, 'valido'], [2, null]]); assert.equal(r.datos.acuses.at(-1).tipo, 'modificacion');
  assert.equal((await put(`/solicitudes/${s.id}`, 'toluca', base('Persona Corregida', 'PSA-ALTA', 6000))).estado, 400);
  assert.match((await put(`/solicitudes/${s.id}`, 'toluca', base('Persona Corregida', 'CC', 10))).datos.error, /cambiar de programa/);
  assert.equal((await put(`/solicitudes/${s.id}`, 'valle', base('Persona Corregida', 'PSA-ALTA', 60))).estado, 403);
  const t = await turnar(base('Persona Turnada', 'PSA-ALTA', 60));
  assert.equal((await put(`/solicitudes/${t.id}`, 'toluca', base('Otro Nombre', 'PSA-ALTA', 60))).estado, 400);
});

let plan, tarde;
test('Visita en campo: la registra la Delegación, mide el polígono y el dictamen técnico no puede pasarse de lo medido', async () => {
  plan = await turnar(base('Persona Planta', 'PFC', 8));
  assert.match((await tecnico(plan)).datos.error, /visita en campo/);
  assert.equal((await visitar(plan, {}, 'valle')).estado, 403);
  const v = { fecha: '2026-03-10', tecnico: 'Personal técnico de prueba', conceptos: [{ id: con('PFC'), superficie: 7 }], poligono: [[430000, 2130000], [430350, 2130000], [430350, 2130200], [430000, 2130200]] };
  assert.equal((await post(`/solicitudes/${plan.id}/visita`, 'toluca', { ...v, fecha: '2026-03-11' })).estado, 400);   // todavía no llega ese día
  assert.equal((await post(`/solicitudes/${plan.id}/visita`, 'toluca', { ...v, poligono: [[1, 1]] })).estado, 400);
  const d = (await post(`/solicitudes/${plan.id}/visita`, 'toluca', v)).datos;
  assert.equal(d.visita.superficie_poligono, 7); assert.equal(d.acuses.at(-1).tipo, 'visita');
  assert.match((await tecnico(plan, null, { sup_factible: 8 })).datos.error, /1 a 7/);
  assert.equal((await tecnico(plan)).datos.puntos, 6);
  assert.equal((await post(`/solicitudes/${plan.id}/visita`, 'toluca', v)).estado, 400);   // ya dictaminada
});
test('La calculadora revisa lo medido en la visita: sin el mínimo del concepto no se puede dictaminar factible', async () => {
  const s = await turnar(base('Persona Sin Árboles', 'CC', 10)); await visitar(s, { arboles: 2000 });   // 20% de densidad
  const f = (await get('/dictamen', 'area')).datos.filas.find((x) => x.id === s.id);
  assert.equal(f.calculo.densidad, 20); assert.equal(f.calculo.elegible, false);
  assert.match((await tecnico(s)).datos.error, /no se puede marcar como cumplido\. Se midió 20%; el mínimo es 60%/);
  assert.equal((await tecnico(s, null, { fallan: ['masa'] })).datos.resultado, 'no_factible');
});

test('Sesión del comité: listado preliminar, anticipación, quórum, votación y listas según el presupuesto', async () => {
  await juridico(plan);
  const otra = await turnar(base('Persona Planta Dos', 'PFC', 10)); await visitar(otra, {});
  const sesion = (b = {}) => post(`/comite/${conv.PLAN}/sesiones`, 'ejecutora', { tipo: 'ordinaria', fecha: '2026-03-13', hora: '11:00', lugar: 'Metepec', ...b });
  await tecnico(otra, null, { si: 2 }); await juridico(otra);
  assert.match((await sesion()).datos.error, /listado preliminar/);
  assert.equal((await post(`/comite/${conv.PLAN}/listado`, 'ejecutora', {})).estado, 201);
  await tecnico(otra, null, { si: 2, sup_factible: 9 });
  assert.match((await sesion()).datos.error, /emítelo de nuevo/);                                                // el dictamen cambió después del listado
  await post(`/comite/${conv.PLAN}/listado`, 'ejecutora', {});
  assert.match((await sesion({ fecha: '2026-03-12' })).datos.error, /a partir del 13 de marzo de 2026/);                  // tres días hábiles (PLAN-109)
  const s = (await sesion()).datos; assert.equal(s.estado, 'convocada');
  const celebrar = (b) => post(`/comite/sesiones/${s.id}/celebrar`, 'ejecutora', { asistentes: ASISTEN, votos: { favor: 5, contra: 1, abstencion: 1 }, presupuesto: 100000, acuerdo: 'PS-01/2026', ...b });
  assert.match((await celebrar()).datos.error, /convocada para el 13 de marzo de 2026/);
  await hoy('2026-03-13');
  tarde = await turnar(base('Persona que llegó después', 'PFC', 2, { fecha_recepcion: '2026-03-13' }));        // entra después del listado: no la resuelve esta sesión
  assert.match((await celebrar({ asistentes: ['presidencia', 'secretaria', 'conafor'] })).datos.error, /Contraloría/);
  assert.match((await celebrar({ asistentes: ['presidencia', 'secretaria', 'contraloria'] })).datos.error, /No hay quórum: asistieron 2 de 7/);
  for (const votos of [{ favor: 9 }, { favor: 5, contra: 1 }]) assert.match((await celebrar({ votos })).datos.error, /deben sumar 7/);
  const r = (await celebrar()).datos;
  assert.deepEqual([r.beneficiarias.map((f) => [f.folio, f.monto]), r.espera.map((f) => [f.folio, f.monto])], [[[plan.folio, 70000]], [[otra.folio, 90000]]]);
  assert.equal((await get('/publico/resultados')).datos.length, 0);                                              // aprobadas, pero todavía no publicadas
  assert.match((await recibir(base('Persona tardía', 'PFC', 5, { fecha_recepcion: '2026-03-13' }))).datos.error, /comité ya sesionó/);
  assert.equal((await post(`/comite/sesiones/${s.id}/publicar`, 'ejecutora', {})).estado, 200);
  assert.equal((await post(`/comite/sesiones/${s.id}/publicar`, 'ejecutora', {})).estado, 400);
  const acta = (await subir('ejecutora', 'acta firmada.pdf', undefined, '/archivos/privado')).datos.id; assert.equal((await post(`/comite/sesiones/${s.id}/acta`, 'ejecutora', { archivo: acta })).datos.acta.nombre, 'acta firmada.pdf');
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
  assert.match((await recibir(ejido('Ejido sin persona', ''))).datos.error, /persona propuesta/); assert.match((await recibir(ejido('Ejido joven', 'Ana', { formato: { propuesta_curp: 'GUEE100115HMCJMXA9' } }))).datos.error, /mayor de edad/);
  const docs = (await post('/publico/requisitos', null, { conceptos: [con('PEG')], tipo: 'nucleo_agrario' })).datos.map((d) => d.numero - 100);
  assert.deepEqual(docs, [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]);   // los del formato oficial, sin el contrato, que se firma después (FORM-021)
  assert.match((await recibir({ ...ejido('Ejido mixto', 'Persona A'), conceptos: [{ id: con('PEG'), superficie: 1 }, { id: con('CC'), superficie: 5 }] })).datos.error, /un solo programa/);
  assert.match((await recibir({ ...ejido('Persona física', 'Persona A'), tipo: 'propietario', partes: { nombre: 'Persona', ap1: 'Física' } })).datos.error, /núcleo agrario/);
  const s = await turnar(ejido('Ejido Uno', 'Guardabosque Uno')), dos = await turnar(ejido('Ejido Dos', 'Guardabosque Dos'));
  assert.equal(s.documentos.length, 14);
  assert.equal((await tecnico(s)).datos.puntos, 42);   // PEGR-031 a PEGR-039, sin visita
  await tecnico(dos, null, { si: 2 });
  for (const x of [s, dos]) await juridico(x);
  await aprobar('PEG', 30000, 'CASPEG-01/2026');
  assert.equal(await apoyoDe(dos), undefined);                                                                     // alcanza para uno: gana el puntaje más alto
  const nueva = (await post('/convocatorias', 'ejecutora', { programa: 'PEG', ejercicio: 2026, inicio: '2026-03-24', cierre: '2026-12-31', documentos: ['convocatoria', 'reglas', 'formatos'].map((tipo) => ({ tipo, nombre: tipo, archivo: 'conv-peg-2026' })) })).datos;
  assert.match((await post(`/convocatorias/${nueva.id}/publicar`, 'ejecutora')).datos.error, /lista de espera/);   // PEG, numeral 10.1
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
  assert.deepEqual(p.beneficiarias.map((x) => x.folio), [plan.folio]); assert.deepEqual(p.incumplidas.map((x) => [x.persona, x.nucleo]), [['Guardabosque Uno Prueba', 'Ejido Uno']]);
  const i = (await get('/informe', 'ejecutora')).datos, x = i.programas.find((y) => y.clave === 'PLAN');
  assert.deepEqual([x.recibidas, x.beneficiarias, x.en_espera, x.asignado, x.planta, x.sesiones], [3, 1, 1, 70000, 7700, 1]); assert.equal(i.emitido, null);
  assert.equal((await post('/informe', 'ejecutora', {})).estado, 201); assert.equal((await get('/informe', 'ejecutora')).datos.emitido.usuario, 'Instancia ejecutora');
  // quien debe un reintegro aparece marcado en el siguiente dictamen jurídico
  await hoy('2026-03-25'); const { rows } = await db.query(`select persona_id from solicitudes where folio=$1`, [p.incumplidas[0].folio]);
  const s = await turnar({ ...ejido('Ejido Uno', 'Guardabosque Cuatro'), persona_id: rows[0].persona_id, fecha_recepcion: '2026-03-25' });
  assert.equal((await get('/dictamen', 'juridica')).datos.filas.find((f) => f.id === s.id).incumplida, true); assert.match((await juridico(s)).datos.error, /incumplidas/);
  assert.equal((await get('/comite', 'valle')).estado, 403);
});
