// Documentos del expediente en PDF: dictamen técnico, dictamen jurídico y Contrato de Adhesión con sus actividades.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levantar } from '../utiles/pruebas.js';
import { Pdf, partir } from '../src/pdf.js';
import { actividadesDe } from '../src/semilla.js';

const { api, T, pedir, turnar, get, post, visitar, tecnico, juridico, aprobar, estado } = await levantar(test);
const pdf = async (ruta, quien) => { const r = await fetch(`${api.base}/documentos/${ruta}`, { headers: { authorization: `Bearer ${T[quien]}` } }); return { estado: r.status, tipo: r.headers.get('content-type'), texto: r.ok ? Buffer.from(await r.arrayBuffer()).toString('latin1') : await r.text() }; };

test('El generador de PDF parte renglones, pasa de página y arma un archivo con su tabla de referencias', () => {
  assert.deepEqual(partir('uno dos tres', 30, 10), ['uno', 'dos', 'tres']);
  const d = new Pdf({ titulo: 'Prueba', pie: 'pie' }); d.encabezado('Título (con paréntesis)', 'detalle');
  for (let i = 0; i < 80; i++) d.parrafo(`Renglón ${i}`);
  const b = d.salida().toString('latin1');
  assert.ok(b.startsWith('%PDF-1.4')); assert.ok(b.trimEnd().endsWith('%%EOF')); assert.match(b, /\/Count 3/); assert.ok(b.includes("\\(con par"));
  const inicio = Number(b.match(/startxref\n(\d+)/)[1]); assert.equal(b.slice(inicio, inicio + 4), 'xref');
});

test('Cada concepto tiene actividades para su contrato', () => {
  for (const [clave, programa] of [['PSA-ALTA', 'PSAHEM'], ['PSA-MEDIA', 'PSAHEM'], ['CC', 'CC'], ['PFC', 'PLAN'], ['PFC-MANT', 'PLAN'], ['NAV-MANT', 'PLAN'], ['PEG', 'PEG']]) assert.ok(actividadesDe(clave, programa).length >= 2, clave);
});

test('El expediente entrega el dictamen técnico, el jurídico y el contrato en PDF, y solo cuando ya existen', async () => {
  const s = await turnar(pedir('Dora Documentos', 'CC', 8, { fecha_recepcion: '2026-03-10' })), k = s.conceptos[0].id;
  assert.equal((await pdf(`dictamen-tecnico/${s.id}/${k}`, 'area')).estado, 404); assert.equal((await pdf(`dictamen-juridico/${s.id}`, 'juridica')).estado, 404);
  await visitar(s, { arboles: 8000 }); assert.equal((await tecnico(s)).estado, 200); assert.equal((await juridico(s)).estado, 200);
  const t = await pdf(`dictamen-tecnico/${s.id}/${k}`, 'area');
  assert.deepEqual([t.estado, t.tipo], [200, 'application/pdf']); assert.match(t.texto, /Dictamen t\xe9cnico/); assert.match(t.texto, /FACTIBLE/); assert.ok(t.texto.includes(s.folio)); assert.match(t.texto, /Sello digital AC-/); assert.match(t.texto, /Visita en campo/);
  const j = await pdf(`dictamen-juridico/${s.id}`, 'juridica'); assert.equal(j.estado, 200); assert.match(j.texto, /PROCEDENTE/);
  assert.equal((await pdf(`dictamen-juridico/${s.id}`, 'valle')).estado, 403);   // otra Delegación
  assert.equal((await pdf(`dictamen-juridico/${s.id}`, 'finanzas')).estado, 403);
  await estado('CC', 'cerrada'); await aprobar('CC', 1000000, 'CT-DOC/2026');
  const a = (await get('/apoyos', 'ejecutora')).datos.find((x) => x.folio === s.folio);
  assert.equal((await pdf(`contrato/${a.id}`, 'toluca')).estado, 404);
  assert.equal((await post(`/apoyos/${a.id}/avanzar`, 'area', {})).estado, 200);
  const c = await pdf(`contrato/${a.id}`, 'finanzas');
  assert.equal(c.estado, 200); assert.match(c.texto, /Contrato de Adhesi\xf3n/); assert.match(c.texto, /CA-CC-2026-/); assert.match(c.texto, /Actividades comprometidas/); assert.match(c.texto, /monitoreo de la captura de carbono/); assert.match(c.texto, /Ministraciones/);
});
