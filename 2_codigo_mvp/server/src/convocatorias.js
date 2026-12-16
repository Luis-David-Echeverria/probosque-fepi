// M1: convocatorias. Cada una es de un solo programa: se prepara como borrador, se publica y, desde ese momento, solo se corrige con una fe de erratas.
import * as R from './reglas.js';
import { insertarConvocatoria } from './db.js';
import { archivoValido } from './archivos.js';
import { NOMBRES_CORTOS, SEMBLANZAS, reglasYFormatos } from './semilla.js';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ORDINAL = ['', '', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava', 'Novena', 'Décima'];
const nombreDe = (programa, ejercicio, numero) => `${numero === 1 ? 'Convocatoria' : `${ORDINAL[numero] || `${numero}.ª`} convocatoria`} ${ejercicio} ${NOMBRES_CORTOS[programa]}`;
export const DOCUMENTOS = [['convocatoria', 'Convocatoria'], ['reglas', 'Reglas de operación'], ['formatos', 'Formatos']];

// Consultas de la convocatoria, que usan los demás módulos.
export function consultasConvocatoria({ q, uno, hoy }) {
  const SELECCION = `select c.*, p.nombre as programa_nombre, exists (select 1 from asignaciones a where a.convocatoria_id=c.id) as sesionada from convocatorias c join programas p on p.clave=c.programa`;
  async function completar(c) {
    c.conceptos = await q('select k.*, p.nombre as programa_nombre from conceptos k join programas p on p.clave=k.programa where convocatoria_id=$1 order by k.id', [c.id]);
    c.requisitos = await q('select * from requisitos where convocatoria_id=$1 order by numero', [c.id]);
    c.erratas = await q('select e.*, u.nombre as usuario from erratas e left join usuarios u on u.id=e.usuario_id where convocatoria_id=$1 order by numero', [c.id]);
    c.recepcion = R.recepcion(c, await hoy(), c.sesionada);
    return c;
  }
  const convocatoriaPorId = async (id) => { const c = Number(id) && await uno(`${SELECCION} where c.id=$1`, [Number(id)]); return c ? completar(c) : null; };
  // La convocatoria de una solicitud sale de los conceptos que pide: todos tienen que ser de la misma.
  async function convocatoriaDe(conceptos = []) {
    const ids = conceptos.map((x) => Number(x?.id ?? x)).filter(Boolean);
    const filas = ids.length ? await q('select distinct convocatoria_id from conceptos where id = any($1::int[])', [ids]) : [];
    return filas.length === 1 ? convocatoriaPorId(filas[0].convocatoria_id) : null;
  }
  // Las publicadas, de la más reciente a la más antigua, con su situación de hoy.
  async function convocatorias(conBorradores = false) {
    const h = await hoy();
    return (await q(`${SELECCION} where $1 or c.estado<>'borrador' order by c.ejercicio desc, c.numero desc, p.nombre`, [conBorradores])).map((c) => ({ ...c, recepcion: R.recepcion(c, h, c.sesionada) }));
  }
  // Conceptos de la convocatoria más reciente de cada programa: son los parámetros de la calculadora.
  async function conceptosVigentes() {
    const salida = [], vistas = new Set();
    for (const c of await convocatorias()) if (!vistas.has(c.programa)) { vistas.add(c.programa); salida.push(...(await convocatoriaPorId(c.id)).conceptos.filter((k) => k.abierto)); }
    return salida.sort((a, b) => a.programa.localeCompare(b.programa) || a.id - b.id);
  }
  return { convocatorias, convocatoriaPorId, convocatoriaDe, conceptosVigentes };
}

export function montarConvocatorias(app, { db, q, uno, ruta, conSesion, exigir, hoy, anotar, convocatorias, convocatoriaPorId }) {
  const puede = conSesion('ejecutora', 'admin');
  const elegida = async (id) => { const c = await convocatoriaPorId(id); exigir(c, 'Esa convocatoria no existe.', 404); return c; };
  // Tres documentos, cada uno con su nombre y su archivo.
  async function documentosDe(lista = []) {
    const salida = [];
    for (const [tipo, texto] of DOCUMENTOS) {
      const d = lista.find((x) => x?.tipo === tipo); if (!d?.archivo && !String(d?.nombre || '').trim()) continue;
      const a = d.archivo && await archivoValido(uno, d.archivo); exigir(!d.archivo || a, `El archivo de «${texto}» no se encontró: adjúntalo de nuevo.`);
      salida.push({ tipo, nombre: String(d.nombre || '').trim().slice(0, 160) || a?.nombre || texto, archivo: a?.id || null });
    }
    return salida;
  }
  function revisarFechas(b, h) {
    const ejercicio = Number(b.ejercicio);
    exigir(Number.isInteger(ejercicio) && ejercicio >= Number(h.slice(0, 4)) && ejercicio <= Number(h.slice(0, 4)) + 1, 'El ejercicio es el año en curso o el siguiente.');
    exigir(FECHA.test(b.inicio || '') && b.inicio >= h, 'La convocatoria no puede iniciar antes de hoy.');
    exigir(b.inicio.startsWith(String(ejercicio)), `La convocatoria inicia dentro del ejercicio ${ejercicio}.`);
    exigir(FECHA.test(b.cierre || '') && b.cierre >= b.inicio && b.cierre <= `${ejercicio}-12-31`, `El cierre va de la fecha de inicio al 31 de diciembre de ${ejercicio}.`);
    return ejercicio;
  }
  async function guardarConceptos(tx, c, conceptos) {
    for (const k of conceptos || []) if (c.conceptos.some((x) => x.id === k.id)) await tx.query('update conceptos set abierto=$1 where id=$2', [!!k.abierto, k.id]);
  }

  app.get('/api/convocatorias', puede, ruta(async (req, res) => {
    const cuenta = new Map((await q('select convocatoria_id, count(*)::int as n from solicitudes group by convocatoria_id')).map((x) => [x.convocatoria_id, x.n]));
    res.json((await convocatorias(true)).map((c) => ({ ...c, solicitudes: cuenta.get(c.id) || 0 })));
  }));
  // Lo que el formulario propone al elegir el programa: nombre, qué apoya, conceptos y los documentos que ya están publicados.
  app.get('/api/convocatorias/plantilla/:programa', puede, ruta(async (req, res) => {
    const programa = req.params.programa, ejercicio = Number(req.query.ejercicio) || Number((await hoy()).slice(0, 4));
    exigir(SEMBLANZAS[programa], 'Elige el programa.');
    const { n } = await uno('select coalesce(max(numero), 0)::int as n from convocatorias where programa=$1 and ejercicio=$2', [programa, ejercicio]);
    const conceptos = await q('select clave, nombre from conceptos where convocatoria_id=(select id from convocatorias where programa=$1 order by ejercicio desc, numero desc limit 1) order by id', [programa]);
    res.json({ nombre: nombreDe(programa, ejercicio, n + 1), semblanza: SEMBLANZAS[programa], documentos: reglasYFormatos(programa), conceptos });
  }));
  app.post('/api/convocatorias', puede, ruta(async (req, res) => {
    const b = req.body || {}, h = await hoy();
    exigir(SEMBLANZAS[b.programa], 'Elige el programa de la convocatoria.');
    const ejercicio = revisarFechas(b, h), documentos = await documentosDe(b.documentos);
    const base = await uno('select id from convocatorias where programa=$1 order by ejercicio desc, numero desc limit 1', [b.programa]);
    const conceptos = await q('select * from conceptos where convocatoria_id=$1 order by id', [base.id]), requisitos = await q('select * from requisitos where convocatoria_id=$1 order by numero', [base.id]);
    const { n } = await uno('select coalesce(max(numero), 0)::int as n from convocatorias where programa=$1 and ejercicio=$2', [b.programa, ejercicio]);
    const id = await db.transaction(async (tx) => {
      const c = await insertarConvocatoria(tx, { programa: b.programa, ejercicio, numero: n + 1, nombre: String(b.nombre || '').trim() || nombreDe(b.programa, ejercicio, n + 1), semblanza: String(b.semblanza ?? SEMBLANZAS[b.programa]).trim(),
        inicio: b.inicio, cierre: b.cierre, documentos }, conceptos, requisitos);
      if (b.cerrados?.length) await tx.query('update conceptos set abierto=false where convocatoria_id=$1 and clave = any($2::text[])', [c.id, b.cerrados]);
      await anotar(tx, req.usuario, 'crear', 'convocatoria', c.nombre, `recepción del ${b.inicio} al ${b.cierre}`);
      return c.id;
    });
    res.status(201).json(await convocatoriaPorId(id));
  }));
  app.get('/api/convocatorias/:id', puede, ruta(async (req, res) => res.json(await elegida(req.params.id))));
  app.put('/api/convocatorias/:id', puede, ruta(async (req, res) => {
    const b = req.body || {}, c = await elegida(req.params.id);
    exigir(c.estado === 'borrador', 'Una convocatoria publicada no se modifica: registra una fe de erratas.', 409);
    const ejercicio = revisarFechas({ ejercicio: c.ejercicio, ...b }, await hoy()), documentos = await documentosDe(b.documentos);
    exigir(ejercicio === c.ejercicio, 'El ejercicio no se puede cambiar: crea otra convocatoria.');
    await db.transaction(async (tx) => {
      await tx.query('update convocatorias set nombre=$1, semblanza=$2, inicio=$3, cierre=$4, documentos=$5 where id=$6', [String(b.nombre || '').trim() || c.nombre, String(b.semblanza || '').trim(), b.inicio, b.cierre, JSON.stringify(documentos), c.id]);
      await guardarConceptos(tx, c, b.conceptos);
      await anotar(tx, req.usuario, 'actualizar borrador', 'convocatoria', c.nombre, `recepción del ${b.inicio} al ${b.cierre}`);
    });
    res.json(await convocatoriaPorId(c.id));
  }));
  app.delete('/api/convocatorias/:id', puede, ruta(async (req, res) => {
    const c = await elegida(req.params.id); exigir(c.estado === 'borrador', 'Solo se puede eliminar un borrador.', 409);
    await db.transaction(async (tx) => {
      await tx.query('delete from conceptos where convocatoria_id=$1', [c.id]); await tx.query('delete from requisitos where convocatoria_id=$1', [c.id]); await tx.query('delete from convocatorias where id=$1', [c.id]);
      await anotar(tx, req.usuario, 'eliminar borrador', 'convocatoria', c.nombre);
    });
    res.json({ ok: true });
  }));
  // Publicar es definitivo. Si el borrador se quedó con una fecha de inicio ya pasada, la recepción inicia el día en que se publica.
  app.post('/api/convocatorias/:id/publicar', puede, ruta(async (req, res) => {
    const c = await elegida(req.params.id), h = await hoy(), inicio = c.inicio && c.inicio > h ? c.inicio : h;
    exigir(c.estado === 'borrador', 'Esa convocatoria ya está publicada.', 409);
    exigir(c.cierre >= inicio && inicio.startsWith(String(c.ejercicio)), 'La fecha de cierre ya pasó: corrige las fechas del borrador.');
    exigir(c.conceptos.some((k) => k.abierto), 'Elige al menos un concepto de apoyo.');
    const falta = DOCUMENTOS.find(([tipo]) => !c.documentos.find((d) => d.tipo === tipo)?.archivo);
    exigir(!falta, `Para publicar falta adjuntar el archivo de «${falta?.[1]}».`);
    if (c.programa === 'PEG') {   // Reglas de Guardabosques, numeral 10.1: solo se emite otra convocatoria si no hay lista de espera
      const espera = await uno(`select 1 as x from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id join convocatorias e on e.id=k.convocatoria_id where k.programa='PEG' and sc.lista='espera' and e.ejercicio=$1`, [c.ejercicio]);
      exigir(!espera, 'Guardabosques tiene lista de espera: primero se atiende antes de abrir otra convocatoria.');
    }
    await db.transaction(async (tx) => {
      await tx.query(`update convocatorias set estado='publicada', inicio=$1, publicada_en=$2 where id=$3`, [inicio, h, c.id]);
      await anotar(tx, req.usuario, 'publicar', 'convocatoria', c.nombre, `recepción del ${inicio} al ${c.cierre}`);
    });
    res.json(await convocatoriaPorId(c.id));
  }));
  // Cerrar antes de la fecha publicada, con su motivo.
  app.post('/api/convocatorias/:id/cerrar', puede, ruta(async (req, res) => {
    const c = await elegida(req.params.id), motivo = String(req.body?.motivo || '').trim(), h = await hoy();
    exigir(c.estado === 'publicada', 'Solo se cierra la recepción de una convocatoria publicada.', 409); exigir(motivo.length > 4, 'Escribe el motivo del cierre.');
    await db.transaction(async (tx) => {
      await tx.query(`update convocatorias set estado='cerrada', cerrada_en=$1, motivo_cierre=$2 where id=$3`, [h, motivo, c.id]);
      await anotar(tx, req.usuario, 'cerrar recepción', 'convocatoria', c.nombre, motivo);
    });
    res.json(await convocatoriaPorId(c.id));
  }));
  // Fe de erratas: corrige un dato de la convocatoria publicada y deja qué decía, qué debe decir, por qué, con qué oficio y quién la registró.
  const CAMPOS = { nombre: 'Nombre', semblanza: 'Qué apoya', cierre: 'Fecha de cierre', ...Object.fromEntries(DOCUMENTOS.map(([k, t]) => [`doc_${k}`, t])) };
  app.post('/api/convocatorias/:id/erratas', puede, ruta(async (req, res) => {
    const c = await elegida(req.params.id), b = req.body || {}, h = await hoy(), motivo = String(b.motivo || '').trim(), oficio = String(b.oficio || '').trim(), esDoc = String(b.campo || '').startsWith('doc_');
    exigir(c.estado === 'publicada', 'La fe de erratas corrige convocatorias publicadas.', 409);
    exigir(CAMPOS[b.campo], 'Elige el dato que se corrige.'); exigir(motivo.length > 4, 'Escribe el motivo de la corrección.'); exigir(oficio.length > 2, 'Captura el número de oficio.');
    let dice, debe = String(b.debe_decir || '').trim(), documentos = c.documentos;
    if (esDoc) {
      const tipo = b.campo.slice(4), a = await archivoValido(uno, b.archivo); exigir(a, 'Adjunta el documento corregido.');
      const nuevo = { tipo, nombre: debe || a.nombre, archivo: a.id }; dice = c.documentos.find((d) => d.tipo === tipo)?.nombre || 'Sin documento'; debe = nuevo.nombre;
      documentos = DOCUMENTOS.map(([t]) => (t === tipo ? nuevo : c.documentos.find((d) => d.tipo === t))).filter(Boolean);
    } else {
      dice = c[b.campo]; exigir(debe && debe !== dice, 'Escribe cómo debe decir.');
      if (b.campo === 'cierre') exigir(FECHA.test(debe) && debe >= h && debe >= c.inicio && debe <= `${c.ejercicio}-12-31`, `El cierre va de hoy al 31 de diciembre de ${c.ejercicio}.`);
    }
    await db.transaction(async (tx) => {
      await tx.query('insert into erratas (convocatoria_id, numero, fecha, campo, dice, debe_decir, motivo, oficio, usuario_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [c.id, c.erratas.length + 1, h, CAMPOS[b.campo], dice, debe, motivo, oficio, req.usuario.id]);
      if (esDoc) await tx.query('update convocatorias set documentos=$1 where id=$2', [JSON.stringify(documentos), c.id]);
      else await tx.query(`update convocatorias set ${b.campo}=$1 where id=$2`, [debe, c.id]);   // campo sale de la lista CAMPOS, nunca de lo que escribe la persona
      await anotar(tx, req.usuario, 'fe de erratas', 'convocatoria', c.nombre, `${CAMPOS[b.campo]}; oficio ${oficio}`);
    });
    res.status(201).json(await convocatoriaPorId(c.id));
  }));
}
