// Masa forestal del Estado de México por municipio y por año, al estilo de Geobosques (Perú): bosque, pérdida y ganancia.
// Las superficies vienen de MapBiomas México (CC-BY) y se guardan en server/masa/masaForestal.json con 3_generadores/masa_forestal/descargar.py.
// Son datos de cartografía satelital a 30 m: sirven para ver la tendencia, no sustituyen la medición en campo.
import { readFileSync } from 'node:fs';

const D = JSON.parse(readFileSync(new URL('../masa/masaForestal.json', import.meta.url), 'utf8'));
export const ANIOS = D.anios, ESTADO = '15';
const BOSQUE = Object.keys(D.clases).filter((c) => D.clases[c].bosque);
const r1 = (n) => Math.round(n * 10) / 10, pct = (parte, total) => (total ? Math.round((parte / total) * 1000) / 10 : 0);
const suma = (lista, desde, hasta) => r1(lista.slice(desde + 1, hasta + 1).reduce((t, x) => t + x, 0));   // lo ocurrido después del año inicial y hasta el final
const bosque = (t, i) => r1(BOSQUE.reduce((s, c) => s + (t.ha[c]?.[i] || 0), 0));

export const territorios = () => Object.entries(D.territorios).map(([clave, t]) => ({ clave, nombre: t.nombre }))
  .sort((a, b) => (a.clave === ESTADO ? -1 : b.clave === ESTADO ? 1 : a.nombre.localeCompare(b.nombre, 'es')));

// Bosque de cada año, con lo que se perdió y se ganó respecto del año anterior.
export function serie(clave) {
  const t = D.territorios[clave]; if (!t) return null;
  return ANIOS.map((anio, i) => ({ anio, bosque: bosque(t, i), pct: pct(bosque(t, i), t.areaHa), perdida: t.perdida[i], ganancia: t.ganancia[i] }));
}

// Comparación entre dos años: bosque en cada uno, pérdida y ganancia acumuladas, y cómo cambió cada uso del suelo.
export function comparar(clave, desde, hasta) {
  const t = D.territorios[clave], a = ANIOS.indexOf(desde), b = ANIOS.indexOf(hasta);
  if (!t || a < 0 || b <= a) return null;
  const antes = bosque(t, a), ahora = bosque(t, b);
  return { clave, nombre: t.nombre, areaHa: t.areaHa, desde, hasta, bosqueDesde: antes, bosqueHasta: ahora, pctBosque: pct(ahora, t.areaHa),
    perdida: suma(t.perdida, a, b), ganancia: suma(t.ganancia, a, b), cambio: r1(ahora - antes), cambioPct: antes ? pct(ahora - antes, antes) : null,
    perdidaPct: antes ? pct(suma(t.perdida, a, b), antes) : null,
    usos: Object.entries(t.ha).map(([c, ha]) => ({ clase: Number(c), ...D.clases[c], desde: ha[a], hasta: ha[b], cambio: r1(ha[b] - ha[a]) }))
      .filter((u) => u.desde || u.hasta).sort((x, y) => y.hasta - x.hasta) };
}

// Los 125 municipios en el mismo periodo, para colorear el mapa.
export const mapa = (desde, hasta) => territorios().filter((t) => t.clave !== ESTADO).map((t) => { const { usos, ...c } = comparar(t.clave, desde, hasta); return c; });

// Capa de bosque de un año, dibujada por MapBiomas. Sus direcciones caducan, así que se piden al momento y se guardan media hora.
const API = 'https://prd.plataforma.mapbiomas.org/api/v1/mexico', capas = new Map();
async function pedir(ruta, parametros) {
  const r = await fetch(`${API}${ruta}?${new URLSearchParams([['tenantId', 'mapbiomas'], ...parametros])}`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`MapBiomas respondió ${r.status}`);
  return r.json();
}
async function capa(anio) {
  const guardada = capas.get(anio); if (guardada && Date.now() - guardada.cuando < 30 * 60000) return guardada.url;
  const subtemas = (await pedir('/themes', [])).themes.flatMap((t) => t.subthemes || []);
  const cobertura = subtemas.find((s) => s.dataType === 'annual' && s.name?.['es-ES'] === 'Cobertura').key;
  const leyenda = (await pedir('/legends', [['subthemeKey', cobertura]])).legends[0].key;
  const { url } = await pedir('/maps/map', [['subthemeKey', cobertura], ['legendKey', leyenda], ['year', anio], ['territoryId', '37-2-15'], ...BOSQUE.map((c) => ['pixelValue', c])]);
  capas.set(anio, { url, cuando: Date.now() });
  return url;
}

export function montarMasaForestal(app, { ruta, exigir }) {
  const periodo = (q) => {
    const desde = Number(q.desde) || 2000, hasta = Number(q.hasta) || ANIOS.at(-1);
    exigir(ANIOS.includes(desde) && ANIOS.includes(hasta), `Elige años entre ${ANIOS[0]} y ${ANIOS.at(-1)}.`);
    exigir(desde < hasta, 'El año inicial debe ser anterior al final.');
    return [desde, hasta];
  };
  app.get('/api/publico/masa-forestal', ruta(async (req, res) => res.json({ fuente: D.fuente, anios: ANIOS, territorios: territorios() })));
  app.get('/api/publico/masa-forestal/mapa', ruta(async (req, res) => res.json(mapa(...periodo(req.query)))));
  app.get('/api/publico/masa-forestal/territorios/:clave', ruta(async (req, res) => {
    const comparacion = comparar(req.params.clave, ...periodo(req.query));
    exigir(comparacion, 'No existe ese municipio.', 404);
    res.json({ comparacion, serie: serie(req.params.clave) });
  }));
  // Si MapBiomas no responde, la pantalla sigue con el mapa por municipio.
  app.get('/api/publico/masa-forestal/capa', ruta(async (req, res) => {
    exigir(ANIOS.includes(Number(req.query.anio)), `Elige un año entre ${ANIOS[0]} y ${ANIOS.at(-1)}.`);
    res.json({ url: await capa(Number(req.query.anio)).catch(() => null) });
  }));
}
