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

// Calculadora de masa forestal.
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

// RN-8. Puntaje del dictamen técnico: suma los puntos de la opción elegida en cada criterio de la tabla del programa (PSAH-032 a PSAH-035).
// respuestas: { número de criterio: índice de la opción }. Devuelve los puntos y los criterios que faltan por contestar.
export function puntaje(criterios, respuestas = {}) {
  const faltan = criterios.filter((c) => c.opciones[respuestas[c.numero]] == null).map((c) => c.numero);
  const puntos = criterios.reduce((t, c) => t + (c.opciones[respuestas[c.numero]]?.[1] ?? 0), 0);
  return { puntos, faltan, maximo: criterios.reduce((t, c) => t + Math.max(...c.opciones.map((o) => o[1])), 0) };
}

// RN-9. Asignación cuando el presupuesto no alcanza: del puntaje más alto hacia abajo y, en empate, por fecha de registro
// (PSAH-036, PSAH-037, CC-081, PLAN-063). Sin tabla de puntos publicada, cuenta el orden de recepción (PSAH-021, CC-039, PLAN-064).
// Lectura nuestra: la lista se recorre en orden y se detiene en la primera solicitud que ya no alcanza; esa y las siguientes van a lista de espera.
export function asignar(filas, presupuesto) {
  const orden = [...filas].sort((a, b) => (b.puntos ?? 0) - (a.puntos ?? 0) || a.fecha.localeCompare(b.fecha) || a.folio.localeCompare(b.folio));
  let resto = Number(presupuesto) || 0, corte = false;
  const lista = orden.map((f, i) => {
    if (!corte && f.monto <= resto) { resto -= f.monto; return { ...f, lista: 'beneficiaria', orden: i + 1 }; }
    corte = true; return { ...f, lista: 'espera', orden: i + 1 };
  });
  const suma = (l) => lista.filter((f) => f.lista === l).reduce((t, f) => t + f.monto, 0);
  return { lista, asignado: suma('beneficiaria'), en_espera: suma('espera'), disponible: resto };
}

// RN-10. Ministraciones. PSAHEM y Plantaciones pagan 70% después de la firma del contrato y 30% al concluir (PSAH-022, PSAH-023, PLAN-011, PLAN-012, PLAN-020).
// Capturando Carbono paga una sola vez si la superficie aprobada es de 5 hectáreas o menos, y 70% y 30% si es mayor (CC-018, CC-020, CC-021).
const centavos = (n) => Math.round(n * 100) / 100;
export function ministraciones(programa, superficie, monto) {
  if (programa === 'CC' && superficie <= 5) return [{ numero: 1, pct: 100, monto: centavos(monto) }];
  const primera = centavos(monto * 0.7);
  return [{ numero: 1, pct: 70, monto: primera }, { numero: 2, pct: 30, monto: centavos(monto - primera) }];
}

// RN-11. Plazo para firmar el Contrato de Adhesión: 10 días hábiles desde la notificación (CC-105, PLAN-089).
// Las reglas de PSAHEM remiten a «los plazos de la Convocatoria» sin dar el número (PSAH-153): usamos los mismos 10 días y es lectura nuestra.
export const DIAS_FIRMA = 10;
export const limiteFirma = (notificacion, inhabiles) => fechaLimite(notificacion, DIAS_FIRMA, inhabiles, null);

// RN-12. Segunda ministración según lo verificado en campo. Con menos del 70% de la superficie no hay segundo pago y procede el reintegro
// (CC-116, PLAN-091, PSAH-126). Entre 70% y 100% se paga «la parte proporcional del porcentaje realizado» (CC-022, PLAN-012):
// la leemos como el monto que corresponde a lo realizado menos lo ya pagado.
export const MINIMO_REALIZADO = 70;
export function segundaMinistracion(monto, primera, pct) {
  if (pct < MINIMO_REALIZADO) return { procede: false, monto: 0 };
  return { procede: true, monto: Math.max(0, centavos(monto * Math.min(pct, 100) / 100 - primera)) };
}

// Etapa en la que está un apoyo aprobado y a quién le toca el siguiente paso. El orden sale de las reglas de operación:
// contrato (PSAH-153, CC-152), notificación y cita (PLAN-120), firma (PSAH-158), pago (PSAH-159, CC-155, PLAN-122), informe final (PSAH-111, CC-019),
// verificación en campo (PSAH-024, PLAN-035) y segunda ministración (PSAH-166, CC-156, PLAN-125).
export const PASOS = {
  contrato: ['Generar el contrato', 'area'], notificar: ['Notificar y citar a firma', 'ventanilla'], firmar: ['Registrar la firma del contrato', 'ventanilla'],
  firma_vencida: ['Plazo de firma vencido', 'ejecutora'], solicitar: ['Solicitar la ministración', 'area'], dispersar: ['Dispersar el pago', 'finanzas'],
  recibido: ['Confirmar que se recibió el pago', 'ventanilla'], comprobar: ['Recibir el informe final', 'ventanilla'], verificar: ['Registrar la verificación en campo', 'ventanilla'],
  incumplimiento: ['Incumplimiento por resolver', 'ejecutora'], reintegro: ['Registrar el reintegro', 'ejecutora'], baja: ['Baja', null], cerrado: ['Cerrado', null],
};
export function etapa(a, pagos, hoy) {
  const p = (clave, pago) => ({ clave, texto: PASOS[clave][0], toca: PASOS[clave][1], ...(pago && { pago }) });
  if (a.baja_fecha) return p(a.reintegro > 0 && !a.reintegro_fecha ? 'reintegro' : 'baja');
  if (!a.contrato) return p('contrato');
  if (!a.notificada) return p('notificar');
  if (!a.firmada) return p(hoy > a.limite_firma ? 'firma_vencida' : 'firmar');
  const pendiente = (x) => (!x.solicitada ? p('solicitar', x.numero) : !x.dispersada ? p('dispersar', x.numero) : !x.recibida ? p('recibido', x.numero) : null);
  const [uno, dos] = [...pagos].sort((x, y) => x.numero - y.numero);
  const e1 = uno && pendiente(uno); if (e1) return e1;
  if (!a.comprobada) return p('comprobar');
  if (!a.verificada) return p('verificar');
  if (a.pct < MINIMO_REALIZADO) return p('incumplimiento');
  const e2 = dos && !dos.cancelada && pendiente(dos); if (e2) return e2;
  return p('cerrado');
}
