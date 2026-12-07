// Pruebas de aceptación sobre la API, con una base de datos en memoria.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrir } from '../src/db.js';
import { crearApp } from '../src/app.js';
import { CLAVE_DEMO } from '../src/semilla.js';

const db = await abrir(null);
const srv = crearApp(db).listen(0);
const base = `http://localhost:${srv.address().port}/api`;
test.after(() => { srv.close(); return db.close(); });
async function api(ruta, { token, ...o } = {}) {
  const r = await fetch(base + ruta, { ...o, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: o.body && JSON.stringify(o.body) });
  return { estado: r.status, datos: await r.json() };
}
const entrar = async (usuario) => (await api('/login', { method: 'POST', body: { usuario, clave: CLAVE_DEMO } })).datos.token;
const toluca = await entrar('ventanilla.toluca'), valle = await entrar('ventanilla.valle'), ejecutora = await entrar('ejecutora');
const cat = (await api('/catalogos', { token: toluca })).datos;
const mun = (n) => cat.municipios.find((m) => m.nombre === n).id;
const con = (clave) => cat.conceptos.find((k) => k.clave === clave).id;
const ejido = { tipo: 'nucleo_agrario', nombre: 'Ejido de prueba Uno', predio: 'Predio de prueba', municipio_id: mun('Toluca'),
  conceptos: [{ id: con('PSA-ALTA'), superficie: 120 }], entregados: [1, 2, 3, 4], fecha_recepcion: '2026-03-03' };
let primera, pre;

test('La convocatoria pública da las nueve Delegaciones con su oficina y sus municipios, y el mapa los dibuja todos (CONV-080 a CONV-082)', async () => {
  const { delegaciones } = (await api('/publico/convocatoria')).datos;
  assert.equal(delegaciones.length, 9);
  assert.ok(delegaciones.every((d) => d.direccion));
  assert.deepEqual(delegaciones.filter((d) => !d.telefono).map((d) => d.nombre), ['Jilotepec']);
  const municipios = delegaciones.flatMap((d) => d.municipios.split(', ')).sort();
  assert.equal(municipios.length, 125);
  const mapa = JSON.parse(readFileSync(new URL('../../client/src/datos/mapaMunicipios.json', import.meta.url), 'utf8'));
  assert.deepEqual(mapa.municipios.map((m) => m.nombre).sort(), municipios);
});

test('HU-04 a HU-08: se recibe la solicitud con folio, lista de documentos y fecha límite', async () => {
  const r = await api('/solicitudes', { method: 'POST', token: toluca, body: ejido });
  assert.equal(r.estado, 201); primera = r.datos;
  assert.equal(primera.folio, 'PB2601001');
  assert.deepEqual(primera.documentos.map((d) => d.numero), [1, 2, 3, 4, 5, 6]);
  assert.equal(primera.fecha_limite, '2026-03-10'); assert.equal(primera.estado, 'pendiente');
});
test('HU-04 / RN-4: no se recibe un predio de otra Delegación (CONV-076)', async () => {
  const r = await api('/solicitudes', { method: 'POST', token: toluca, body: { ...ejido, municipio_id: mun('Valle de Bravo') } });
  assert.equal(r.estado, 400); assert.match(r.datos.error, /Valle de Bravo/);
});
test('HU-01: no se reciben solicitudes después del cierre (CONV-091)', async () => {
  const r = await api('/solicitudes', { method: 'POST', token: toluca, body: { ...ejido, fecha_recepcion: '2026-01-15' } });
  assert.equal(r.estado, 400);
});
test('HU-10: una Delegación no ve las solicitudes de otra', async () => {
  assert.equal((await api(`/solicitudes/${primera.id}`, { token: valle })).estado, 403);
  assert.equal((await api('/solicitudes', { token: valle })).datos.length, 0);
  assert.equal((await api('/solicitudes', { token: ejecutora })).datos.length, 1);
});
test('HU-15: la consulta por folio da estado y faltantes sin datos personales', async () => {
  const r = (await api('/publico/folio/PB2601001')).datos;
  assert.equal(r.estado, 'pendiente'); assert.deepEqual(r.faltantes.map((f) => f.numero), [5, 6]);
  assert.ok(!JSON.stringify(r).includes('Ejido de prueba'));
});
test('HU-07 y HU-17: al completar los documentos se puede turnar; antes no', async () => {
  assert.equal((await api(`/solicitudes/${primera.id}/turnar`, { method: 'POST', token: toluca })).estado, 400);
  const docs = primera.documentos.map((d) => ({ id: d.id, entregado: true }));
  const r = await api(`/solicitudes/${primera.id}/documentos`, { method: 'PUT', token: toluca, body: { documentos: docs } });
  assert.equal(r.datos.estado, 'completa');
  assert.equal((await api(`/solicitudes/${primera.id}/turnar`, { method: 'POST', token: toluca })).datos.estado, 'turnada');
});
test('HU-21: el refrendo con documentación vigente solo pide la CURP, y solo en conceptos que lo admiten', async () => {
  const b = { ...ejido, nombre: 'Ejido de prueba Dos', conceptos: [{ id: con('CC'), superficie: 30 }], refrendo_folio: 'PB2501007', doc_legal_vigente: true, entregados: [] };
  const r = await api('/solicitudes', { method: 'POST', token: toluca, body: b });
  assert.deepEqual(r.datos.documentos.map((d) => d.numero), [2]); assert.equal(r.datos.folio, 'PB2601002');
  const no = await api('/solicitudes', { method: 'POST', token: toluca, body: { ...b, conceptos: [{ id: con('PFC'), superficie: 5 }] } });
  assert.equal(no.estado, 400);
});
test('HU-58: la persona se pre-registra en línea y recibe su clave, su Delegación y los documentos que le faltan, sin datos personales', async () => {
  const b = { tipo: 'nucleo_agrario', nombre: 'Ejido de prueba Tres', predio: 'Predio en línea', municipio_id: mun('Valle de Bravo'),
    conceptos: [{ id: con('PSA-ALTA'), superficie: 120 }], listos: [1, 2, 3] };
  const fuera = await api('/publico/preregistros', { method: 'POST', body: { ...b, conceptos: [{ id: con('PSA-ALTA'), superficie: 5 }] } });
  assert.equal(fuera.estado, 400); assert.match(fuera.datos.error, /20 a 400/);
  const r = await api('/publico/preregistros', { method: 'POST', body: b });
  assert.equal(r.estado, 201); pre = r.datos;
  assert.match(pre.clave, /^PRE-[2-9A-Z]{6}$/);
  assert.equal(pre.delegacion.nombre, 'Valle de Bravo'); assert.ok(pre.delegacion.direccion);
  assert.deepEqual(pre.documentos.filter((d) => !d.listo).map((d) => d.numero), [4, 5, 6]);
  const consulta = (await api(`/publico/preregistros/${pre.clave}`)).datos;
  assert.equal(consulta.folio, null); assert.ok(!JSON.stringify(consulta).includes('Ejido de prueba'));
});
test('HU-59: la ventanilla recibe el pre-registro sin volver a capturar; solo en su Delegación y una sola vez', async () => {
  assert.equal((await api(`/preregistros/${pre.clave}`, { token: toluca })).estado, 403);
  assert.equal((await api(`/preregistros/${pre.clave}`)).estado, 401);
  const datos = (await api(`/preregistros/${pre.clave}`, { token: valle })).datos;
  assert.equal(datos.nombre, 'Ejido de prueba Tres'); assert.deepEqual(datos.listos, [1, 2, 3]);
  const r = await api('/solicitudes', { method: 'POST', token: valle, body: { ...datos, entregados: datos.listos, preregistro: pre.clave, fecha_recepcion: '2026-03-03' } });
  assert.equal(r.estado, 201); assert.equal(r.datos.folio, 'PB2607001'); assert.equal(r.datos.persona, 'Ejido de prueba Tres');
  assert.equal((await api(`/publico/preregistros/${pre.clave}`)).datos.folio, 'PB2607001');
  assert.equal((await api(`/preregistros/${pre.clave}`, { token: valle })).estado, 409);
});
test('HU-13: al pasar la fecha límite la solicitud queda desechada y ya no se puede completar (CONV-087)', async () => {
  const c = (await api('/convocatoria', { token: ejecutora })).datos;
  await api('/convocatoria', { method: 'PUT', token: ejecutora, body: { ...c, fecha_simulada: '2026-03-12' } });
  const s = (await api('/solicitudes', { token: toluca })).datos.find((x) => x.folio === 'PB2601002');
  assert.equal(s.estado, 'desechada');
  assert.equal((await api(`/solicitudes/${s.id}/documentos`, { method: 'PUT', token: toluca, body: { documentos: [] } })).estado, 400);
});
test('HU-19: una convocatoria en borrador no se ve en la parte pública ni recibe solicitudes', async () => {
  const c = (await api('/convocatoria', { token: ejecutora })).datos;
  await api('/convocatoria', { method: 'PUT', token: ejecutora, body: { ...c, estado: 'borrador' } });
  assert.equal((await api('/publico/convocatoria')).datos.publicada, false);
  assert.equal((await api('/solicitudes', { method: 'POST', token: toluca, body: ejido })).estado, 400);
});
test('HU-10: la ventanilla no puede cambiar la convocatoria ni ver usuarios', async () => {
  assert.equal((await api('/convocatoria', { token: toluca })).estado, 403);
  assert.equal((await api('/usuarios', { token: ejecutora })).estado, 403);
  assert.equal((await api('/solicitudes')).estado, 401);
});
