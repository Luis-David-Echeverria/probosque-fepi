// Pruebas del flujo después de la aprobación y de los acuses (HU-18, HU-35, HU-39 a HU-46, HU-53, HU-55, HU-56, HU-58, HU-60), con una base en memoria.
import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir } from '../src/db.js';
import { crearApp } from '../src/app.js';
import { ministraciones, limiteFirma, segundaMinistracion, etapa } from '../src/reglas.js';
import { CLAVE_DEMO, CRITERIOS_2026 } from '../src/semilla.js';

const db = await abrir(null);
const srv = crearApp(db).listen(0);
const base = `http://localhost:${srv.address().port}/api`;
test.after(() => { srv.close(); return db.close(); });
async function api(ruta, { token, ...o } = {}) {
  const r = await fetch(base + ruta, { ...o, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: o.body && JSON.stringify(o.body) });
  return { estado: r.status, datos: await r.json() };
}
const entrar = async (usuario) => (await api('/login', { method: 'POST', body: { usuario, clave: CLAVE_DEMO } })).datos.token;
const T = {}; for (const [k, u] of Object.entries({ toluca: 'ventanilla.toluca', valle: 'ventanilla.valle', area: 'area.tecnica', juridica: 'juridica', ejecutora: 'ejecutora', finanzas: 'finanzas' })) T[k] = await entrar(u);
const cat = (await api('/catalogos', { token: T.toluca })).datos;
const concepto = (clave) => cat.conceptos.find((k) => k.clave === clave).id, toluca = cat.municipios.find((m) => m.nombre === 'Toluca').id;
async function turnada(nombre, clave, superficie, fecha, extra = {}) {
  const s = (await api('/solicitudes', { method: 'POST', token: T.toluca, body: { tipo: 'propietario', nombre, predio: `Predio de ${nombre}`, municipio_id: toluca,
    conceptos: [{ id: concepto(clave), superficie, ...extra }], entregados: [1, 2, 3, 4, 10], fecha_recepcion: fecha } })).datos;
  await api(`/solicitudes/${s.id}/turnar`, { method: 'POST', token: T.toluca });
  return s;
}
const todas = (i) => Object.fromEntries(CRITERIOS_2026.PSAHEM.map(([n]) => [n, i]));
const psa = await turnada('Persona de prueba Agua', 'PSA-ALTA', 100, '2026-03-03', { datos: { zona: 'templada', cobertura: 80 } });
const ccA = await turnada('Persona de prueba Carbono A', 'CC', 10, '2026-03-04'), ccB = await turnada('Persona de prueba Carbono B', 'CC', 4, '2026-03-05');
await api(`/dictamen/${psa.id}/tecnico/${concepto('PSA-ALTA')}`, { method: 'PUT', token: T.area, body: { factible: true, sup_factible: 100, respuestas: todas(0) } });
for (const [s, sup] of [[ccA, 10], [ccB, 4]]) await api(`/dictamen/${s.id}/tecnico/${concepto('CC')}`, { method: 'PUT', token: T.area, body: { factible: true, sup_factible: sup } });
for (const s of [psa, ccA, ccB]) await api(`/dictamen/${s.id}/juridico`, { method: 'PUT', token: T.juridica, body: { procedente: true } });
await api('/asignacion/PSAHEM', { method: 'POST', token: T.ejecutora, body: { presupuesto: 360000, acuerdo: 'CT-01/2026' } });
await api('/asignacion/CC', { method: 'POST', token: T.ejecutora, body: { presupuesto: 20000, acuerdo: 'CC-01/2026' } });
const apoyos = async () => (await api('/apoyos', { token: T.ejecutora })).datos;
const apoyoDe = async (s) => (await apoyos()).find((a) => a.folio === s.folio);
const paso = (a, quien, body = {}) => api(`/apoyos/${a.id}/avanzar`, { method: 'POST', token: T[quien], body });

test('RN-10: ministraciones de cada programa', () => {
  assert.deepEqual(ministraciones('PSAHEM', 100, 350000).map((m) => m.monto), [245000, 105000]);       // PSAH-022, PSAH-023
  assert.deepEqual(ministraciones('PLAN', 8, 80000).map((m) => m.monto), [56000, 24000]);              // PLAN-011, PLAN-012
  assert.deepEqual(ministraciones('CC', 5, 10000).map((m) => m.monto), [10000]);                       // CC-018: pago único hasta 5 ha
  assert.deepEqual(ministraciones('CC', 5.1, 10200).map((m) => m.monto), [7140, 3060]);                // CC-020
});
test('RN-11: diez días hábiles para firmar, sin contar inhábiles', () => {
  assert.equal(limiteFirma('2026-03-10', []), '2026-03-24');
  assert.equal(limiteFirma('2026-03-10', ['2026-03-16']), '2026-03-25');
});
test('RN-12: la segunda ministración depende de lo verificado', () => {
  assert.deepEqual(segundaMinistracion(350000, 245000, 100), { procede: true, monto: 105000 });
  assert.deepEqual(segundaMinistracion(350000, 245000, 85), { procede: true, monto: 52500 });
  assert.deepEqual(segundaMinistracion(350000, 245000, 69), { procede: false, monto: 0 });   // CC-116, PLAN-091, PSAH-126
});
test('La etapa dice qué paso sigue y a quién le toca', () => {
  assert.deepEqual(etapa({}, [], '2026-03-10'), { clave: 'contrato', texto: 'Generar el contrato', toca: 'area' });
  assert.equal(etapa({ contrato: 'x', notificada: '2026-03-10', limite_firma: '2026-03-24' }, [], '2026-03-25').clave, 'firma_vencida');
  assert.equal(etapa({ contrato: 'x', notificada: 'x', firmada: 'x' }, [{ numero: 1, solicitada: 'x' }], '2026-03-10').toca, 'finanzas');
});

test('HU-39 a HU-46: de la aprobación al cierre, cada paso con quien le toca', async () => {
  let a = await apoyoDe(psa);
  assert.equal(a.monto, 350000); assert.equal(a.etapa.clave, 'contrato');
  assert.equal((await paso(a, 'toluca')).estado, 403);                                             // el contrato lo genera el área, no la ventanilla
  assert.equal((await paso(a, 'area')).datos.contrato, 'CA-PSAHEM-2026-001');                      // HU-40
  assert.equal((await paso(a, 'valle', { medio: 'teléfono' })).estado, 403);                       // otra Delegación
  a = (await paso(a, 'toluca', { medio: 'teléfono' })).datos;                                      // HU-39
  assert.equal(a.limite_firma, '2026-03-25');
  a = (await paso(a, 'toluca')).datos;                                                             // firma
  assert.deepEqual(a.pagos.map((p) => p.monto), [245000, 105000]);
  assert.equal((await paso(a, 'finanzas', { medio: 'cheque' })).estado, 403);                      // no se paga sin solicitud del área (PSAH-166)
  await paso(a, 'area'); assert.equal((await paso(a, 'finanzas', { medio: 'efectivo' })).estado, 400);
  await paso(a, 'finanzas', { medio: 'cheque' });                                                  // HU-43
  a = (await paso(a, 'toluca')).datos;                                                             // HU-44
  assert.equal(a.etapa.clave, 'comprobar');
  await paso(a, 'toluca');                                                                         // HU-45
  assert.match((await paso(a, 'toluca', { pct: 85 })).datos.error, /minuta/);                      // HU-46: sin minuta no libera el pago
  a = (await paso(a, 'toluca', { pct: 85, minuta: true })).datos;
  assert.equal(a.pagos[1].monto, 52500); assert.deepEqual([a.etapa.clave, a.etapa.pago], ['solicitar', 2]);   // HU-42
  await paso(a, 'area'); await paso(a, 'finanzas', { medio: 'cheque' });
  a = (await paso(a, 'toluca')).datos;
  assert.equal(a.etapa.clave, 'cerrado'); assert.equal(a.cerrada, '2026-03-10');
  assert.equal((await paso(a, 'toluca')).estado, 400);
});

test('HU-60: cada paso deja un acuse en el expediente y se verifica con su código, sin datos personales', async () => {
  const d = (await api(`/solicitudes/${psa.id}`, { token: T.toluca })).datos;
  assert.deepEqual(d.acuses.map((x) => x.tipo), ['recepcion', 'turno', 'dictamen_tecnico', 'dictamen_juridico', 'resultado', 'notificacion', 'contrato', 'pago', 'recibido',
    'comprobacion', 'verificacion', 'pago', 'recibido', 'cierre']);
  const pub = (await api(`/publico/folio/${psa.folio}`)).datos;
  assert.equal(pub.acuses.length, 14); assert.equal(pub.apoyos[0].clave, 'cerrado');
  const v = (await api(`/publico/verificar/${d.acuses[6].codigo.toLowerCase()}`)).datos;
  assert.equal(v.integro, true); assert.equal(v.folio, psa.folio); assert.equal(v.datos.monto, 350000); assert.match(v.codigo, /^AC-[2-9A-Z]{4}-[2-9A-Z]{4}$/);
  assert.ok(!JSON.stringify([pub, v]).includes('Persona de prueba'));
  assert.equal((await api('/publico/verificar/AC-AAAA-AAAA')).estado, 404);
  await db.query(`update constancias set datos='{"monto": 999999}' where codigo=$1`, [d.acuses[6].codigo]);   // alguien altera el acuse
  assert.equal((await api(`/publico/verificar/${d.acuses[6].codigo}`)).datos.integro, false);
});

test('HU-41, HU-53 y HU-35: firma vencida, baja, reintegro y reasignación a la lista de espera', async () => {
  let a = await apoyoDe(ccA); assert.equal(await apoyoDe(ccB), undefined);                          // B quedó en lista de espera
  await paso(a, 'area'); await paso(a, 'toluca', { medio: 'visita' });
  await db.query(`update ajustes set valor='2026-03-26' where clave='fecha_simulada'`);            // pasan los diez días hábiles
  assert.match((await paso(a, 'toluca', { documento_bancario: true })).datos.error, /venció/);
  assert.equal((await api('/asignacion/CC/reasignar', { method: 'POST', token: T.ejecutora, body: { acuerdo: 'CC-02/2026' } })).estado, 400);   // todavía no hay nada liberado
  assert.equal((await api(`/apoyos/${a.id}/baja`, { method: 'POST', token: T.ejecutora, body: { motivo: 'No acudió a firmar' } })).estado, 400);   // falta el acuerdo
  a = (await api(`/apoyos/${a.id}/baja`, { method: 'POST', token: T.ejecutora, body: { motivo: 'No acudió a firmar el contrato', acuerdo: 'CC-02/2026' } })).datos;
  assert.equal(a.etapa.clave, 'baja');
  const lib = (await api('/asignacion', { token: T.ejecutora })).datos.find((p) => p.clave === 'CC').liberado;
  assert.equal(lib.disponible, 20000); assert.equal(lib.siguiente.folio, ccB.folio);
  assert.equal((await api('/asignacion/CC/reasignar', { method: 'POST', token: T.ejecutora, body: { acuerdo: 'CC-02/2026' } })).datos.folio, ccB.folio);
  assert.equal((await api(`/publico/folio/${ccB.folio}`)).datos.resultado[0].lista, 'beneficiaria');
  let b = await apoyoDe(ccB);
  await paso(b, 'area'); await paso(b, 'toluca', { medio: 'visita' });
  assert.equal((await paso(b, 'toluca')).estado, 400);                                             // CC-066: falta el documento bancario
  b = (await paso(b, 'toluca', { documento_bancario: true })).datos;
  assert.deepEqual(b.pagos.map((p) => p.monto), [8000]);                                           // CC-018: pago único con 4 ha
  await paso(b, 'area'); await paso(b, 'finanzas', { medio: 'transferencia' });
  b = (await api(`/apoyos/${b.id}/baja`, { method: 'POST', token: T.ejecutora, body: { motivo: 'Desistimiento por escrito', acuerdo: 'CC-03/2026' } })).datos;
  assert.deepEqual([b.etapa.clave, b.reintegro], ['reintegro', 8000]);                             // lo pagado queda por reintegrar
  assert.equal((await api('/asignacion', { token: T.ejecutora })).datos.find((p) => p.clave === 'CC').liberado.disponible, 12000);
  b = (await api(`/apoyos/${b.id}/reintegro`, { method: 'POST', token: T.ejecutora })).datos;
  assert.equal(b.etapa.clave, 'baja');
  assert.equal((await api('/asignacion', { token: T.ejecutora })).datos.find((p) => p.clave === 'CC').liberado.disponible, 20000);
});

test('HU-55: el avance de los apoyos sale de los mismos registros', async () => {
  const r = (await api('/tablero', { token: T.ejecutora })).datos.apoyos;
  assert.deepEqual(r.find((p) => p.clave === 'PSAHEM'), { clave: 'PSAHEM', nombre: 'Pago por Servicios Ambientales Hidrológicos', apoyos: 1, firmados: 1, asignado: 350000, pagado: 297500,
    verificados: 1, bajas: 0, por_reintegrar: 0, reintegrado: 0, cerrados: 1 });
  const cc = r.find((p) => p.clave === 'CC'); assert.deepEqual([cc.apoyos, cc.bajas, cc.reintegrado, cc.asignado], [2, 2, 8000, 0]);
});

test('HU-58 y HU-18: la solicitud guarda los datos propios del concepto y propone los predios ya registrados', async () => {
  const d = (await api(`/solicitudes/${psa.id}`, { token: T.toluca })).datos;
  assert.deepEqual(d.conceptos[0].datos, { zona: 'templada', cobertura: 80 });
  const e = (await api('/publico/estimacion', { method: 'POST', body: { conceptos: [{ id: concepto('PSA-ALTA'), superficie: 100, datos: { zona: 'templada', cobertura: 30 } },
    { id: concepto('CC'), superficie: 4, datos: { zona: 'templada', arboles: 3200 } }] } })).datos;
  assert.equal(e[0].elegible, false); assert.match(e[0].avisos[0], /mínimo/);
  assert.deepEqual([e[1].elegible, e[1].monto, e[1].pagos.length], [true, 8000, 1]);
  const p = (await api('/personas?q=Prueba Agua', { token: T.toluca })).datos;
  assert.equal(p[0].predios[0].nombre, 'Predio de Persona de prueba Agua'); assert.equal(p[0].predios[0].municipio, 'Toluca');
});
