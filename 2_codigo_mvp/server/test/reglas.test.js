import test from 'node:test';
import assert from 'node:assert/strict';
import { fechaLimite, folio, requisitosAplicables, estado, calculadora } from '../src/reglas.js';
import { REQUISITOS_2026, CONCEPTOS_2026 } from '../src/semilla.js';

const INH = ['2026-02-02', '2026-03-16'], CIERRE = '2026-03-27';
const nums = (l) => l.map((r) => r.numero);
const c = (clave) => CONCEPTOS_2026.find((x) => x.clave === clave);

test('CP-01 plazo: recibida el martes 3 de marzo vence el martes 10 (CONV-085)', () => {
  assert.equal(fechaLimite('2026-03-03', 5, INH, CIERRE), '2026-03-10');
});
test('CP-02 plazo: recibida el miércoles 25 de marzo vence el 27, que es el cierre (CONV-086)', () => {
  assert.equal(fechaLimite('2026-03-25', 5, INH, CIERRE), '2026-03-27');
});
test('plazo: el lunes 16 de marzo es inhábil, la del martes 10 vence el miércoles 18', () => {
  assert.equal(fechaLimite('2026-03-10', 5, INH, CIERRE), '2026-03-18');
});
test('CP-08 folio: sexta solicitud de la Delegación 01 en 2026 (LST-021)', () => {
  assert.equal(folio(2026, '01', 6), 'PB2601006');
});
test('CP-04 documentos: núcleo agrario que pide PSAHEM, 1 a 6 (FORM-009)', () => {
  const s = { tipo: 'nucleo_agrario', conceptos: [{ clave: 'PSA-ALTA', programa: 'PSAHEM' }] };
  assert.deepEqual(nums(requisitosAplicables(REQUISITOS_2026, s)), [1, 2, 3, 4, 5, 6]);
});
test('CP-05 documentos: persona física que pide PSAHEM, 1 a 4; con predio certificado se agrega el 11', () => {
  const s = { tipo: 'propietario', conceptos: [{ clave: 'PSA-ALTA', programa: 'PSAHEM' }] };
  assert.deepEqual(nums(requisitosAplicables(REQUISITOS_2026, s)), [1, 2, 3, 4]);
  assert.deepEqual(nums(requisitosAplicables(REQUISITOS_2026, { ...s, certificado: true })), [1, 2, 3, 4, 11]);
});
test('documentos: sociedad con representante que pide Capturando Carbono', () => {
  const s = { tipo: 'sociedad', representante: true, conceptos: [{ clave: 'CC', programa: 'CC' }] };
  assert.deepEqual(nums(requisitosAplicables(REQUISITOS_2026, s)), [1, 2, 3, 4, 7, 8, 10]);
});
test('RN-6 refrendo con documentación legal vigente: solo la CURP (FORM-012)', () => {
  const s = { tipo: 'nucleo_agrario', refrendo: true, docLegalVigente: true, conceptos: [{ clave: 'CC', programa: 'CC' }] };
  assert.deepEqual(nums(requisitosAplicables(REQUISITOS_2026, s)), [2]);
});
test('CP-03 estado: pendiente dentro del plazo y desechada al vencer (CONV-087)', () => {
  const s = { faltantes: 1, fechaLimite: '2026-03-10' };
  assert.equal(estado(s, '2026-03-10'), 'pendiente');
  assert.equal(estado(s, '2026-03-11'), 'desechada');
  assert.equal(estado({ ...s, faltantes: 0 }, '2026-03-11'), 'completa');
});
test('HU-61 calculadora Capturando Carbono: 10 ha con 7,000 árboles da 70% y $20,000 (CC-028, CONV-049)', () => {
  const r = calculadora(c('CC'), { superficie: 10, zona: 'templada', arboles: 7000 });
  assert.equal(r.densidad, 70); assert.equal(r.elegible, true); assert.equal(r.monto, 20000);
});
test('HU-61 calculadora Capturando Carbono: 55% no alcanza en zona templada pero sí en semiárida (CONV-048)', () => {
  assert.equal(calculadora(c('CC'), { superficie: 10, zona: 'templada', arboles: 5500 }).elegible, false);
  assert.equal(calculadora(c('CC'), { superficie: 10, zona: 'semiarida', arboles: 5500 }).elegible, true);
});
test('HU-61 calculadora Capturando Carbono: el apoyo topa en 200 ha (CONV-050)', () => {
  const r = calculadora(c('CC'), { superficie: 250, arboles: 250000 });
  assert.equal(r.superficiePagable, 200); assert.equal(r.monto, 400000);
});
test('HU-61 calculadora PSAHEM cuenca alta: $3,500 por ha, y $3,600 con tope de 450 ha si hay certificación FSC (CONV-034, CONV-035)', () => {
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 100, cobertura: 80 }).monto, 350000);
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 500, cobertura: 80 }).monto, 400 * 3500);
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 500, cobertura: 80, fsc: true }).monto, 450 * 3600);
});
test('HU-61 calculadora PSAHEM: menos de 20 ha o cobertura menor al mínimo no es elegible (CONV-033)', () => {
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 10, cobertura: 80 }).elegible, false);
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 50, cobertura: 45, zona: 'templada' }).elegible, false);
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 50, cobertura: 45, zona: 'tropical' }).elegible, true);
});
test('HU-61 calculadora Plantaciones: plantación comercial a $10,000 por ha, de 1 a 150 ha (CONV-052, CONV-053)', () => {
  assert.equal(calculadora(c('PFC'), { superficie: 12 }).monto, 120000);
  assert.equal(calculadora(c('PFC'), { superficie: 0.5 }).elegible, false);
});
