// Nómina: Finanzas dispersa en un solo lote los pagos ya solicitados y queda el documento con el total.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levantar } from '../utiles/pruebas.js';

const { api, T, con, pedir, turnar, get, post, visitar, tecnico, juridico, aprobar, estado } = await levantar(test);
async function hastaSolicitar(nombre, clave, superficie) {
  const s = await turnar(pedir(nombre, clave, superficie, { fecha_recepcion: '2026-03-10', conceptos: [{ id: con(clave), superficie, datos: { zona: 'templada', cobertura: 80 } }] }));
  await visitar(s, { cobertura: 80, arboles: superficie * 900 }); await tecnico(s); await juridico(s); return s;
}
const a1 = await hastaSolicitar('Nora Nómina', 'CC', 4), a2 = await hastaSolicitar('Noé Nómina', 'CC', 10), agua = await hastaSolicitar('Nina Nómina', 'PSA-ALTA', 50);
await estado('CC', 'cerrada'); await estado('PSAHEM', 'cerrada'); await aprobar('CC', 500000, 'CT-N1/2026'); await aprobar('PSAHEM', 500000, 'CT-N2/2026');
for (const s of [a1, a2, agua]) {
  const a = (await get('/apoyos', 'ejecutora')).datos.find((x) => x.folio === s.folio), paso = async (quien, b = {}) => assert.equal((await post(`/apoyos/${a.id}/avanzar`, quien, b)).estado, 200);
  await paso('area'); await paso('toluca', { medio: 'Teléfono' }); await paso('toluca', { documento_bancario: true }); await paso('area');   // contrato, notificación, firma y solicitud del primer pago
}

test('Finanzas arma la nómina con los pagos solicitados y los dispersa en un solo paso', async () => {
  const antes = (await get('/nominas', 'finanzas')).datos, de = (s) => antes.por_pagar.find((p) => p.folio === s.folio);
  assert.deepEqual(antes.por_pagar.map((p) => p.folio).sort(), [a1.folio, a2.folio, agua.folio].sort()); assert.equal(antes.nominas.length, 0);
  assert.deepEqual([de(a1).monto, de(a2).monto, de(agua).monto], [8000, 14000, 122500]);
  assert.equal((await post('/nominas', 'area', { pagos: [de(a1).pago_id], medio: 'transferencia' })).estado, 403);
  assert.match((await post('/nominas', 'finanzas', { pagos: [], medio: 'transferencia' })).datos.error, /Elige los pagos/);
  assert.match((await post('/nominas', 'finanzas', { pagos: [de(a1).pago_id, 999999], medio: 'transferencia' })).datos.error, /Elige los pagos/);
  assert.match((await post('/nominas', 'finanzas', { pagos: [de(a1).pago_id, de(agua).pago_id], medio: 'transferencia' })).datos.error, /PSAHEM, que se entrega con cheque/);
  assert.match((await post('/nominas', 'finanzas', { pagos: [de(a1).pago_id], medio: 'cheque' })).datos.error, /causa justificada/);
  const r = await post('/nominas', 'finanzas', { pagos: [de(a1).pago_id, de(a2).pago_id], medio: 'transferencia' });
  assert.equal(r.estado, 201); assert.deepEqual([r.datos.numero, r.datos.total, r.datos.pagos.length, r.datos.medio], ['NOM-2026-001', 22000, 2, 'transferencia']);
  const apoyos = (await get('/apoyos', 'finanzas')).datos, pago = (s) => apoyos.find((x) => x.folio === s.folio);
  assert.deepEqual([a1, a2].map((s) => [pago(s).pagos[0].dispersada, pago(s).pagos[0].medio, pago(s).etapa.clave]), [['2026-03-10', 'transferencia', 'recibido'], ['2026-03-10', 'transferencia', 'recibido']]);
  assert.ok((await get(`/solicitudes/${a1.id}`, 'ejecutora')).datos.acuses.some((x) => x.tipo === 'pago'));   // cada pago deja su acuse
  const despues = (await get('/nominas', 'finanzas')).datos;
  assert.deepEqual(despues.por_pagar.map((p) => p.folio), [agua.folio]); assert.deepEqual(despues.nominas.map((n) => [n.numero, n.pagos, n.total]), [['NOM-2026-001', 2, 22000]]);
  assert.match((await post('/nominas', 'finanzas', { pagos: [de(a1).pago_id], medio: 'transferencia' })).datos.error, /Elige los pagos/);   // un pago no entra dos veces
  assert.equal((await post('/nominas', 'finanzas', { pagos: [de(agua).pago_id], medio: 'cheque' })).datos.numero, 'NOM-2026-002');
  const doc = await fetch(`${api.base}/documentos/nomina/${r.datos.id}`, { headers: { authorization: `Bearer ${T.finanzas}` } }), texto = Buffer.from(await doc.arrayBuffer()).toString('latin1');
  assert.equal(doc.status, 200); assert.match(texto, /N\xf3mina de pagos/); assert.ok(texto.includes(a1.folio) && texto.includes(a2.folio) && !texto.includes(agua.folio)); assert.match(texto, /\$22,000\.00/);
  assert.equal((await fetch(`${api.base}/documentos/nomina/${r.datos.id}`, { headers: { authorization: `Bearer ${T.toluca}` } })).status, 403);
});
