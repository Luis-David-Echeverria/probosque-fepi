// Masa forestal por municipio y por año: datos completos, cuentas de pérdida y ganancia, y la API pública.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantar } from '../utiles/pruebas.js';
import { ANIOS, ESTADO, comparar, mapa, serie, territorios } from '../src/masaForestal.js';

const { api } = await levantar(test);
const cerca = (a, b, margen) => assert.ok(Math.abs(a - b) <= margen, `${a} y ${b} difieren más de ${margen}`);

test('Hay datos del estado y de los 125 municipios del catálogo, y el mapa dibuja los mismos', async () => {
  const { delegaciones } = (await api('/publico/convocatoria')).datos, catalogo = delegaciones.flatMap((d) => d.municipios.split(', ')).sort();
  const lista = territorios(), municipios = lista.filter((t) => t.clave !== ESTADO);
  assert.deepEqual(lista[0], { clave: ESTADO, nombre: 'Estado de México' });
  assert.deepEqual(municipios.map((t) => t.nombre).sort(), catalogo);
  const limites = JSON.parse(readFileSync(new URL('../../client/src/datos/municipiosGeo.json', import.meta.url), 'utf8')).features.map((f) => f.properties);
  assert.deepEqual(limites.map((p) => p.clave).sort(), municipios.map((t) => t.clave).sort());
  assert.ok(limites.every((p) => municipios.find((t) => t.clave === p.clave).nombre === p.nombre));
});

test('La serie da el bosque de cada año, y la ganancia menos la pérdida explica el cambio de un año al siguiente', () => {
  for (const clave of [ESTADO, '15085', '15001']) {   // sin alta montaña: las transiciones de MapBiomas no traen los cambios con nieve
    const s = serie(clave);
    assert.deepEqual(s.map((x) => x.anio), ANIOS);
    assert.deepEqual([s[0].perdida, s[0].ganancia], [null, null]);
    const margen = Math.max(5, comparar(clave, 2000, 2025).areaHa * 0.001);   // las dos consultas de MapBiomas redondean distinto el área de los pixeles
    for (let i = 1; i < s.length; i++) cerca(s[i].bosque - s[i - 1].bosque, s[i].ganancia - s[i].perdida, margen);
    assert.ok(s.every((x) => x.pct >= 0 && x.pct <= 100));
  }
  assert.equal(serie('99999'), null);
});

test('La comparación entre dos años suma la pérdida y la ganancia del periodo y cuadra con el bosque de cada año', () => {
  const c = comparar(ESTADO, 2000, 2025), s = serie(ESTADO);
  assert.equal(c.bosqueDesde, s.find((x) => x.anio === 2000).bosque); assert.equal(c.bosqueHasta, s.at(-1).bosque);
  cerca(c.perdida, s.filter((x) => x.anio > 2000).reduce((t, x) => t + x.perdida, 0), 0.1);
  cerca(c.cambio, c.ganancia - c.perdida, c.areaHa * 0.001);
  cerca(c.usos.reduce((t, u) => t + u.hasta, 0), c.areaHa, c.areaHa * 0.001);          // las clases cubren todo el territorio
  assert.ok(c.usos.some((u) => u.bosque && u.nombre === 'Bosque templado'));
  assert.equal(comparar(ESTADO, 2025, 2000), null); assert.equal(comparar(ESTADO, 2000, 2000), null); assert.equal(comparar(ESTADO, 1900, 2000), null);
});

test('El bosque de los 125 municipios suma el del estado', () => {
  const m = mapa(2000, 2025), estado = comparar(ESTADO, 2000, 2025);
  assert.equal(m.length, 125);
  cerca(m.reduce((t, x) => t + x.bosqueHasta, 0), estado.bosqueHasta, estado.bosqueHasta * 0.005);
  cerca(m.reduce((t, x) => t + x.perdida, 0), estado.perdida, estado.perdida * 0.01);
});

test('La API pública entrega catálogo, mapa y territorio, y rechaza periodos y municipios que no existen', async () => {
  const base = await api('/publico/masa-forestal');
  assert.equal(base.datos.territorios.length, 126); assert.deepEqual(base.datos.anios, ANIOS); assert.equal(base.datos.fuente.licencia, 'CC-BY');
  assert.equal((await api('/publico/masa-forestal/mapa?desde=2010&hasta=2020')).datos.length, 125);
  const toluca = (await api('/publico/masa-forestal/territorios/15106?desde=2010&hasta=2020')).datos;
  assert.deepEqual([toluca.comparacion.nombre, toluca.comparacion.desde, toluca.comparacion.hasta, toluca.serie.length], ['Toluca', 2010, 2020, ANIOS.length]);
  assert.equal((await api('/publico/masa-forestal/mapa?desde=2020&hasta=2010')).estado, 400);
  assert.equal((await api('/publico/masa-forestal/mapa?desde=1900&hasta=2010')).estado, 400);
  assert.equal((await api('/publico/masa-forestal/territorios/99999')).estado, 404);
  assert.equal((await api('/publico/masa-forestal/capa?anio=1900')).estado, 400);
});
