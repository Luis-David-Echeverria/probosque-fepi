// Documentos del expediente en PDF: dictamen técnico, dictamen jurídico y Contrato de Adhesión con sus actividades.
// Se arman al momento con lo que ya está registrado; el sello es el código del acuse del mismo paso, que se comprueba en la página pública.
// La redacción de los tres formatos es nuestra: los documentos oficiales no traen su plantilla.
import * as R from './reglas.js';
import { Pdf } from './pdf.js';
import { FILAS, puntosJuridicos, puntosTecnicos } from './dictaminacion.js';
import { PUNTOS_TECNICOS, actividadesDe } from './semilla.js';

const pesos = (v) => `$${Number(v).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const ha = (v) => `${Number(v).toLocaleString('es-MX', { maximumFractionDigits: 2 })} ha`;
const ZONAS = { templada: 'bosque templado', tropical: 'bosque tropical caducifolio', semiarida: 'zona semiárida' };
const ORDINAL = ['Primera', 'Segunda', 'Tercera', 'Cuarta'];

export function montarDocumentos(app, { q, uno, ruta, conSesion, exigir, detalle, seg, hoy }) {
  const enviar = (res, pdf, nombre) => res.set({ 'content-type': 'application/pdf', 'content-disposition': `inline; filename="${nombre}.pdf"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' }).send(pdf.salida());
  const acuse = (solicitud, tipo, concepto) => uno(`select codigo, fecha, emisor from constancias where solicitud_id=$1 and tipo=$2 and ($3::text is null or datos->>'concepto'=$3) order by id desc limit 1`, [solicitud, tipo, concepto ?? null]);
  const generales = (f) => [['Folio', f.folio], ['Programa', f.convocatoria], ['Concepto de apoyo', f.concepto], ['Persona solicitante', f.persona], ['Predio', f.predio], ['Municipio', f.municipio], ['Delegación Regional Forestal', f.delegacion_nombre], ['Fecha de recepción', R.enPalabras(f.fecha_recepcion)]];
  const sellado = (d, a) => a && d.parrafo(`Sello digital ${a.codigo}. Se comprueba en la página pública con ese código.`, { tam: 9 });
  // La solicitud se abre con las mismas reglas de siempre: la ventanilla solo ve las de su Delegación y una persona solicitante, las suyas.
  const fila = async (req, concepto) => {
    await detalle(req.params.id, req.usuario);
    const f = await uno(`${FILAS} and s.id=$1 ${concepto ? 'and sc.concepto_id=$2' : ''} limit 1`, concepto ? [Number(req.params.id), Number(concepto) || 0] : [Number(req.params.id)]);
    exigir(f, 'Ese expediente no se ha turnado.', 404); return f;
  };

  app.get('/api/documentos/dictamen-tecnico/:id/:concepto', conSesion('ventanilla', 'tecnico', 'area', 'juridica', 'ejecutora'), ruta(async (req, res) => {
    const f = await fila(req, req.params.concepto); exigir(f.tecnico, 'Ese concepto todavía no tiene dictamen técnico.', 404);
    const a = await acuse(f.id, 'dictamen_tecnico', f.concepto), d = new Pdf({ titulo: `Dictamen técnico ${f.folio}`, pie: `Dictamen técnico · ${f.folio}${a ? ` · ${a.codigo}` : ''}` });
    d.encabezado('Dictamen técnico', `Folio ${f.folio}`).seccion('Datos del expediente').datos(generales(f));
    const m = f.visita_conceptos?.find((x) => x.id === f.concepto_id), dif = R.diferenciaPoligono(f.superficie_poligono, (f.visita_conceptos || []).reduce((t, x) => t + x.superficie, 0));
    if (f.visita_fecha) d.seccion('Visita en campo').datos([['Fecha', R.enPalabras(f.visita_fecha)], ['Realizó la visita', f.visita_tecnico], ['Superficie solicitada', ha(f.superficie)], ['Superficie medida', m && ha(m.superficie)],
      ['Superficie del polígono', f.superficie_poligono && `${ha(f.superficie_poligono)}${dif?.avisa ? `, ${dif.pct}% de diferencia con la superficie medida` : ''}`], ['Tipo de vegetación', m?.zona && ZONAS[m.zona]], ['Cobertura arbolada', m?.cobertura != null && `${m.cobertura}%`], ['Árboles', m?.arboles != null && Number(m.arboles).toLocaleString('es-MX')], ['Observaciones', f.visita_observaciones]]);
    const revision = puntosTecnicos(f, null);
    d.seccion('Puntos revisados').tabla([['Punto', 6], ['Resultado', 1.6], ['Observación', 4]], revision.map((p, i) => [`${i + 1}. ${p.texto}`, f.tecnico_puntos?.[p.clave] ? 'Cumple' : 'No cumple', f.tecnico_notas?.[p.clave] || '']));
    if (f.tecnico === 'factible' && f.respuestas) {
      const criterios = await q('select numero, texto, opciones from criterios where programa=$1 order by numero', [f.programa]);
      if (criterios.length) d.seccion('Tabla de prioridad').tabla([['Criterio', 6], ['Respuesta', 4], ['Puntos', 1.4, 'der']], [...criterios.map((c) => { const o = c.opciones[f.respuestas[c.numero]] || []; return [`${c.numero}. ${c.texto}`, o[0] ?? '', o[1] ?? '']; }), ['Total', '', f.puntos]]);
    }
    d.seccion('Resultado').datos([['Dictamen', f.tecnico === 'factible' ? 'FACTIBLE' : 'NO FACTIBLE'], ['Superficie factible', f.tecnico === 'factible' && f.programa !== 'PEG' && ha(f.sup_factible)], ['Puntos', f.puntos], ['Motivo', f.motivo], ['Fecha', R.enPalabras(f.tecnico_en)]]);
    d.parrafo(`Se revisaron ${PUNTOS_TECNICOS[f.programa].length} puntos del expediente ${f.folio}. ${f.tecnico === 'factible' ? 'Todos se cumplen' : f.motivo}, por lo que se considera ${f.tecnico === 'factible' ? 'FACTIBLE' : 'NO FACTIBLE'}.`);
    sellado(d, a); d.firmas([{ nombre: f.tecnico_por, cargo: 'Área responsable del programa' }]);
    enviar(res, d, `dictamen-tecnico-${f.folio}`);
  }));

  app.get('/api/documentos/dictamen-juridico/:id', conSesion('ventanilla', 'area', 'juridica', 'ejecutora'), ruta(async (req, res) => {
    const f = await fila(req); exigir(f.juridico, 'Ese expediente todavía no tiene dictamen jurídico.', 404);
    const a = await acuse(f.id, 'dictamen_juridico'), d = new Pdf({ titulo: `Dictamen jurídico ${f.folio}`, pie: `Dictamen jurídico · ${f.folio}${a ? ` · ${a.codigo}` : ''}` });
    d.encabezado('Dictamen jurídico', `Folio ${f.folio}`).seccion('Datos del expediente').datos(generales(f).filter(([k]) => k !== 'Concepto de apoyo'));
    d.seccion('Puntos revisados').tabla([['Punto', 6], ['Resultado', 1.6], ['Observación', 4]], puntosJuridicos(f.programa, f.tipo, f.representante).map((p, i) => [`${i + 1}. ${p.texto}`, f.juridico_puntos?.[p.clave] ? 'Cumple' : 'No cumple', f.juridico_notas?.[p.clave] || '']));
    d.seccion('Resultado').datos([['Dictamen', f.juridico === 'procedente' ? 'PROCEDENTE' : 'NO PROCEDENTE'], ['Motivo', f.motivo_juridico], ['Fecha', R.enPalabras(f.juridico_en)]]);
    sellado(d, a); d.firmas([{ nombre: f.juridico_por, cargo: 'Unidad Jurídica' }]);
    enviar(res, d, `dictamen-juridico-${f.folio}`);
  }));

  // Nómina: el lote de pagos que Finanzas dispersó en una sola operación.
  app.get('/api/documentos/nomina/:id', conSesion('finanzas', 'ejecutora'), ruta(async (req, res) => {
    const n = await seg.nomina(req.params.id), d = new Pdf({ titulo: `Nómina ${n.numero}`, pie: `Nómina de pagos ${n.numero}` });
    d.encabezado('Nómina de pagos', n.numero).datos([['Fecha', R.enPalabras(n.fecha)], ['Medio de pago', n.medio === 'cheque' ? 'Cheque' : 'Transferencia'], ['Causa justificada', n.justificacion], ['Pagos', n.pagos.length], ['Total', pesos(n.total)]]);
    d.tabla([['No.', 0.8], ['Folio', 2], ['Persona beneficiaria', 4.4], ['Contrato', 2.6], ['Ministración', 1.9], ['Monto', 2.3, 'der']],
      [...n.pagos.map((p, i) => [i + 1, p.folio, p.persona, p.contrato, ORDINAL[p.numero - 1], pesos(p.monto)]), ['', '', '', '', 'Total', pesos(n.total)]]);
    d.firmas([{ nombre: n.elaboro || '', cargo: 'Elaboró' }, { nombre: 'Dirección de Administración y Finanzas', cargo: 'Autorizó' }]);
    enviar(res, d, `nomina-${n.numero}`);
  }));

  // Contrato de Adhesión: lo abre el personal y la persona beneficiaria desde su cuenta. Lleva las actividades comprometidas y los pagos.
  app.get('/api/documentos/contrato/:apoyo', conSesion('ventanilla', 'area', 'finanzas', 'ejecutora', 'solicitante'), ruta(async (req, res) => {
    const a = (await seg.cargar('where a.id=$1', [Number(req.params.apoyo) || 0], await hoy()))[0]; exigir(a, 'Ese apoyo no existe.', 404);
    const s = await detalle(a.solicitud_id, req.usuario); exigir(a.contrato, 'El contrato todavía no se genera.', 404);
    const k = s.conceptos.find((x) => x.id === a.concepto_id), peg = a.programa === 'PEG', firma = await acuse(s.id, 'contrato', a.concepto);
    const d = new Pdf({ titulo: `Contrato de Adhesión ${a.contrato}`, pie: `Contrato de Adhesión ${a.contrato} · ${s.folio}${firma ? ` · ${firma.codigo}` : ''}` });
    d.encabezado('Contrato de Adhesión', `${a.contrato} · ${s.programa_nombre} ${s.ejercicio}`);
    d.parrafo(`Contrato de Adhesión que celebran la Protectora de Bosques del Estado de México, en adelante PROBOSQUE, y ${s.persona}, en adelante la persona beneficiaria, para el apoyo aprobado a la solicitud ${s.folio}.`);
    d.seccion('Persona beneficiaria y predio').datos([['Persona beneficiaria', s.persona], ['CURP', s.curp], ['Representante legal', s.formato?.representante], ['Segunda persona beneficiaria', s.formato?.segunda], ['Guardabosque', s.formato?.propuesta],
      ['Predio', s.predio], ['Municipio', `${s.municipio}${s.localidad ? `, ${s.localidad}` : ''}`], ['Delegación Regional Forestal', s.delegacion_nombre]]);
    d.seccion('Apoyo aprobado').datos([['Concepto de apoyo', a.concepto], ['Superficie aprobada', !peg && ha(a.sup_factible)], ['Monto del apoyo', a.monto === 0 ? 'Planta, sin recurso económico' : pesos(a.monto)]]);
    const pagos = a.pagos.length ? a.pagos : R.ministraciones(a.programa, a.sup_factible, a.monto);
    if (pagos.length) d.seccion('Ministraciones').tabla([['Ministración', 3], ['Monto', 2, 'der'], ['Condición', 6]], pagos.map((p) => [ORDINAL[p.numero - 1], pesos(p.monto),
      peg ? 'Con la entrega de los reportes mensuales del periodo' : p.numero === 1 ? 'Después de firmar este contrato' : `Con el informe final y la verificación en campo de al menos ${R.MINIMO_REALIZADO}% de la superficie`]));
    d.seccion('Actividades comprometidas').lista(actividadesDe(k.clave, a.programa), true);
    d.seccion('Cláusulas').lista([
      'La persona beneficiaria realizará las actividades comprometidas en el predio y en la superficie que señala este contrato.',
      peg ? 'Cada ministración se paga con los reportes mensuales entregados; tres reportes sin entregar son causa de baja.' : `PROBOSQUE verificará en campo las actividades. Con menos de ${R.MINIMO_REALIZADO}% de la superficie realizada procede la baja y el reintegro de lo pagado.`,
      'La baja del programa la autoriza el comité del programa y obliga a reintegrar los recursos recibidos y no aplicados.',
      `Este contrato se firma en la Delegación Regional Forestal dentro de los ${R.DIAS_FIRMA} días hábiles siguientes a la notificación.`], true);
    d.datos([['Notificado', a.notificada && R.enPalabras(a.notificada)], ['Fecha límite de firma', !a.firmada && a.limite_firma && R.enPalabras(a.limite_firma)], ['Firmado', a.firmada && R.enPalabras(a.firmada)]]);
    sellado(d, firma);
    const muestra = (await uno('select u.firma from usuarios u where u.persona_id=$1 and u.firma is not null limit 1', [s.persona_id]))?.firma;
    d.firmas([{ nombre: s.formato?.representante || s.formato?.presidente || s.persona, cargo: 'Persona beneficiaria', trazos: a.firmada ? muestra : null }, { nombre: s.delegacion_nombre, cargo: 'Delegación Regional Forestal de PROBOSQUE' }]);
    enviar(res, d, `contrato-${a.contrato}`);
  }));
}
