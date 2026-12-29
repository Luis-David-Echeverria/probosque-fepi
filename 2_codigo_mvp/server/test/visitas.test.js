// Técnico de campo: las visitas se asignan al turnar el expediente y cada técnico las atiende en el orden en que le llegaron.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levantar } from '../utiles/pruebas.js';
import { CLAVE_DEMO } from '../src/semilla.js';

const { api, T, pedir, turnar, get, post, hoy } = await levantar(test);
await hoy('2026-03-24');   // ya abrió Guardabosques y sigue abierta Capturando Carbono
for (const [k, usuario] of [['t1', 'tecnico.toluca'], ['t2', 'tecnico2.toluca'], ['tv', 'tecnico.valle']]) T[k] = (await api('/login', { method: 'POST', body: { usuario, clave: CLAVE_DEMO } })).datos.token;
const nueva = (nombre, clave = 'CC') => turnar(pedir(nombre, clave, clave === 'PEG' ? 1 : 6, { fecha_recepcion: '2026-03-24' }));
const visita = (s, quien, extra = {}) => post(`/solicitudes/${s.id}/visita`, quien, { fecha: '2026-03-24', conceptos: s.conceptos.map((k) => ({ id: k.id, superficie: k.superficie, arboles: 6000 })), ...extra });

test('Al turnar, la visita se asigna al técnico de la Delegación con menos pendientes; Guardabosques no lleva visita', async () => {
  const a = await nueva('Ana Uno'), b = await nueva('Beto Dos'), c = await nueva('Caro Tres'), peg = await nueva('Ejido de Prueba Visitas', 'PEG');
  assert.deepEqual([a, b, c].map((s) => s.asignacion), [{ tecnico: 'Técnico de campo Toluca 1', turno: 1 }, { tecnico: 'Técnico de campo Toluca 2', turno: 1 }, { tecnico: 'Técnico de campo Toluca 1', turno: 2 }]);
  assert.equal(peg.asignacion, undefined);
  const mias = (await get('/visitas', 't1')).datos;
  assert.deepEqual(mias.pendientes.map((f) => [f.folio, f.turno]), [[a.folio, 1], [c.folio, 2]]); assert.equal(mias.realizadas.length, 0);
  assert.equal((await get('/visitas', 'toluca')).estado, 403);
  assert.deepEqual((await get('/solicitudes', 't2')).datos.map((f) => f.folio), [b.folio]);   // solo ve lo que tiene asignado

  // cada quien registra lo suyo y en su orden
  assert.equal((await visita(b, 't1')).estado, 403); assert.equal((await get(`/solicitudes/${a.id}`, 'tv')).estado, 403);
  assert.match((await visita(c, 't1')).datos.error, /Primero registra la visita que se te turnó antes/);
  const r = await visita(a, 't1', { tecnico: 'Otro nombre' }); assert.equal(r.estado, 201); assert.equal(r.datos.visita.tecnico, 'Técnico de campo Toluca 1');
  assert.equal((await visita(c, 't1')).estado, 201);   // ya es la primera de su fila
  assert.equal((await visita(a, 't1')).estado, 201);   // una visita ya registrada se puede corregir
  const fin = (await get('/visitas', 't1')).datos; assert.deepEqual([fin.pendientes.length, fin.realizadas.length], [0, 2]);
  // la siguiente va al que quedó con menos pendientes
  assert.equal((await nueva('Dani Cuatro')).asignacion.tecnico, 'Técnico de campo Toluca 1');
  assert.equal((await get('/personas?q=Ana Uno', 't1')).estado, 403);
});

test('Sistemas da de alta técnicos de campo con su Delegación', async () => {
  assert.match((await post('/usuarios', 'admin', { usuario: 'tecnico.nuevo', clave: 'una-clave-larga', perfil: 'tecnico' })).datos.error, /necesita una Delegación/);
  assert.equal((await post('/usuarios', 'admin', { usuario: 'tecnico.nuevo', clave: 'una-clave-larga', perfil: 'tecnico', delegacion: '03' })).estado, 201);
  assert.ok((await get('/usuarios', 'admin')).datos.some((u) => u.usuario === 'tecnico.nuevo' && u.delegacion === '03'));
});
