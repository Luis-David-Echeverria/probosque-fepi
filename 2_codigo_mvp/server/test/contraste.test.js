// Accesibilidad: contraste de la paleta de la interfaz según WCAG 2.2 (criterios 1.4.3 y 1.4.11).
// Lee los colores de client/src/estilos.css, así que si alguien cambia la paleta y baja el contraste, la prueba falla.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../client/src/estilos.css', import.meta.url), 'utf8');
const v = Object.fromEntries([...css.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const BLANCO = '#ffffff', PORTADA = '#256a49', TEXTO_PORTADA = '#e3eedd';

const TEXTO = [   // [qué es, color del texto, color del fondo]
  ['texto sobre el fondo', v.tinta, v.niebla], ['texto sobre tarjeta', v.tinta, v.papel], ['texto secundario sobre el fondo', v.gris, v.niebla],
  ['texto secundario sobre tarjeta', v.gris, v.papel], ['subtítulos color corteza', v.corteza, v.papel], ['enlaces', v.pino, v.papel], ['enlaces sobre el fondo', v.pino, v.niebla],
  ['botón principal', BLANCO, v.pino], ['botón sobre la portada', v.tinta, v.liquen], ['título de la portada', BLANCO, PORTADA], ['texto de la portada', TEXTO_PORTADA, PORTADA],
  ['aviso de plazo', v.ambar, v['ambar-f']], ['error', v.rojo, v['rojo-f']], ['estado turnada', v.azul, v['azul-f']], ['estado completa', v.pino, v['verde-f']],
  ...['psahem', 'cc', 'plan', 'peg'].map((p) => [`encabezado del programa ${p}`, BLANCO, v[p]]),
  ['resultado de la calculadora', BLANCO, v.tinta], ['resultado favorable', v.liquen, v.tinta],
];
const NO_TEXTO = [   // bordes de campos y foco: 3 a 1
  ['borde de campos sobre tarjeta', v.borde, v.papel], ['borde de campos sobre el fondo', v.borde, v.niebla], ['indicador de foco sobre tarjeta', v.hoja, v.papel], ['indicador de foco sobre el fondo', v.hoja, v.niebla],
];
test('WCAG 1.4.3: todo el texto tiene contraste de 4.5 a 1 o más', () => {
  for (const [que, a, b] of TEXTO) assert.ok(contraste(a, b) >= 4.5, `${que}: ${contraste(a, b).toFixed(2)}`);
});
test('WCAG 1.4.11: bordes de campos e indicador de foco tienen contraste de 3 a 1 o más', () => {
  for (const [que, a, b] of NO_TEXTO) assert.ok(contraste(a, b) >= 3, `${que}: ${contraste(a, b).toFixed(2)}`);
});
if (process.argv.includes('--tabla')) for (const [que, a, b] of [...TEXTO, ...NO_TEXTO]) console.log(`${que}|${a}|${b}|${contraste(a, b).toFixed(1)}`);
