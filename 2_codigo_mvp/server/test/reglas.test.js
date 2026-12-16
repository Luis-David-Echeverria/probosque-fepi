import test from 'node:test';
import assert from 'node:assert/strict';
import { fechaLimite, folio, requisitosAplicables, estado, calculadora, cuentaDocumentos, feriados, deCurp, dictaminar, votacion, ultimaInvitacion, primeraSesion } from '../src/reglas.js';
import { REQUISITOS_2026, CONCEPTOS_2026, requisitosDe } from '../src/semilla.js';

const CIERRE = '2026-03-27';
const nums = (l) => l.map((r) => r.numero);
const c = (clave) => CONCEPTOS_2026.find((x) => x.clave === clave);

test('CP-01 plazo: recibida el martes 3 de marzo vence el martes 10 (CONV-085)', () => {
  assert.equal(fechaLimite('2026-03-03', 5, CIERRE), '2026-03-10');
});
test('CP-02 plazo: recibida el miércoles 25 de marzo vence el 27, que es el cierre (CONV-086)', () => {
  assert.equal(fechaLimite('2026-03-25', 5, CIERRE), '2026-03-27');
});
test('plazo: el lunes 16 de marzo es inhábil, la del martes 10 vence el miércoles 18', () => {
  assert.equal(fechaLimite('2026-03-10', 5, CIERRE), '2026-03-18');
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
  assert.equal(estado({ ...s, faltantes: 0, porValidar: 1 }, '2026-03-11'), 'por_validar');   // ya entregó todo: la revisión pendiente es de la ventanilla
  assert.deepEqual(cuentaDocumentos([{ entregado: false }, { entregado: true }, { entregado: true, estado: 'valido' }, { entregado: true, estado: 'invalido' }]), { faltantes: 2, porValidar: 1 });
});
test('días inhábiles: los calcula el sistema para cualquier año (LFT, artículo 74)', () => {
  assert.deepEqual(feriados(2026), ['2026-01-01', '2026-02-02', '2026-03-16', '2026-05-01', '2026-09-16', '2026-11-16', '2026-12-25']);
  assert.equal(feriados(2027)[1], '2027-02-01');
});
test('cada convocatoria pide solo los documentos de su programa (FORM-009, FORM-021)', () => {
  assert.deepEqual(['PSAHEM', 'CC', 'PLAN'].map((p) => nums(requisitosDe(p)).slice(8)), [[11], [10], [10]]);
  assert.ok(requisitosDe('PEG').every((r) => r.numero > 100));
});
test('CURP: da la edad cumplida y el sexo', () => {
  assert.deepEqual(deCurp('GUEE920115MMCJMX09', '2026-01-14'), { edad: 33, sexo: 'M' }); assert.equal(deCurp('GUEE920115MMCJMX09', '2026-01-15').edad, 34);
  assert.equal(deCurp('GUEE100115HMCJMXA9', '2026-12-15').edad, 16); assert.equal(deCurp('no es una curp', '2026-01-01').edad, null);
});
test('RN-20: el dictamen sale al final, y lo que no se cumple queda como motivo fundado (PSAH-149)', () => {
  const r = [{ clave: 'a', texto: 'Acredita la propiedad' }, { clave: 'b', texto: 'Sin litigios' }];
  assert.equal(dictaminar(r, { a: true }).faltan.length, 1); assert.equal(dictaminar(r, { a: true }).cumple, false);
  assert.deepEqual([dictaminar(r, { a: true, b: true }).cumple, dictaminar(r, { a: true, b: true }).motivo], [true, null]);
  assert.equal(dictaminar(r, { a: false, b: true }, { a: 'La escritura es de otro predio' }).motivo, 'No cumple «Acredita la propiedad»: La escritura es de otro predio');
  assert.equal(dictaminar(r, { a: false, b: true }).sinObservacion.length, 1);
});
test('RN-19: los votos suman los integrantes presentes y en empate decide la Presidencia (CC-131, PLAN-107, PEGR-094)', () => {
  assert.equal(votacion({ favor: 5, contra: 1, abstencion: 1 }, 7).aprobado, true); assert.equal(votacion({ favor: 5, contra: 1 }, 7).validos, false); assert.equal(votacion({ favor: 9 }, 7).validos, false);
  assert.equal(votacion({ favor: 3, contra: 3, abstencion: 1 }, 7).aprobado, false); assert.equal(votacion({ favor: 3, contra: 3, abstencion: 1, calidad: true }, 7).aprobado, true);
  assert.equal(votacion({ favor: 2, contra: 5, calidad: true }, 7).aprobado, false);
});
test('RN-15: la última invitación válida respeta la anticipación de cada sesión', () => {
  for (const f of ['2026-12-15', '2026-12-16', '2026-12-28', '2026-03-17']) for (const [tipo, dias] of [['ordinaria', 3], ['ordinaria', 5], ['extraordinaria', 3]]) {
    const i = ultimaInvitacion(f, tipo, dias); assert.ok(primeraSesion(i, tipo, dias) <= f, `${f} ${tipo}`);
  }
  assert.equal(ultimaInvitacion('2026-12-15', 'extraordinaria', 3), '2026-12-14');
});
test('HU-08 calculadora Capturando Carbono: 10 ha con 7,000 árboles da 70% y $20,000 (CC-028, CONV-049)', () => {
  const r = calculadora(c('CC'), { superficie: 10, zona: 'templada', arboles: 7000 });
  assert.equal(r.densidad, 70); assert.equal(r.elegible, true); assert.equal(r.monto, 20000);
});
test('HU-08 calculadora Capturando Carbono: 55% no alcanza en zona templada pero sí en semiárida (CONV-048)', () => {
  assert.equal(calculadora(c('CC'), { superficie: 10, zona: 'templada', arboles: 5500 }).elegible, false);
  assert.equal(calculadora(c('CC'), { superficie: 10, zona: 'semiarida', arboles: 5500 }).elegible, true);
});
test('HU-08 calculadora Capturando Carbono: el apoyo topa en 200 ha (CONV-050)', () => {
  const r = calculadora(c('CC'), { superficie: 250, arboles: 250000 });
  assert.equal(r.superficiePagable, 200); assert.equal(r.monto, 400000);
});
test('HU-08 calculadora PSAHEM cuenca alta: $3,500 por ha, y $3,600 con tope de 450 ha si hay certificación FSC (CONV-034, CONV-035)', () => {
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 100, cobertura: 80 }).monto, 350000);
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 500, cobertura: 80 }).monto, 400 * 3500);
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 500, cobertura: 80, fsc: true }).monto, 450 * 3600);
});
test('HU-08 calculadora PSAHEM: menos de 20 ha o cobertura menor al mínimo no es elegible (CONV-033)', () => {
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 10, cobertura: 80 }).elegible, false);
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 50, cobertura: 45, zona: 'templada' }).elegible, false);
  assert.equal(calculadora(c('PSA-ALTA'), { superficie: 50, cobertura: 45, zona: 'tropical' }).elegible, true);
});
test('HU-08 calculadora Plantaciones: plantación comercial a $10,000 por ha, de 1 a 150 ha (CONV-052, CONV-053)', () => {
  assert.equal(calculadora(c('PFC'), { superficie: 12 }).monto, 120000);
  assert.equal(calculadora(c('PFC'), { superficie: 0.5 }).elegible, false);
});
