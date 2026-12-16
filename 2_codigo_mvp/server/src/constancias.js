// Acuses con sello digital. Cada paso del trámite deja un acuse en el expediente, con un código que cualquiera puede comprobar en la página pública.
// Hace el papel del sello y la firma de quien atiende: el código solo lo puede generar el sistema, queda ligado a la cuenta que hizo el paso,
// y la huella cambia si alguien altera el acuse o alguno de los anteriores. No es una firma electrónica avanzada: ningún documento oficial la describe.
// Los datos del acuse no llevan nombre, CURP ni datos del predio (PSAH-055).
import { createHash, createHmac, randomBytes } from 'node:crypto';

export const TIPOS = {
  recepcion: 'Recepción de la solicitud', modificacion: 'Modificación de la solicitud', observaciones: 'Documentos por corregir', validacion: 'Validación de documentos', turno: 'Turno del expediente al área responsable', visita: 'Visita en campo', dictamen_tecnico: 'Dictamen técnico', dictamen_juridico: 'Dictamen jurídico',
  resultado: 'Resultado de la asignación', notificacion: 'Notificación y cita a firma', contrato: 'Firma del Contrato de Adhesión', pago: 'Pago dispersado',
  recibido: 'Pago recibido por la persona beneficiaria', comprobacion: 'Informe final de actividades recibido', verificacion: 'Verificación en campo',
  reportes: 'Reportes mensuales de actividades', informe_nucleo: 'Evidencia de informe al núcleo agrario', vale_planta: 'Vale de salida de planta', entrega_planta: 'Entrega de planta',
  baja: 'Baja del programa', reintegro: 'Reintegro registrado', cierre: 'Cierre del apoyo',
};
const LETRAS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
// texto estable: las llaves siempre en el mismo orden, para que la huella no dependa de cómo guarde el JSON la base de datos
const estable = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${estable(v[k])}`).join(',')}}`
  : Array.isArray(v) ? `[${v.map(estable).join(',')}]` : JSON.stringify(v ?? null));
const huellaDe = (c) => createHash('sha256').update(estable({ folio: c.folio, tipo: c.tipo, fecha: c.fecha, momento: c.momento, emisor: c.emisor, datos: c.datos, anterior: c.anterior || '' })).digest('hex');
const codigoDe = (secreto, huella) => { const b = createHmac('sha256', secreto).update(huella).digest(); return 'AC-' + [0, 1, 2, 3].map((i) => LETRAS[b[i] % 32]).join('') + '-' + [4, 5, 6, 7].map((i) => LETRAS[b[i] % 32]).join(''); };

// La llave del sello se genera una vez y vive en la base; en producción iría en una variable de entorno o en un módulo de seguridad.
export async function secreto(db) {
  const fila = (await db.query(`select valor from ajustes where clave='sello'`)).rows[0];
  if (fila?.valor) return fila.valor;
  const nuevo = process.env.SELLO || randomBytes(32).toString('hex');
  await db.query(`insert into ajustes values ('sello', $1) on conflict (clave) do update set valor=excluded.valor`, [nuevo]);
  return nuevo;
}

// Guarda un acuse. tx puede ser la base o una transacción. Devuelve el código.
export async function sellar(tx, llave, { solicitud_id, folio, tipo, fecha, usuario, datos = {} }) {
  const anterior = (await tx.query('select huella from constancias where solicitud_id=$1 order by id desc limit 1', [solicitud_id])).rows[0]?.huella || '';
  const c = { folio, tipo, fecha, momento: new Date().toISOString(), emisor: usuario?.nombre || 'Sistema', datos, anterior };
  const huella = huellaDe(c), codigo = codigoDe(llave, huella);
  await tx.query('insert into constancias (codigo, solicitud_id, tipo, fecha, momento, usuario_id, emisor, datos, anterior, huella) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
    [codigo, solicitud_id, tipo, fecha, c.momento, usuario?.id ?? null, c.emisor, JSON.stringify(datos), anterior, huella]);
  return codigo;
}

// Comprueba un código: el acuse existe, su contenido no cambió y el código corresponde a la llave del sistema.
export async function verificar(db, llave, codigo) {
  const c = (await db.query('select c.*, s.folio from constancias c join solicitudes s on s.id=c.solicitud_id where c.codigo=$1', [String(codigo || '').trim().toUpperCase()])).rows[0];
  if (!c) return null;
  const integro = huellaDe(c) === c.huella && codigoDe(llave, c.huella) === c.codigo;
  return { codigo: c.codigo, integro, tipo: c.tipo, texto: TIPOS[c.tipo], folio: c.folio, fecha: c.fecha, datos: c.datos };   // sin quién lo emitió: la consulta es pública
}
