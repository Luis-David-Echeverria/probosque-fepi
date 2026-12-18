// Polígono del predio: conversión de UTM a latitud y longitud, y aviso cuando su superficie no coincide con la medida.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levantar } from '../utiles/pruebas.js';
import { areaPoligono, diferenciaPoligono, enElEstado, utmALatLon } from '../src/geo.js';

const { pedir, turnar, get, post, hoy } = await levantar(test);

test('UTM zona 14 norte se convierte a latitud y longitud', () => {
  const [lat, lon] = utmALatLon(500000, 2200000);   // sobre el meridiano central, 99° oeste
  assert.ok(Math.abs(lon + 99) < 1e-9); assert.ok(Math.abs(lat - 19.8962) < 0.001);
  const toluca = utmALatLon(430000, 2130000); assert.ok(Math.abs(toluca[0] - 19.262) < 0.01 && Math.abs(toluca[1] + 99.666) < 0.01);
  assert.equal(enElEstado([430000, 2130000]), true); assert.equal(enElEstado([1000, 500]), false);
});
test('Se avisa cuando el polígono y la superficie medida difieren más de 10%', () => {
  assert.equal(diferenciaPoligono(null, 10), null);
  assert.deepEqual(diferenciaPoligono(10.5, 10), { area: 10.5, medida: 10, pct: 5, avisa: false });
  assert.deepEqual(diferenciaPoligono(7, 10), { area: 7, medida: 10, pct: 30, avisa: true });
  assert.equal(diferenciaPoligono(11.01, 10).avisa, true); assert.equal(diferenciaPoligono(11, 10).avisa, false);
});
test('La visita guarda el polígono y el expediente dice si no coincide con la superficie medida', async () => {
  const s = await turnar(pedir('Pola Polígono', 'CC', 7, { fecha_recepcion: '2026-03-10' })), k = s.conceptos[0].id;
  const cuadro = (lado) => [[430000, 2130000], [430000 + lado, 2130000], [430000 + lado, 2130200], [430000, 2130200]];
  const visita = (lado) => post(`/solicitudes/${s.id}/visita`, 'toluca', { fecha: '2026-03-10', tecnico: 'Técnica de prueba', poligono: cuadro(lado), conceptos: [{ id: k, superficie: 7, arboles: 7000 }] });
  assert.equal(areaPoligono(cuadro(350)), 7);
  const bien = (await visita(350)).datos.visita; assert.deepEqual([bien.superficie_poligono, bien.diferencia.avisa], [7, false]);
  const mal = (await visita(200)).datos.visita; assert.deepEqual([mal.superficie_poligono, mal.diferencia.pct, mal.diferencia.avisa], [4, 42.9, true]);
  assert.equal((await get(`/solicitudes/${s.id}`, 'area')).datos.visita.diferencia.avisa, true);
  await hoy('2026-03-10');
});
