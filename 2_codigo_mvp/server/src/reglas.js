// Reglas de negocio del MVP. Cada regla cita la evidencia del Análisis de necesidades de donde sale.
// No guardan datos: reciben los parámetros del ejercicio y devuelven el resultado, para poder probarse solas.

const DIA = 86400000;
const aFecha = (s) => new Date(s + 'T00:00:00Z');
const aTexto = (d) => d.toISOString().slice(0, 10);

export function esHabil(fecha, inhabiles = []) {
  const d = aFecha(fecha).getUTCDay();
  return d !== 0 && d !== 6 && !inhabiles.includes(fecha);
}

// RN-1 y RN-2. Cinco días hábiles para completar documentos (CONV-085), sin pasar del cierre (CONV-086, CONV-091).
// Contamos desde el día hábil siguiente a la recepción: es nuestra lectura de «a partir de la recepción».
export function fechaLimite(recepcion, plazoDias, inhabiles, cierre) {
  let d = aFecha(recepcion), n = 0;
  while (n < plazoDias) {
    d = new Date(d.getTime() + DIA);
    if (esHabil(aTexto(d), inhabiles)) n++;
  }
  const limite = aTexto(d);
  return cierre && limite > cierre ? cierre : limite;
}

// RN-5. Folio: PB + año (2) + delegación (2) + consecutivo (LST-021). El consecutivo de 3 dígitos es supuesto nuestro.
export function folio(ejercicio, claveDelegacion, consecutivo) {
  return `PB${String(ejercicio).slice(-2)}${claveDelegacion}${String(consecutivo).padStart(3, '0')}`;
}

// Lista de documentos que aplica (FORM-009, FORM-011, FORM-012).
// requisito.regla: {siempre} | {tipos:[...]} | {representante} | {conceptos:[claves]} | {programa, certificado}
// solicitud: {tipo, representante, conceptos:[{clave, programa}], certificado, refrendo, docLegalVigente}
export function requisitosAplicables(requisitos, s) {
  // RN-6. Refrendo con documentación legal vigente en archivo: solo la CURP además de la solicitud (FORM-012).
  if (s.refrendo && s.docLegalVigente) return requisitos.filter((r) => r.numero === 2);
  return requisitos.filter((r) => {
    const g = r.regla || {};
    if (g.siempre) return true;
    if (g.tipos) return g.tipos.includes(s.tipo);
    if (g.representante) return !!s.representante;
    if (g.conceptos) return s.conceptos.some((c) => g.conceptos.includes(c.clave));
    if (g.programa) return s.conceptos.some((c) => c.programa === g.programa) && (!g.certificado || !!s.certificado);
    return false;
  });
}

// Estado de la solicitud. RN-3: si al vencer el plazo faltan documentos, queda desechada (CONV-087).
export function estado({ faltantes, fechaLimite: limite, turnada }, hoy) {
  if (turnada) return 'turnada';
  if (faltantes === 0) return 'completa';
  return hoy > limite ? 'desechada' : 'pendiente';
}

// Calculadora de masa forestal (PROVISIONAL: el alcance lo definirá el profesor).
// Con lo que dicen las reglas calcula la densidad o cobertura arbolada del predio, revisa los
// límites del concepto y estima el monto. Los parámetros vienen del concepto de la convocatoria.
//  - Capturando Carbono: densidad = árboles por hectárea / 1,000 (CC-028); mínimo 60% templada, 50% semiárida o tropical (CONV-048).
//  - PSAHEM: cobertura arbolada mínima 50% templado, 40% tropical caducifolio y semiáridas (CONV-033, CONV-036).
//  - Plantaciones: solo límites de superficie y monto (CONV-052 a CONV-057).
export function calculadora(concepto, { superficie, zona = 'templada', arboles, cobertura, fsc = false }) {
  const p = concepto.params || {};
  const avisos = [];
  let elegible = true;
  const falla = (t) => { elegible = false; avisos.push(t); };
  const sup = Number(superficie);
  if (!(sup > 0)) return { elegible: false, avisos: ['Captura una superficie mayor que cero.'] };

  let densidad = null;
  if (p.metodo === 'densidad') {
    if (!(Number(arboles) >= 0)) return { elegible: false, avisos: ['Captura el número de árboles del predio.'] };
    densidad = Math.min(100, (Number(arboles) / sup / p.arbolesPorHa100) * 100);
  } else if (p.metodo === 'cobertura') {
    if (!(Number(cobertura) >= 0)) return { elegible: false, avisos: ['Captura el porcentaje de cobertura arbolada.'] };
    densidad = Number(cobertura);
  }
  const minimo = p.minimos ? p.minimos[zona] : null;
  if (densidad !== null && minimo != null && densidad < minimo)
    falla(`La ${p.metodo === 'densidad' ? 'densidad' : 'cobertura'} arbolada es de ${densidad.toFixed(1)}% y el mínimo para esta zona es ${minimo}%.`);

  const supMax = fsc && p.supMaxFsc ? p.supMaxFsc : concepto.sup_max;
  if (concepto.sup_min != null && sup < concepto.sup_min) falla(`La superficie mínima es de ${concepto.sup_min} ha.`);
  let supPagable = sup;
  if (supMax != null && sup > supMax) { supPagable = supMax; avisos.push(`La superficie máxima de apoyo es de ${supMax} ha; el monto se estima sobre ese tope.`); }

  const cuota = fsc && p.montoFsc ? p.montoFsc : concepto.monto;
  const monto = elegible && cuota != null ? supPagable * cuota : null;
  if (cuota == null) avisos.push('Este concepto no tiene monto económico en la convocatoria.');
  return { elegible, densidad, minimo, superficiePagable: supPagable, cuota, monto, avisos };
}
