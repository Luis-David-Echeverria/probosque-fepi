// Reglas de negocio del MVP. Cada regla cita la evidencia del Análisis de necesidades de donde sale.
// No guardan datos: reciben los parámetros del ejercicio y devuelven el resultado, para poder probarse solas.

const DIA = 86400000;
const aFecha = (s) => new Date(s + 'T00:00:00Z');
const aTexto = (d) => d.toISOString().slice(0, 10);
// El día de hoy en el Estado de México, aunque el servidor esté en otro huso horario.
export const hoyReal = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });

// Días de descanso obligatorio del artículo 74 de la Ley Federal del Trabajo. Los calcula el sistema: nadie los captura.
const lunes = (anio, mes, n) => { const d = new Date(Date.UTC(anio, mes - 1, 1)); d.setUTCDate(1 + ((8 - d.getUTCDay()) % 7) + (n - 1) * 7); return aTexto(d); };
export const feriados = (anio) => [`${anio}-01-01`, lunes(anio, 2, 1), lunes(anio, 3, 3), `${anio}-05-01`, `${anio}-09-16`, lunes(anio, 11, 3), `${anio}-12-25`];
export function esHabil(fecha) {
  const d = aFecha(fecha).getUTCDay();
  return d !== 0 && d !== 6 && !feriados(Number(fecha.slice(0, 4))).includes(fecha);
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const enPalabras = (f) => { const [a, m, d] = f.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };
export const masDias = (f, n) => aTexto(new Date(aFecha(f).getTime() + n * DIA));

// RN-1 y RN-2. Cinco días hábiles para completar documentos (CONV-085), sin pasar del cierre (CONV-086, CONV-091).
// Contamos desde el día hábil siguiente a la recepción: es nuestra lectura de «a partir de la recepción».
export function fechaLimite(recepcion, plazoDias, cierre) {
  let d = aFecha(recepcion), n = 0;
  while (n < plazoDias) {
    d = new Date(d.getTime() + DIA);
    if (esHabil(aTexto(d))) n++;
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
  // Guardabosques tiene su propia lista; su refrendo solo pide el escrito de ratificación (PEGR-041).
  if (s.conceptos.some((c) => c.programa === 'PEG')) return requisitos.filter((r) => r.regla?.programa === 'PEG' && !!r.regla.refrendo === !!s.refrendo);
  // RN-6. Refrendo con documentación legal vigente en archivo: solo la CURP además de la solicitud (FORM-012).
  if (s.refrendo && s.docLegalVigente) return requisitos.filter((r) => r.numero === 2);
  return requisitos.filter((r) => {
    const g = r.regla || {};
    if (g.siempre) return true;
    if (g.tipos) return g.tipos.includes(s.tipo);
    if (g.representante) return !!s.representante;
    if (g.conceptos) return s.conceptos.some((c) => g.conceptos.includes(c.clave));
    if (g.programa === 'PEG') return false;
    if (g.programa) return s.conceptos.some((c) => c.programa === g.programa) && (!g.certificado || !!s.certificado);
    return false;
  });
}

// Estado de la solicitud. Un documento falta si no se ha recibido o si la ventanilla lo encontró inválido; cuando todos se recibieron pero alguno no se ha revisado, la solicitud está por validar.
// RN-3: si al vencer el plazo faltan documentos, queda desechada (CONV-087).
export const documentoFalta = (d) => !d.entregado || d.estado === 'invalido';
export const cuentaDocumentos = (docs) => ({ faltantes: docs.filter(documentoFalta).length, porValidar: docs.filter((d) => !documentoFalta(d) && d.estado !== 'valido').length });
export function estado({ faltantes, porValidar = 0, fechaLimite: limite, turnada }, hoy) {
  if (turnada) return 'turnada';
  if (faltantes > 0) return hoy > limite ? 'desechada' : 'pendiente';
  return porValidar > 0 ? 'por_validar' : 'completa';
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
  if (!cuota) avisos.push('Este concepto entrega planta y acompañamiento técnico, sin dinero.');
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
    if (f.monto === 0 || (!corte && f.monto <= resto)) {   // lo que solo entrega planta no gasta presupuesto
      resto -= f.monto; return { ...f, lista: 'beneficiaria', orden: i + 1 }; }
    corte = true; return { ...f, lista: 'espera', orden: i + 1 };
  });
  const suma = (l) => lista.filter((f) => f.lista === l).reduce((t, f) => t + f.monto, 0);
  return { lista, asignado: suma('beneficiaria'), en_espera: suma('espera'), disponible: resto };
}

// RN-10. Ministraciones. PSAHEM y Plantaciones pagan 70% después de la firma del contrato y 30% al concluir (PSAH-022, PSAH-023, PLAN-011, PLAN-012, PLAN-020).
// Capturando Carbono paga una sola vez si la superficie aprobada es de 5 hectáreas o menos, y 70% y 30% si es mayor (CC-018, CC-020, CC-021).
const centavos = (n) => Math.round(n * 100) / 100;
export function ministraciones(programa, superficie, monto) {
  if (!(monto > 0)) return [];   // conceptos que solo entregan planta y acompañamiento técnico (PLAN-027)
  if (programa === 'PEG') { const parte = centavos(monto / 4); return [1, 2, 3, 4].map((numero) => ({ numero, pct: 25, monto: numero < 4 ? parte : centavos(monto - parte * 3) })); }   // PEGR-009
  if (programa === 'CC' && superficie <= 5) return [{ numero: 1, pct: 100, monto: centavos(monto) }];
  const primera = centavos(monto * 0.7);
  return [{ numero: 1, pct: 70, monto: primera }, { numero: 2, pct: 30, monto: centavos(monto - primera) }];
}

// RN-11. Plazo para firmar el Contrato de Adhesión: 10 días hábiles desde la notificación (CC-105, PLAN-089).
// Las reglas de PSAHEM remiten a «los plazos de la Convocatoria» sin dar el número (PSAH-153): usamos los mismos 10 días y es lectura nuestra.
export const DIAS_FIRMA = 10;
export const limiteFirma = (notificacion) => fechaLimite(notificacion, DIAS_FIRMA, null);

// RN-12. Segunda ministración según lo verificado en campo. Con menos del 70% de la superficie no hay segundo pago y procede el reintegro
// (CC-116, PLAN-091, PSAH-126). Entre 70% y 100% se paga «la parte proporcional del porcentaje realizado» (CC-022, PLAN-012):
// la leemos como el monto que corresponde a lo realizado menos lo ya pagado.
export const MINIMO_REALIZADO = 70;
export function segundaMinistracion(monto, primera, pct) {
  if (pct < MINIMO_REALIZADO) return { procede: false, monto: 0 };
  return { procede: true, monto: Math.max(0, centavos(monto * Math.min(pct, 100) / 100 - primera)) };
}

// RN-13. Recepción de una convocatoria. Nadie puede aplicar si es borrador, si ya cerró o si el comité ya sesionó el programa.
// Guardabosques sigue recibiendo después de sesionar, porque queda abierto durante todo el ejercicio (PEGC-026).
export function recepcion(c, fecha, sesionada = false) {
  const no = (motivo) => ({ abierta: false, motivo });
  if (c.estado === 'borrador') return no('La convocatoria no está publicada.');
  if (c.estado === 'cerrada') return no('La convocatoria ya cerró la recepción de solicitudes.');
  if (c.programa !== 'PEG' && sesionada) return no('El comité ya sesionó esta convocatoria: ya no recibe solicitudes.');
  if (fecha < c.inicio) return no(`La convocatoria recibe solicitudes a partir del ${enPalabras(c.inicio)}.`);
  if (fecha > c.cierre) return no(`La convocatoria cerró el ${enPalabras(c.cierre)}.`);
  return { abierta: true };
}

// RN-14. Superficie de un polígono a partir de sus vértices en coordenadas UTM (metros), con la fórmula del área de Gauss. Devuelve hectáreas.
export function areaPoligono(vertices) {
  if (!Array.isArray(vertices) || vertices.length < 3) return null;
  const doble = vertices.reduce((t, [x, y], i) => { const [a, b] = vertices[(i + 1) % vertices.length]; return t + x * b - a * y; }, 0);
  return Math.round(Math.abs(doble) / 2 / 100) / 100;
}

// RN-15. Fecha más próxima en la que puede sesionar el comité, contada desde la invitación: días hábiles de anticipación si es ordinaria, un día si es extraordinaria (CC-133, PLAN-109, PEGR-096).
export const primeraSesion = (invitacion, tipo, dias) => (tipo === 'ordinaria' ? fechaLimite(invitacion, dias, null) : masDias(invitacion, 1));
// La invitación más tardía que permite sesionar en una fecha.
export function ultimaInvitacion(sesion, tipo, dias) { let d = masDias(sesion, -1); while (primeraSesion(d, tipo, dias) > sesion) d = masDias(d, -1); return d; }

// RN-16. Quórum: la mitad más uno de los integrantes con voto, con las personas que cada regla exige presentes (CC-135, PLAN-111, PEGR-097).
export function quorum(comite, asistentes = [], vocales = {}) {
  const total = comite.integrantes.length + (comite.vocalesPorNumero ? Number(vocales.total) || 0 : 0);
  const presentes = comite.integrantes.filter(([k]) => asistentes.includes(k)).length + (comite.vocalesPorNumero ? Math.min(Number(vocales.presentes) || 0, Number(vocales.total) || 0) : 0);
  const minimo = Math.floor(total / 2) + 1, faltan = comite.requeridos.filter((k) => !asistentes.includes(k));
  if (comite.alguno && !comite.alguno.some((k) => asistentes.includes(k))) faltan.push(comite.alguno[0]);
  return { total, presentes, minimo, faltan, hay: presentes >= minimo && faltan.length === 0 };
}
// RN-19. Votación: cada integrante presente emite un voto, a favor, en contra o abstención, y la suma no puede pasar de los presentes. Decide la mayoría y en empate la Presidencia (CC-131, PLAN-107, PEGR-094).
export function votacion({ favor, contra, abstencion, calidad } = {}, presentes) {
  const n = [favor, contra, abstencion].map((x) => Number(x) || 0), validos = n.every((x) => Number.isInteger(x) && x >= 0) && n[0] + n[1] + n[2] === presentes;
  return { favor: n[0], contra: n[1], abstencion: n[2], calidad: n[0] === n[1] && !!calidad, validos, aprobado: validos && (n[0] > n[1] || (n[0] === n[1] && !!calidad)) };
}

// RN-17. Vale de planta: se recoge en el vivero dentro de los 30 días siguientes (PLAN-079).
export const limitePlanta = (emision) => masDias(emision, 30);

// RN-18. Guardabosques: cada ministración se paga según los reportes mensuales entregados en su periodo, y tres reportes sin entregar son causa de baja
// (PEGR-011, PEGR-068, PEGR-073). Pagar la parte proporcional es lectura nuestra de «se aplica según el incumplimiento mensual, por ministración».
export const MAX_REPORTES_FALTANTES = 3;
export const montoPorReportes = (monto, esperados, entregados) => centavos(monto * entregados / esperados);

// Etapa en la que está un apoyo aprobado y a quién le toca el siguiente paso. El orden sale de las reglas de operación:
// contrato (PSAH-153, CC-152), notificación y cita (PLAN-120), firma (PSAH-158), pago (PSAH-159, CC-155, PLAN-122), informe final (PSAH-111, CC-019),
// verificación en campo (PSAH-024, PLAN-035) y segunda ministración (PSAH-166, CC-156, PLAN-125).
export const PASOS = {
  contrato: ['Generar el contrato', 'area'], notificar: ['Notificar y citar a firma', 'ventanilla'], firmar: ['Registrar la firma del contrato', 'ventanilla'],
  firma_vencida: ['Plazo de firma vencido', 'ejecutora'], solicitar: ['Solicitar la ministración', 'area'], dispersar: ['Dispersar el pago', 'finanzas'],
  recibido: ['Confirmar que se recibió el pago', 'ventanilla'], reportes: ['Registrar los reportes mensuales', 'ventanilla'], informar: ['Recibir la evidencia del informe al núcleo agrario', 'ventanilla'], comprobar: ['Recibir el informe final', 'ventanilla'], verificar: ['Registrar la verificación en campo', 'ventanilla'],
  incumplimiento: ['Incumplimiento por resolver', 'ejecutora'], reintegro: ['Registrar el reintegro', 'ejecutora'], baja: ['Baja', null], cerrado: ['Cerrado', null],
};
export function etapa(a, pagos, hoy) {
  const p = (clave, pago) => ({ clave, texto: PASOS[clave][0], toca: PASOS[clave][1], ...(pago && { pago }) });
  if (a.baja_fecha) return p(a.reintegro > 0 && !a.reintegro_fecha ? 'reintegro' : 'baja');
  if (!a.contrato) return p('contrato');
  if (!a.notificada) return p('notificar');
  if (!a.firmada) return p(hoy > a.limite_firma ? 'firma_vencida' : 'firmar');
  const pendiente = (x) => (!x.solicitada ? p('solicitar', x.numero) : !x.dispersada ? p('dispersar', x.numero) : !x.recibida ? p('recibido', x.numero) : null);
  if (a.programa === 'PEG') {   // reportes del periodo, pago, y así hasta cuatro veces; al final, la evidencia de que informó a su núcleo agrario (PEGR-059)
    const faltantes = pagos.reduce((t, x) => t + (x.reportes_entregados == null ? 0 : x.reportes_esperados - x.reportes_entregados), 0);
    for (const x of [...pagos].sort((m, n) => m.numero - n.numero)) {
      if (x.reportes_entregados == null) return faltantes >= MAX_REPORTES_FALTANTES ? p('incumplimiento') : p('reportes', x.numero);
      const e = !x.cancelada && pendiente(x); if (e) return faltantes >= MAX_REPORTES_FALTANTES ? p('incumplimiento') : e;
    }
    return faltantes >= MAX_REPORTES_FALTANTES ? p('incumplimiento') : a.comprobada ? p('cerrado') : p('informar');
  }
  const [uno, dos] = [...pagos].sort((x, y) => x.numero - y.numero);
  const e1 = uno && pendiente(uno); if (e1) return e1;
  if (!a.comprobada) return p('comprobar');
  if (!a.verificada) return p('verificar');
  if (a.pct < MINIMO_REALIZADO) return p('incumplimiento');
  const e2 = dos && !dos.cancelada && pendiente(dos); if (e2) return e2;
  return p('cerrado');
}

// Edad en años cumplidos y sexo que dice la CURP. El siglo sale del carácter 17: dígito para 1900 y letra para 2000.
export function deCurp(curp, fecha) {
  const m = /^[A-Z]{4}(\d{2})(\d{2})(\d{2})([HM])[A-Z]{5}([A-Z0-9])\d$/.exec(String(curp || '').toUpperCase()); if (!m) return { edad: null, sexo: null };
  const nacio = `${/\d/.test(m[5]) ? 19 : 20}${m[1]}-${m[2]}-${m[3]}`;
  return { edad: Number(fecha.slice(0, 4)) - Number(nacio.slice(0, 4)) - (fecha.slice(5) < nacio.slice(5) ? 1 : 0), sexo: m[4] };
}

// RN-20. Un dictamen se emite al final, cuando ya se revisaron todos los puntos: si alguno no se cumple, el resultado es negativo y ese es su motivo fundado (PSAH-149).
// revision: [{clave, texto}]. puntos: {clave: true|false}. notas: {clave: observación}.
export function dictaminar(revision, puntos = {}, notas = {}) {
  const faltan = revision.filter((x) => typeof puntos[x.clave] !== 'boolean'), fallan = revision.filter((x) => puntos[x.clave] === false), nota = (x) => String(notas[x.clave] || '').trim();
  return { faltan, fallan, sinObservacion: fallan.filter((x) => nota(x).length < 4), cumple: faltan.length === 0 && fallan.length === 0,
    motivo: fallan.length ? `No cumple: ${fallan.map((x) => `${x.texto.charAt(0).toLowerCase()}${x.texto.slice(1)}${nota(x) ? ` (${nota(x)})` : ''}`).join('; ')}` : null };
}

// Respuestas de la tabla de prioridad que ya se conocen por la solicitud. El área las confirma o las cambia.
export function prioridadSugerida(programa, { formato = {}, certificado, datos, refrendo, fecha }) {
  const grupos = formato.grupos || [], hay = (t) => grupos.some((g) => g.toLowerCase().includes(t)), si = (x) => (x ? 0 : 1), { edad, sexo } = deCurp(formato.propuesta_curp, fecha);
  if (programa === 'PEG') return { 1: si(hay('indígena')), 2: si(!formato.otro_programa), 7: si(hay('mujeres') || sexo === 'M'), 9: si(hay('jóvenes') || (edad >= 18 && edad <= 29)) };
  if (programa === 'CC') return { 2: si(refrendo), 6: si(!formato.otro_programa), 9: si(grupos.length) };
  if (programa === 'PLAN') return { 2: si(grupos.length), 3: si(refrendo) };
  return { 1: { templada: 0, tropical: 1, semiarida: 2 }[datos?.zona || 'templada'], 7: si(hay('mujeres') || hay('indígena')), 14: si(certificado) };
}
