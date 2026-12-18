// Geometría del polígono del predio. No depende de nada: la usan el servidor y la pantalla de la visita.
// Las coordenadas de campo vienen en UTM zona 14 norte (WGS84), la que cubre el Estado de México.
const A = 6378137, E2 = 0.00669437999014, K0 = 0.9996;

export function utmALatLon(x, y, zona = 14) {
  const ep2 = E2 / (1 - E2), e1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2)), mu = y / K0 / (A * (1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256));
  const f = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu);
  const sen = Math.sin(f), cos = Math.cos(f), t = Math.tan(f) ** 2, c = ep2 * cos ** 2, n = A / Math.sqrt(1 - E2 * sen ** 2), r = A * (1 - E2) / (1 - E2 * sen ** 2) ** 1.5, d = (x - 500000) / (n * K0);
  const lat = f - (n * Math.tan(f) / r) * (d ** 2 / 2 - (5 + 3 * t + 10 * c - 4 * c ** 2 - 9 * ep2) * d ** 4 / 24 + (61 + 90 * t + 298 * c + 45 * t ** 2 - 252 * ep2 - 3 * c ** 2) * d ** 6 / 720);
  const lon = (d - (1 + 2 * t + c) * d ** 3 / 6 + (5 - 2 * c + 28 * t - 3 * c ** 2 + 8 * ep2 + 24 * t ** 2) * d ** 5 / 120) / cos;
  return [lat * 180 / Math.PI, zona * 6 - 183 + lon * 180 / Math.PI];
}
// Un vértice se puede poner en el mapa si cae en el rectángulo que encierra al Estado de México.
export const enElEstado = ([x, y]) => x >= 330000 && x <= 560000 && y >= 2020000 && y <= 2250000;

// Superficie en hectáreas de un polígono con vértices en metros.
export function areaPoligono(vertices) {
  if (!Array.isArray(vertices) || vertices.length < 3) return null;
  const doble = vertices.reduce((t, [x, y], i) => { const [a, b] = vertices[(i + 1) % vertices.length]; return t + x * b - a * y; }, 0);
  return Math.round(Math.abs(doble) / 2 / 100) / 100;
}

// Aviso cuando la superficie que encierra el polígono no coincide con la superficie medida.
// Decisión nuestra: se avisa con más de 10% de diferencia. Las reglas no fijan una tolerancia.
export const TOLERANCIA_POLIGONO = 10;
export function diferenciaPoligono(area, medida) {
  if (!(area > 0) || !(medida > 0)) return null;
  const pct = Math.round(Math.abs(area - medida) / medida * 1000) / 10;
  return { area, medida, pct, avisa: pct > TOLERANCIA_POLIGONO };
}
