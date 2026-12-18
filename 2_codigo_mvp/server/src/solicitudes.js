// M2: solicitudes. Pre-registro en línea, recepción y validación de documentos en ventanilla, expediente y consulta pública por folio.
import { randomBytes } from 'node:crypto';
import { hashClave } from './db.js';
import * as R from './reglas.js';
import * as C from './constancias.js';
import { archivoValido } from './archivos.js';
import { DIAS_COMPLETAR, GRUPOS, OFICINAS, TIPOS_PERSONA } from './semilla.js';

const FECHA = /^\d{4}-\d{2}-\d{2}$/, CURP = /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/, CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EN_LINEA = 'Consulta por folio';
// Documentos que faltan y documentos que nadie ha revisado, con la misma definición que usa R.cuentaDocumentos.
export const CUENTA = `(select count(*)::int from documentos d where d.solicitud_id=s.id and (not d.entregado or d.estado='invalido')) as faltantes,
  (select count(*)::int from documentos d where d.solicitud_id=s.id and d.entregado and d.estado is null) as por_validar`;
export const estadoDe = (f, h) => R.estado({ faltantes: f.faltantes, porValidar: f.por_validar, fechaLimite: f.fecha_limite, turnada: !!f.turnada_en }, h);
export const ESTADOS = ['pendiente', 'por_validar', 'completa', 'turnada', 'desechada'];

// Una persona física se captura en tres partes: nombre, apellido paterno y apellido materno.
const limpio = (v, n = 120) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, n);
const completo = (p) => [p?.nombre, p?.ap1, p?.ap2].map((x) => limpio(x)).filter(Boolean).join(' ');
const FISICA = ['propietario', 'poseedor'];
// Personas que pide el formato además de la solicitante. Se guardan como clave_nombre, clave_ap1 y clave_ap2, y completas en clave.
const PERSONAS = ['presidente', 'secretario', 'tesorero', 'segunda', 'representante', 'propuesta'];
const parteDe = (f, k) => ({ nombre: f?.[`${k}_nombre`], ap1: f?.[`${k}_ap1`], ap2: f?.[`${k}_ap2`] });
// Datos del formato oficial que no cambian ninguna regla: solo se guardan para llenarlo completo (FORM-003 a FORM-007, FORM-021).
const TEXTOS = ['telefono', 'correo', 'certificado_tipo', 'otro_programa', 'propuesta_curp', 'identificacion', 'identificacion_numero', 'nacionalidad', 'domicilio', 'vigencia', 'superficie_vigilar', 'observaciones', 'segunda_cargo'];
export function formatoDe(f = {}, programa = null) {
  const r = Object.fromEntries(TEXTOS.map((k) => [k, limpio(f[k], 300)]).filter(([, v]) => v)), origen = { ...f };
  // en un núcleo agrario la segunda persona beneficiaria es integrante del comisariado (requisitos de PSAHEM, CC y PLAN)
  if (['presidente', 'secretario', 'tesorero'].includes(r.segunda_cargo)) for (const x of ['nombre', 'ap1', 'ap2']) origen[`segunda_${x}`] = f[`${r.segunda_cargo}_${x}`];
  for (const k of PERSONAS) { const p = parteDe(origen, k), todo = completo(p); if (!todo) continue; for (const x of ['nombre', 'ap1', 'ap2']) if (limpio(p[x])) r[`${k}_${x}`] = limpio(p[x]); r[k] = todo; }
  const validos = GRUPOS[programa === 'PEG' ? 'PEG' : 'general'], grupos = (Array.isArray(f.grupos) ? f.grupos : []).filter((g) => validos.includes(g));
  return { ...r, ...(grupos.length && { grupos }), ...(f.pmf && { pmf: true }), ...(f.lee === false && { lee: false }) };
}
// Datos propios del concepto que declara la persona (los mismos de la calculadora). El dictamen técnico los confirma en campo.
const datosDe = (d) => {
  if (!d) return null;
  const n = (v) => (v === '' || v == null || isNaN(Number(v)) ? undefined : Number(v));
  const r = { zona: ['templada', 'tropical', 'semiarida'].includes(d.zona) ? d.zona : undefined, cobertura: n(d.cobertura), arboles: n(d.arboles), fsc: d.fsc ? true : undefined,
    tipo: limpio(d.tipo) || undefined, anio: n(d.anio), conafor_anio: n(d.conafor_anio), conafor_superficie: n(d.conafor_superficie) };
  return Object.values(r).some((v) => v !== undefined) ? JSON.parse(JSON.stringify(r)) : null;
};
const textoConcepto = (x) => (x.k.params?.unidad ? x.k.nombre : `${x.k.nombre}: ${x.sup} ha`);

export function montarSolicitudes(app, { db, q, uno, ruta, conSesion, exigir, hoy, anotar, avisar, convocatoriaPorId, convocatoriaDe, sello, seg, abrirSesion }) {
  const acuses = (id) => q('select codigo, tipo, fecha, emisor, datos from constancias where solicitud_id=$1 order by id', [id]).then((l) => l.map((x) => ({ ...x, texto: C.TIPOS[x.tipo] })));
  const oficina = (clave, nombre) => ({ clave, nombre, direccion: OFICINAS[clave]?.[0] ?? null, telefono: OFICINAS[clave]?.[1] ?? null });

  // Visitas en campo: cada expediente turnado se asigna a un técnico de su Delegación y se atienden en el orden en que se turnaron.
  const COLA = `x.tecnico_id=$1 and not exists (select 1 from visitas v where v.solicitud_id=x.id)`;
  async function turnoDe(s) {
    const { nombre } = await uno('select nombre from usuarios where id=$1', [s.tecnico_id]);
    const { antes } = await uno(`select count(*)::int as antes from solicitudes x where ${COLA} and (x.turnada_en, x.id) < ($2, $3)`, [s.tecnico_id, s.turnada_en, s.id]);
    return { tecnico: nombre, turno: antes + 1 };   // el turno solo importa mientras la visita está pendiente
  }
  // Le toca al técnico de la Delegación con menos visitas pendientes; en empate, al que se dio de alta primero.
  const siguienteTecnico = (delegacion) => uno(`select u.id, u.nombre from usuarios u where u.perfil='tecnico' and u.activo and u.delegacion=$1
    order by (select count(*) from solicitudes x where x.tecnico_id=u.id and not exists (select 1 from visitas v where v.solicitud_id=x.id)), u.id limit 1`, [delegacion]);
  app.get('/api/visitas', conSesion('tecnico'), ruta(async (req, res) => {
    const filas = await q(`select x.id, x.folio, x.turnada_en, p.nombre as persona, pr.nombre as predio, pr.localidad, m.nombre as municipio, e.programa, v.fecha as visitada,
        (select string_agg(k.nombre || case when k.params->>'unidad' is null then ' · ' || sc.superficie || ' ha' else '' end, '; ' order by k.id) from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=x.id) as conceptos
      from solicitudes x join personas p on p.id=x.persona_id join predios pr on pr.id=x.predio_id join municipios m on m.id=pr.municipio_id join convocatorias e on e.id=x.convocatoria_id
      left join visitas v on v.solicitud_id=x.id where x.tecnico_id=$1 order by x.turnada_en, x.id`, [req.usuario.id]);
    const pendientes = filas.filter((f) => !f.visitada).map((f, i) => ({ ...f, turno: i + 1 }));
    res.json({ pendientes, realizadas: filas.filter((f) => f.visitada).reverse() });
  }));

  async function detalle(id, usuario) {
    const s = await uno(`select s.*, p.tipo, p.nombre as persona, p.partes, p.curp, pr.nombre as predio, pr.localidad, pr.certificado, pr.municipio_id, m.nombre as municipio,
        d.nombre as delegacion_nombre, c.cierre, c.ejercicio, c.programa, c.nombre as convocatoria, g.nombre as programa_nombre
      from solicitudes s join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id
      join delegaciones d on d.clave=s.delegacion join convocatorias c on c.id=s.convocatoria_id join programas g on g.clave=c.programa where s.id=$1`, [Number(id) || 0]);
    exigir(s, 'La solicitud no existe.', 404);
    exigir(usuario.perfil !== 'ventanilla' || s.delegacion === usuario.delegacion, 'Esa solicitud es de otra Delegación.', 403);
    exigir(usuario.perfil !== 'tecnico' || s.tecnico_id === usuario.id, 'Esa visita no está asignada a ti.', 403);
    exigir(usuario.perfil !== 'solicitante' || s.persona_id === usuario.persona_id, 'Esa solicitud no es tuya.', 403);
    s.conceptos = await q('select k.id, k.clave, k.nombre, k.programa, k.params, sc.superficie, sc.datos, sc.tecnico, sc.sup_factible from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=$1 order by k.id', [s.id]);
    s.documentos = await q(`select d.id, d.entregado, d.estado, d.motivo, d.archivo_id as archivo, a.nombre as archivo_nombre, a.tipo as archivo_tipo, r.numero, r.descripcion
      from documentos d join requisitos r on r.id=d.requisito_id left join archivos a on a.id=d.archivo_id where d.solicitud_id=$1 order by r.numero`, [s.id]);
    s.avisos = await q('select a.*, u.nombre as usuario from avisos a left join usuarios u on u.id=a.usuario_id where solicitud_id=$1 order by a.id desc', [s.id]);
    s.estado = R.estado({ ...R.cuentaDocumentos(s.documentos), fechaLimite: s.fecha_limite, turnada: !!s.turnada_en }, await hoy());
    s.acuses = await acuses(s.id);
    s.apoyos = await seg.cargar('where a.solicitud_id=$1', [s.id], await hoy());
    s.visita = await uno('select fecha, tecnico, poligono, superficie_poligono, conceptos, observaciones from visitas where solicitud_id=$1', [s.id]) || null;
    if (s.tecnico_id) s.asignacion = await turnoDe(s);
    if (s.visita) s.visita.diferencia = R.diferenciaPoligono(s.visita.superficie_poligono, s.visita.conceptos.reduce((t, m) => t + m.superficie, 0));
    return s;
  }

  // Revisión que comparten el pre-registro en línea y la recepción en ventanilla. fecha: el día en que se presenta la solicitud.
  async function revisar(b, c, fecha, yaRecibida = false) {
    exigir((b.conceptos || []).length > 0, 'Elige al menos un concepto de apoyo.');
    exigir(c, 'Cada solicitud es para un solo programa.');
    if (!yaRecibida) { const r = R.recepcion(c, fecha, c.sesionada); exigir(r.abierta, r.motivo); }   // nadie aplica fuera de plazo ni después de la sesión del comité
    exigir(TIPOS_PERSONA.some(([k]) => k === b.tipo), 'Elige el tipo de persona solicitante.');
    const fisica = FISICA.includes(b.tipo), partes = fisica ? { nombre: limpio(b.partes?.nombre), ap1: limpio(b.partes?.ap1), ap2: limpio(b.partes?.ap2) } : null;
    exigir(!fisica || (partes.nombre.length > 1 && partes.ap1.length > 1), 'Captura el nombre y el apellido paterno de la persona solicitante.');
    const nombre = fisica ? completo(partes) : limpio(b.nombre, 200);
    exigir(nombre.length > 2, 'Captura la denominación de la persona solicitante.');
    const curp = limpio(b.curp).toUpperCase(), formato = formatoDe(b.formato, c.programa), peg = c.programa === 'PEG';
    exigir(!curp || CURP.test(curp), 'La CURP no tiene el formato correcto.');
    exigir(!formato.correo || CORREO.test(formato.correo), 'El correo electrónico no tiene el formato correcto.');
    exigir(limpio(b.predio).length > 1, 'Captura el nombre del predio.');
    const mun = await uno('select m.*, d.nombre as delegacion_nombre from municipios m join delegaciones d on d.clave=m.delegacion where m.id=$1', [Number(b.municipio_id) || 0]);
    exigir(mun, 'Elige el municipio del predio.');
    const pedidos = b.conceptos.map((x) => { const k = c.conceptos.find((y) => y.id === Number(x.id) && y.abierto); return { k, sup: k?.params?.unidad ? 1 : Number(x.superficie), datos: datosDe(x.datos) }; });
    exigir(pedidos.every((x) => x.k), 'Ese concepto no está abierto en la convocatoria.');
    exigir(pedidos.every((x) => x.sup > 0), 'Captura la superficie de cada concepto.');
    const persona = (k, mensaje) => exigir(formato[`${k}_nombre`] && formato[`${k}_ap1`], mensaje);
    if (b.tipo === 'nucleo_agrario') persona('presidente', 'Captura el nombre y el apellido paterno de quien preside el comisariado.');
    if (peg) {   // PEGR-006, PEGR-014: lo pide un núcleo agrario y designa a una persona
      exigir(b.tipo === 'nucleo_agrario', 'Guardabosques lo solicita un núcleo agrario.');
      persona('propuesta', 'Captura el nombre y el apellido paterno de la persona propuesta como Guardabosque.');
      formato.propuesta_curp = String(formato.propuesta_curp || '').toUpperCase();
      exigir(CURP.test(formato.propuesta_curp), 'Captura la CURP de la persona propuesta como Guardabosque.');
      exigir(R.deCurp(formato.propuesta_curp, fecha).edad >= 18, 'La persona propuesta como Guardabosque debe ser mayor de edad.');
    } else {
      persona('segunda', 'Captura a la segunda persona beneficiaria.');   // PSAH-052; CC y PLAN, requisito de designarla
      exigir(b.tipo !== 'nucleo_agrario' || formato.segunda_cargo, 'En un núcleo agrario, la segunda persona beneficiaria es integrante del comisariado.');
    }
    if (c.programa === 'PLAN') exigir(formato.correo, 'Captura el correo electrónico para recibir notificaciones.');   // PLAN, requisito I
    if (b.representante) persona('representante', 'Captura el nombre y el apellido paterno de quien representa legalmente.');
    for (const { k, sup, datos } of pedidos) {   // límites de superficie de cada concepto (CONV-033 a CONV-057)
      const tope = (datos?.fsc && k.params?.supMaxFsc) || k.sup_max;
      exigir((k.sup_min == null || sup >= k.sup_min) && (tope == null || sup <= tope), `En «${k.nombre}» la superficie va de ${k.sup_min ?? 'sin mínimo'} a ${tope ?? 'sin máximo'} hectáreas.`);
    }
    const refrendo = limpio(b.refrendo_folio).toUpperCase() || null;
    exigir(!refrendo || pedidos.every((x) => x.k.refrendo), 'Alguno de los conceptos elegidos no admite refrendo.');
    const aplican = R.requisitosAplicables(c.requisitos, { tipo: b.tipo, representante: !!b.representante, certificado: !!b.certificado,
      refrendo: !!refrendo, docLegalVigente: !!refrendo && !!b.doc_legal_vigente, conceptos: pedidos.map((x) => x.k) });
    const archivos = {};   // { número de documento: {id, nombre} }, solo de los documentos que se piden
    for (const r of aplican) { const x = b.archivos?.[r.numero], a = x && await archivoValido(uno, x.id ?? x); if (a) archivos[r.numero] = a; }
    return { nombre, partes, curp, formato, mun, pedidos, refrendo, aplican, archivos };
  }

  app.post('/api/publico/requisitos', ruta(async (req, res) => {
    const b = req.body || {}, c = await convocatoriaDe(b.conceptos); if (!c) return res.json([]);
    res.json(R.requisitosAplicables(c.requisitos, { tipo: b.tipo, representante: !!b.representante, certificado: !!b.certificado, refrendo: !!b.refrendo, docLegalVigente: !!b.docLegalVigente,
      conceptos: c.conceptos.filter((k) => b.conceptos.includes(k.id)) }).map((r) => ({ numero: r.numero, descripcion: r.descripcion })));
  }));

  // ---------- consulta por folio (HU-06). Sin nombre, CURP ni datos del predio (PSAH-055, PSAH-098)
  // Pasos del trámite con su fecha y si se aprobó o no. Es lo único del expediente que se ve desde fuera.
  async function pasosDe(s, est, h) {
    const conceptos = await q(`select sc.tecnico, sc.tecnico_en, sc.lista, k.nombre, k.programa, a.publicada, a.fecha as publicada_en, v.fecha as visita from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id
      left join asignaciones a on a.sesion_id=sc.sesion_id left join visitas v on v.solicitud_id=sc.solicitud_id where sc.solicitud_id=$1 order by k.id`, [s.id]);
    const pasos = [{ texto: 'Solicitud recibida', fecha: s.fecha_recepcion, estado: 'hecho' }], poner = (texto, fecha, estado) => pasos.push({ texto, fecha: fecha || null, estado: fecha ? estado : 'pendiente' });
    poner('Revisión de documentos', s.turnada_en || (est === 'desechada' ? s.fecha_limite : null), est === 'desechada' ? 'rechazado' : 'aprobado');
    if (est === 'desechada') return pasos;
    const tecnico = conceptos.every((x) => x.tecnico), publicado = conceptos.every((x) => x.publicada), lista = (l) => conceptos.some((x) => x.lista === l);
    if (conceptos[0]?.programa !== 'PEG') poner('Visita en campo', conceptos[0]?.visita, 'hecho');
    poner('Revisión técnica', tecnico && conceptos[0].tecnico_en, conceptos.some((x) => x.tecnico === 'factible') ? 'aprobado' : 'rechazado');
    poner('Revisión jurídica', s.juridico_en, s.juridico === 'procedente' ? 'aprobado' : 'rechazado');
    poner('Resultado', publicado && conceptos[0].publicada_en, lista('beneficiaria') ? 'aprobado' : lista('espera') ? 'espera' : 'rechazado');
    for (const a of await seg.cargar('where a.solicitud_id=$1', [s.id], h)) {
      const de = conceptos.length > 1 ? `, ${a.concepto}` : '';
      poner(`Firma del Contrato de Adhesión${de}`, a.firmada, 'hecho');
      for (const p of a.pagos.filter((x) => !x.cancelada)) poner(`Pago ${p.numero} de ${a.pagos.length}${de}`, p.recibida, 'hecho');
      if (a.baja_fecha) poner(`Baja del programa${de}`, a.baja_fecha, 'rechazado'); else poner(`Apoyo concluido${de}`, a.cerrada, 'hecho');
    }
    return pasos;
  }
  const porFolio = async (folio) => {
    const s = await uno(`select s.id, s.folio, s.fecha_recepcion, s.fecha_limite, s.turnada_en, s.juridico, s.juridico_en, c.programa, c.nombre as convocatoria, g.nombre as programa_nombre, ${CUENTA}
      from solicitudes s join convocatorias c on c.id=s.convocatoria_id join programas g on g.clave=c.programa where s.folio=$1`, [limpio(folio).toUpperCase()]);
    exigir(s, 'No encontramos una solicitud con ese folio.', 404); return s;
  };
  // Lo que se le muestra a la persona de su solicitud: pasos, lo que falta, la resolución, avisos y acuses.
  async function seguimientoDe(s, h) {
    const est = estadoDe(s, h);
    const faltantes = await q(`select r.numero, r.descripcion, d.estado, d.motivo from documentos d join requisitos r on r.id=d.requisito_id where d.solicitud_id=$1 and (not d.entregado or d.estado='invalido') order by r.numero`, [s.id]);
    const resultado = await q(`select k.nombre as concepto, sc.lista, sc.monto, case when sc.lista='no_factible' then concat_ws('. ', sc.motivo, s.motivo_juridico) end as motivo from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id
      join solicitudes s on s.id=sc.solicitud_id join asignaciones a on a.sesion_id=sc.sesion_id and a.publicada where sc.solicitud_id=$1 and sc.lista is not null`, [s.id]);
    const apoyos = (await seg.cargar('where a.solicitud_id=$1', [s.id], h)).map((a) => ({ concepto: a.concepto, etapa: a.etapa.texto, clave: a.etapa.clave, limite_firma: a.limite_firma }));
    return { folio: s.folio, programa: s.programa, programa_nombre: s.programa_nombre, convocatoria: s.convocatoria, fecha_recepcion: s.fecha_recepcion, fecha_limite: s.fecha_limite, estado: est, faltantes, resultado, apoyos, pasos: await pasosDe(s, est, h),
      avisos: await q('select fecha, texto from avisos where solicitud_id=$1 and medio=$2 order by id desc', [s.id, EN_LINEA]), acuses: (await acuses(s.id)).map(({ codigo, texto, fecha }) => ({ codigo, texto, fecha })) };
  }
  app.get('/api/publico/folio/:folio', ruta(async (req, res) => res.json(await seguimientoDe(await porFolio(req.params.folio), await hoy()))));

  // ---------- cuenta de la persona solicitante: ve sus solicitudes, su contrato y sus pagos, deja la muestra de su firma y envía su informe final
  // Se crea con un folio propio y la clave del pre-registro o la CURP, la misma comprobación que para corregir documentos en línea.
  const esSuya = (id, clave) => uno(`select s.persona_id, p.nombre from solicitudes s join personas p on p.id=s.persona_id left join preregistros r on r.solicitud_id=s.id
    where s.id=$1 and (r.clave=$2 or p.curp=$2 or s.formato->>'propuesta_curp'=$2)`, [id, clave]);
  app.post('/api/publico/cuenta', ruta(async (req, res) => {
    const b = req.body || {}, s = await porFolio(b.folio), clave = limpio(b.clave).toUpperCase(), usuario = limpio(b.usuario).toLowerCase();
    const suya = clave && await esSuya(s.id, clave); exigir(suya, 'La clave o la CURP no corresponde a este folio.', 403);
    exigir(/^[a-z0-9._-]{3,30}$/.test(usuario), 'El usuario lleva de 3 a 30 letras minúsculas, números o puntos.');
    exigir(String(b.contrasena || '').length >= 8, 'La contraseña debe tener al menos 8 caracteres.');
    exigir(!(await uno('select 1 as x from usuarios where persona_id=$1', [suya.persona_id])), 'Ya tienes una cuenta: entra con tu usuario.', 409);
    exigir(!(await uno('select 1 as x from usuarios where usuario=$1', [usuario])), 'Ese usuario ya existe.', 409);
    const { sal, hash } = hashClave(String(b.contrasena));
    const u = await uno(`insert into usuarios (usuario, nombre, perfil, sal, hash, persona_id) values ($1,$2,'solicitante',$3,$4,$5) returning *`, [usuario, suya.nombre, sal, hash, suya.persona_id]);
    await anotar(db, u, 'crear cuenta', 'usuario', usuario, 'solicitante');
    res.status(201).json(await abrirSesion(u));
  }));
  const miApoyo = async (req) => {
    const a = (await seg.cargar('where a.id=$1 and s.persona_id=$2', [Number(req.params.id) || 0, req.usuario.persona_id], await hoy()))[0];
    exigir(a, 'Ese apoyo no existe.', 404); return a;
  };
  app.get('/api/mi-cuenta', conSesion('solicitante'), ruta(async (req, res) => {
    const h = await hoy(), u = req.usuario, solicitudes = [];
    const filas = await q(`select s.id, s.folio, s.fecha_recepcion, s.fecha_limite, s.turnada_en, s.juridico, s.juridico_en, c.programa, c.nombre as convocatoria, g.nombre as programa_nombre, pr.nombre as predio, ${CUENTA}
      from solicitudes s join convocatorias c on c.id=s.convocatoria_id join programas g on g.clave=c.programa join predios pr on pr.id=s.predio_id where s.persona_id=$1 order by s.id desc`, [u.persona_id]);
    for (const s of filas) {
      const apoyos = (await seg.cargar('where a.solicitud_id=$1', [s.id], h)).map((a) => ({ id: a.id, concepto: a.concepto, programa: a.programa, contrato: a.contrato, monto: a.monto, superficie: a.sup_factible, etapa: a.etapa.texto, clave: a.etapa.clave,
        limite_firma: a.limite_firma, firmada: a.firmada, comprobada: a.comprobada, cerrada: a.cerrada, baja: a.baja_fecha, informe: a.informe_archivo && { id: a.informe_archivo, nombre: a.informe_nombre, fecha: a.informe_en },
        pagos: a.pagos.map(({ numero, monto, dispersada, medio, recibida, cancelada }) => ({ numero, monto, dispersada, medio, recibida, cancelada })) }));
      solicitudes.push({ id: s.id, predio: s.predio, ...(await seguimientoDe(s, h)), apoyos });
    }
    res.json({ nombre: u.nombre, firma: (await uno('select firma from usuarios where id=$1', [u.id])).firma, solicitudes });
  }));
  // Muestra de la firma: trazos dibujados en una caja de 300 por 100. Se dibuja en el contrato cuando ya está firmado.
  app.put('/api/mi-cuenta/firma', conSesion('solicitante'), ruta(async (req, res) => {
    const trazos = req.body?.trazos, punto = (p) => Array.isArray(p) && p.length === 2 && p[0] >= 0 && p[0] <= 300 && p[1] >= 0 && p[1] <= 100;
    exigir(Array.isArray(trazos) && trazos.length > 0 && trazos.length <= 40 && trazos.every((t) => Array.isArray(t) && t.length > 1 && t.length <= 400 && t.every(punto)), 'Dibuja tu firma en el recuadro.');
    await db.query('update usuarios set firma=$1 where id=$2', [JSON.stringify(trazos.map((t) => t.map(([x, y]) => [Math.round(x), Math.round(y)]))), req.usuario.id]);
    await anotar(db, req.usuario, 'muestra de firma', 'usuario', req.usuario.usuario);
    res.json({ ok: true });
  }));
  // Informe final de actividades: la persona lo envía en línea y la Delegación lo recibe en su paso de siempre.
  app.post('/api/mi-cuenta/apoyos/:id/informe', conSesion('solicitante'), ruta(async (req, res) => {
    const a = await miApoyo(req), h = await hoy(), archivo = await uno('select id from archivos where id=$1 and usuario_id=$2', [String(req.body?.archivo || ''), req.usuario.id]);
    exigir(a.firmada && !a.baja_fecha && !a.cerrada, 'El informe se envía con el contrato firmado y el apoyo vigente.');
    exigir(!a.comprobada, 'La Delegación ya recibió tu informe.'); exigir(archivo, 'Adjunta tu informe.');
    await db.transaction(async (tx) => {
      await tx.query('update apoyos set informe_archivo=$1, informe_en=$2 where id=$3', [archivo.id, h, a.id]);
      await anotar(tx, req.usuario, 'informe final en línea', 'apoyo', a.folio, a.concepto);
    });
    res.status(201).json({ ok: true });
  }));
  // La persona corrige en línea un documento que faltó o no fue válido. El folio es público, así que además se pide la clave del pre-registro o la CURP.
  app.post('/api/publico/folio/:folio/documentos', ruta(async (req, res) => {
    const s = await porFolio(req.params.folio), b = req.body || {}, h = await hoy(), clave = limpio(b.clave).toUpperCase();
    const suya = clave && await uno(`select 1 as x from solicitudes s join personas p on p.id=s.persona_id left join preregistros r on r.solicitud_id=s.id where s.id=$1 and (r.clave=$2 or p.curp=$2 or s.formato->>'propuesta_curp'=$2)`, [s.id, clave]);
    exigir(suya, 'La clave o la CURP no corresponde a este folio.', 403);
    exigir(estadoDe(s, h) === 'pendiente', 'La solicitud ya no admite cambios en sus documentos.');
    const a = await archivoValido(uno, b.archivo); exigir(a, 'Adjunta el documento.');
    const d = await uno(`select d.id, r.numero from documentos d join requisitos r on r.id=d.requisito_id where d.solicitud_id=$1 and r.numero=$2 and (not d.entregado or d.estado='invalido')`, [s.id, Number(b.numero) || 0]);
    exigir(d, 'Ese documento ya se recibió.');
    await db.transaction(async (tx) => {
      await tx.query('update documentos set entregado=true, archivo_id=$1, estado=null, motivo=null where id=$2', [a.id, d.id]);
      await anotar(tx, null, 'documento corregido en línea', 'solicitud', s.folio, `documento ${d.numero}`);
    });
    res.json({ ok: true });
  }));

  // ---------- refrendo: con el folio anterior se traen los datos que ya están en la base (FORM-012)
  async function solicitudAnterior(folio, convocatoria) {
    const c = await convocatoriaPorId(convocatoria), h = await hoy(); exigir(c, 'Elige la convocatoria.');
    const s = await uno(`select s.id, s.folio, s.fecha_recepcion, s.representante, s.formato, e.ejercicio, e.programa, p.tipo, p.nombre, p.partes, p.curp, pr.nombre as predio, pr.municipio_id, pr.localidad, pr.certificado
      from solicitudes s join convocatorias e on e.id=s.convocatoria_id join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id where s.folio=$1`, [limpio(folio).toUpperCase()]);
    exigir(s, 'Los datos no se encuentran en la base: llénalos en el formulario.', 404);
    exigir(s.programa === c.programa, `El folio ${s.folio} es de otro programa.`);
    exigir(s.ejercicio < c.ejercicio, `El folio ${s.folio} es de este mismo ejercicio.`);
    const previos = await q('select k.clave, sc.superficie, sc.datos from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=$1', [s.id]);
    const conceptos = previos.map((x) => ({ k: c.conceptos.find((k) => k.clave === x.clave && k.abierto && k.refrendo), ...x })).filter((x) => x.k).map((x) => ({ id: x.k.id, superficie: x.superficie, ...(x.datos && { datos: x.datos }) }));
    const limite = `${Number(h.slice(0, 4)) - 3}${h.slice(4)}`;   // la documentación legal sirve tres años
    return { folio: s.folio, ejercicio: s.ejercicio, tipo: s.tipo, nombre: s.nombre, partes: s.partes, curp: s.curp || '', representante: s.representante, predio: s.predio, municipio_id: s.municipio_id, localidad: s.localidad || '',
      certificado: s.certificado, formato: s.formato, conceptos, doc_legal_vigente: s.fecha_recepcion >= limite };
  }
  app.get('/api/refrendo/:folio', conSesion('ventanilla'), ruta(async (req, res) => res.json(await solicitudAnterior(req.params.folio, req.query.convocatoria))));
  // En línea los folios son públicos, así que además se pide la CURP registrada: sin ella no se muestra ningún dato personal.
  app.post('/api/publico/refrendo', ruta(async (req, res) => {
    const b = req.body || {}, curp = limpio(b.curp).toUpperCase(), s = await solicitudAnterior(b.folio, b.convocatoria);
    exigir(curp && s.curp === curp, 'Los datos no se encuentran en la base: llénalos en el formulario.', 404);
    res.json(s);
  }));

  // ---------- pre-registro en línea: la persona llena su solicitud y adjunta sus documentos antes de ir a la Delegación (HU-04)
  app.post('/api/publico/preregistros', ruta(async (req, res) => {
    const b = req.body || {}, h = await hoy(), c = await convocatoriaDe(b.conceptos), r = await revisar(b, c, h);
    const listos = r.aplican.map((x) => x.numero).filter((n) => r.archivos[n] || (b.listos || []).map(Number).includes(n));
    const datos = { tipo: b.tipo, nombre: r.nombre, partes: r.partes, curp: r.curp, representante: !!b.representante, predio: limpio(b.predio), municipio_id: r.mun.id, localidad: limpio(b.localidad), certificado: !!b.certificado,
      conceptos: r.pedidos.map((x) => ({ id: x.k.id, superficie: x.sup, ...(x.datos && { datos: x.datos }) })), refrendo_folio: r.refrendo || '', doc_legal_vigente: !!r.refrendo && !!b.doc_legal_vigente, listos, archivos: r.archivos, formato: r.formato };
    const LETRAS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // sin 0, 1, I ni O, que se confunden al dictarlas
    const clave = 'PRE-' + [...randomBytes(6)].map((x) => LETRAS[x % LETRAS.length]).join('');
    await db.query('insert into preregistros (clave, convocatoria_id, delegacion, creado, datos) values ($1,$2,$3,$4,$5)', [clave, c.id, r.mun.delegacion, h, JSON.stringify(datos)]);
    res.status(201).json(await preregistroPublico(clave));
  }));
  const buscarPreregistro = async (clave) => {
    const p = await uno(`select p.*, d.nombre as delegacion_nombre, s.folio from preregistros p join delegaciones d on d.clave=p.delegacion left join solicitudes s on s.id=p.solicitud_id where p.clave=$1`, [limpio(clave).toUpperCase()]);
    exigir(p, 'No encontramos un pre-registro con esa clave.', 404); return p;
  };
  // Lo que ve quien tiene la clave: sin nombre, CURP ni datos del predio (PSAH-055, PSAH-098).
  async function preregistroPublico(clave) {
    const p = await buscarPreregistro(clave), c = await convocatoriaPorId(p.convocatoria_id), d = p.datos;
    const aplican = R.requisitosAplicables(c.requisitos, { tipo: d.tipo, representante: d.representante, certificado: d.certificado, refrendo: !!d.refrendo_folio, docLegalVigente: d.doc_legal_vigente, conceptos: c.conceptos.filter((k) => d.conceptos.some((x) => x.id === k.id)) });
    return { clave: p.clave, creado: p.creado, cierre: c.cierre, programa: c.programa, programa_nombre: c.programa_nombre, convocatoria: c.nombre, folio: p.folio || null, delegacion: oficina(p.delegacion, p.delegacion_nombre),
      documentos: aplican.map((r) => ({ numero: r.numero, descripcion: r.descripcion, listo: d.listos.includes(r.numero), adjunto: !!d.archivos?.[r.numero] })) };
  }
  app.get('/api/publico/preregistros/:clave', ruta(async (req, res) => res.json(await preregistroPublico(req.params.clave))));
  // Lo que ve la ventanilla: los datos completos, solo si el predio es de su Delegación y el pre-registro no se ha recibido.
  async function preregistroPara(clave, u) {
    const p = await buscarPreregistro(clave);
    exigir(p.delegacion === u.delegacion, `Ese pre-registro corresponde a la Delegación ${p.delegacion_nombre}.`, 403);
    exigir(!p.folio, `Ese pre-registro ya se recibió con el folio ${p.folio}.`, 409);
    return p;
  }
  app.get('/api/preregistros', conSesion('ventanilla'), ruta(async (req, res) => res.json(await q(`select p.clave, p.creado, p.datos->>'nombre' as persona, c.programa, c.nombre as convocatoria from preregistros p
    join convocatorias c on c.id=p.convocatoria_id where p.delegacion=$1 and p.solicitud_id is null order by p.id desc`, [req.usuario.delegacion]))));
  app.get('/api/preregistros/:clave', conSesion('ventanilla'), ruta(async (req, res) => {
    const p = await preregistroPara(req.params.clave, req.usuario); res.json({ clave: p.clave, creado: p.creado, convocatoria: p.convocatoria_id, ...p.datos });
  }));

  // ---------- ventanilla
  app.get('/api/solicitudes', conSesion(), ruta(async (req, res) => {   // HU-05 bandeja
    const u = req.usuario, h = await hoy();
    const filas = await q(`select s.id, s.folio, s.delegacion, s.fecha_recepcion, s.fecha_limite, s.turnada_en, p.nombre as persona, pr.nombre as predio, e.ejercicio, e.programa, e.nombre as convocatoria, ${CUENTA},
        (s.turnada_en is not null and e.programa<>'PEG' and not exists (select 1 from visitas v where v.solicitud_id=s.id)) as por_visitar
      from solicitudes s join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id join convocatorias e on e.id=s.convocatoria_id
      where ($1::text is null or s.delegacion=$1) and ($2::int is null or s.tecnico_id=$2) and ($3::int is null or s.persona_id=$3) order by s.fecha_limite, s.id`,
      [u.perfil === 'ventanilla' ? u.delegacion : null, u.perfil === 'tecnico' ? u.id : null, u.perfil === 'solicitante' ? u.persona_id : null]);
    res.json(filas.map((f) => ({ ...f, estado: estadoDe(f, h) }))
      .sort((a, b) => b.ejercicio - a.ejercicio || ESTADOS.indexOf(a.estado) - ESTADOS.indexOf(b.estado) || a.fecha_limite.localeCompare(b.fecha_limite)));
  }));

  app.post('/api/solicitudes', conSesion('ventanilla'), ruta(async (req, res) => {   // HU-05
    const b = req.body || {}, u = req.usuario, h = await hoy(), c = await convocatoriaDe(b.conceptos), recepcion = b.fecha_recepcion || h;
    exigir(FECHA.test(recepcion) && recepcion <= h, 'La fecha de recepción no es válida.');
    const pre = b.preregistro ? await preregistroPara(b.preregistro, u) : null;
    const r = await revisar({ ...b, archivos: { ...pre?.datos.archivos, ...b.archivos } }, c, recepcion), { mun, pedidos, aplican, archivos } = r;
    // RN-4: solo recibe la Delegación del municipio del predio (CONV-076, CONV-078).
    exigir(mun.delegacion === u.delegacion, `El predio está en ${mun.nombre}, que corresponde a la Delegación ${mun.delegacion_nombre}. No se puede recibir aquí.`);
    const entregados = new Set((b.entregados || []).map(Number)), limite = R.fechaLimite(recepcion, DIAS_COMPLETAR, c.cierre), sellado = await sello();

    const id = await db.transaction(async (tx) => {
      const one = async (sql, p) => (await tx.query(sql, p)).rows[0];
      let persona = b.persona_id && await one('select id from personas where id=$1', [b.persona_id]);
      if (!persona && r.curp) persona = await one('select id from personas where curp=$1', [r.curp]);
      if (!persona) persona = await one('insert into personas (tipo, nombre, partes, curp, creada) values ($1,$2,$3,$4,$5) returning id', [b.tipo, r.nombre, r.partes && JSON.stringify(r.partes), r.curp || null, h]);
      // si la persona ya tiene ese predio registrado, se usa el mismo (HU-04)
      const predio = await one(`select pr.id from predios pr join solicitudes s on s.predio_id=pr.id where s.persona_id=$1 and lower(pr.nombre)=lower($2) and pr.municipio_id=$3 limit 1`, [persona.id, limpio(b.predio), mun.id])
        || await one('insert into predios (nombre, municipio_id, localidad, certificado) values ($1,$2,$3,$4) returning id', [limpio(b.predio), mun.id, limpio(b.localidad) || null, !!b.certificado]);
      // el consecutivo es por Delegación y ejercicio, sin importar el programa
      const { n } = await one('select count(*)::int as n from solicitudes s join convocatorias e on e.id=s.convocatoria_id where s.delegacion=$1 and e.ejercicio=$2', [u.delegacion, c.ejercicio]);
      const s = await one(`insert into solicitudes (folio, convocatoria_id, delegacion, persona_id, predio_id, representante, fecha_recepcion, fecha_limite, refrendo_folio, doc_legal_vigente, creada_por, formato)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id, folio`,
        [R.folio(c.ejercicio, u.delegacion, n + 1), c.id, u.delegacion, persona.id, predio.id, !!b.representante, recepcion, limite, r.refrendo, !!r.refrendo && !!b.doc_legal_vigente, u.id, JSON.stringify(r.formato)]);
      for (const x of pedidos) await tx.query('insert into solicitud_conceptos (solicitud_id, concepto_id, superficie, datos) values ($1,$2,$3,$4)', [s.id, x.k.id, x.sup, x.datos && JSON.stringify(x.datos)]);
      for (const x of aplican) await tx.query('insert into documentos (solicitud_id, requisito_id, entregado, archivo_id) values ($1,$2,$3,$4)', [s.id, x.id, entregados.has(x.numero), archivos[x.numero]?.id || null]);
      if (pre) await tx.query('update preregistros set solicitud_id=$1 where id=$2', [s.id, pre.id]);
      const faltan = aplican.filter((x) => !entregados.has(x.numero)).map((x) => x.numero);
      await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'recepcion', fecha: h, usuario: u, datos: { recibida: recepcion, conceptos: pedidos.map(textoConcepto),
        documentos_faltantes: faltan, ...(faltan.length && { fecha_limite: limite }), ...(pre && { preregistro: pre.clave }) } });
      await anotar(tx, u, 'recibir', 'solicitud', s.folio, `${faltan.length} documentos faltantes${pre ? `, pre-registro ${pre.clave}` : ''}`);
      return s.id;
    });
    res.status(201).json(await detalle(id, u));
  }));

  app.get('/api/solicitudes/:id', conSesion(), ruta(async (req, res) => res.json(await detalle(req.params.id, req.usuario))));

  const EDITABLE = ['pendiente', 'por_validar', 'completa'];
  // Modificar una solicitud antes de turnarla: corrige sus datos o sus conceptos y vuelve a revisar límites y documentos. El folio, la fecha límite y lo ya entregado no cambian.
  app.put('/api/solicitudes/:id', conSesion('ventanilla'), ruta(async (req, res) => {
    const s = await detalle(req.params.id, req.usuario), b = req.body || {}, u = req.usuario, h = await hoy(), c = await convocatoriaDe(b.conceptos), sellado = await sello();
    exigir(EDITABLE.includes(s.estado), 'La solicitud ya se turnó o se desechó; sus datos no se pueden cambiar.');
    exigir(!c || c.id === s.convocatoria_id, 'La solicitud no se puede cambiar de programa: recibe una nueva.');
    const r = await revisar(b, c, h, true), { mun, pedidos, aplican } = r;
    exigir(mun.delegacion === u.delegacion, `El predio está en ${mun.nombre}, que corresponde a la Delegación ${mun.delegacion_nombre}. No se puede recibir aquí.`);
    const otra = r.curp && await uno('select id from personas where curp=$1 and id<>$2', [r.curp, s.persona_id]);
    exigir(!otra, 'Esa CURP ya está registrada con otra persona.', 409);
    const previos = new Map(s.documentos.map((d) => [d.numero, d]));
    await db.transaction(async (tx) => {
      await tx.query('update personas set tipo=$1, nombre=$2, partes=$3, curp=$4 where id=$5', [b.tipo, r.nombre, r.partes && JSON.stringify(r.partes), r.curp || null, s.persona_id]);
      await tx.query('update predios set nombre=$1, municipio_id=$2, localidad=$3, certificado=$4 where id=$5', [limpio(b.predio), mun.id, limpio(b.localidad) || null, !!b.certificado, s.predio_id]);
      await tx.query('update solicitudes set representante=$1, refrendo_folio=$2, doc_legal_vigente=$3, formato=$4 where id=$5', [!!b.representante, r.refrendo, !!r.refrendo && !!b.doc_legal_vigente, JSON.stringify(r.formato), s.id]);
      await tx.query('delete from solicitud_conceptos where solicitud_id=$1', [s.id]); await tx.query('delete from documentos where solicitud_id=$1', [s.id]);
      for (const x of pedidos) await tx.query('insert into solicitud_conceptos (solicitud_id, concepto_id, superficie, datos) values ($1,$2,$3,$4)', [s.id, x.k.id, x.sup, x.datos && JSON.stringify(x.datos)]);
      for (const x of aplican) { const d = previos.get(x.numero); await tx.query('insert into documentos (solicitud_id, requisito_id, entregado, archivo_id, estado, motivo) values ($1,$2,$3,$4,$5,$6)', [s.id, x.id, !!d?.entregado, d?.archivo || null, d?.estado || null, d?.motivo || null]); }
      const conceptos = pedidos.map(textoConcepto);
      await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'modificacion', fecha: h, usuario: u, datos: { conceptos, documentos_faltantes: aplican.filter((x) => { const d = previos.get(x.numero); return !d || R.documentoFalta(d); }).map((x) => x.numero) } });
      await anotar(tx, u, 'modificar', 'solicitud', s.folio, conceptos.join('; '));
    });
    res.json(await detalle(s.id, u));
  }));

  // Validación de documentos: de cada uno se registra si se recibió, si es válido y por qué. Si alguno falta o no es válido, se avisa a la persona en ese momento.
  app.put('/api/solicitudes/:id/documentos', conSesion('ventanilla'), ruta(async (req, res) => {
    const s = await detalle(req.params.id, req.usuario), h = await hoy(), sellado = await sello(), cambios = new Map();
    exigir(EDITABLE.includes(s.estado), s.estado === 'desechada' ? 'El plazo venció y la solicitud quedó desechada.' : 'La solicitud ya no admite cambios en sus documentos.');
    for (const d of req.body?.documentos || []) {
      const doc = s.documentos.find((x) => x.id === d.id); if (!doc) continue;
      const estado = ['valido', 'invalido'].includes(d.estado) ? d.estado : null, motivo = limpio(d.motivo, 300), archivo = d.archivo && d.archivo !== doc.archivo ? (await archivoValido(uno, d.archivo))?.id : doc.archivo;
      exigir(!estado || d.entregado, `Marca como recibido el documento ${doc.numero} antes de validarlo.`);
      exigir(estado !== 'invalido' || motivo.length > 3, `Escribe por qué no es válido el documento ${doc.numero}.`);
      cambios.set(doc.id, { ...doc, entregado: !!d.entregado, estado, motivo: estado === 'valido' ? 'Cumple' : estado === 'invalido' ? motivo : null, archivo: archivo || null });
    }
    const despues = s.documentos.map((d) => cambios.get(d.id) || d), faltan = despues.filter(R.documentoFalta), cuenta = R.cuentaDocumentos(despues);
    // si la revisión se hizo después del plazo y aparece algo inválido, los cinco días corren desde este aviso
    const limite = faltan.length && h > s.fecha_limite ? R.fechaLimite(h, DIAS_COMPLETAR, null) : s.fecha_limite;
    const texto = `Tu solicitud ${s.folio} tiene documentos por corregir a más tardar el ${R.enPalabras(limite)}: ${faltan.map((d) => `${d.descripcion} (${d.estado === 'invalido' ? `no válido: ${d.motivo}` : 'falta'})`).join('; ')}.`;
    await db.transaction(async (tx) => {
      for (const d of cambios.values()) {
        const antes = s.documentos.find((x) => x.id === d.id); if (['entregado', 'estado', 'motivo', 'archivo'].every((k) => antes[k] === d[k])) continue;
        await tx.query('update documentos set entregado=$1, estado=$2, motivo=$3, archivo_id=$4 where id=$5', [d.entregado, d.estado, d.motivo, d.archivo, d.id]);
        await anotar(tx, req.usuario, d.estado === 'valido' ? 'documento válido' : d.estado === 'invalido' ? 'documento no válido' : d.entregado ? 'documento recibido' : 'documento sin recibir', 'solicitud', s.folio, `documento ${d.numero}${d.estado === 'invalido' ? `: ${d.motivo}` : ''}`);
      }
      if (limite !== s.fecha_limite) await tx.query('update solicitudes set fecha_limite=$1 where id=$2', [limite, s.id]);
      if (faltan.length && cambios.size && !s.avisos.some((a) => a.texto === texto)) {
        await avisar(tx, s.id, h, texto, req.usuario);
        await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'observaciones', fecha: h, usuario: req.usuario, datos: { documentos_faltantes: faltan.map((d) => d.numero), fecha_limite: limite } });
      }
      if (cambios.size && s.estado !== 'completa' && !cuenta.faltantes && !cuenta.porValidar) await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'validacion', fecha: h, usuario: req.usuario, datos: { documentos: despues.length } });
    });
    res.json(await detalle(s.id, req.usuario));
  }));

  app.post('/api/solicitudes/:id/avisos', conSesion('ventanilla', 'ejecutora'), ruta(async (req, res) => {   // HU-05
    const s = await detalle(req.params.id, req.usuario), { medio, texto } = req.body || {}, h = await hoy();   // hoy() fuera de la transacción: PGlite usa una sola conexión
    exigir(medio && limpio(texto), 'Captura el medio y el texto del aviso.');
    await db.transaction(async (tx) => {
      await tx.query('insert into avisos (solicitud_id, fecha, medio, texto, usuario_id) values ($1,$2,$3,$4,$5)', [s.id, h, limpio(medio), limpio(texto, 600), req.usuario.id]);
      await anotar(tx, req.usuario, 'aviso', 'solicitud', s.folio, limpio(medio));
    });
    res.json(await detalle(s.id, req.usuario));
  }));

  app.post('/api/solicitudes/:id/turnar', conSesion('ventanilla'), ruta(async (req, res) => {   // HU-05
    const s = await detalle(req.params.id, req.usuario), h = await hoy(), sellado = await sello();
    exigir(s.estado === 'completa', 'Solo se turnan expedientes completos, con todos sus documentos válidos.');
    const tecnico = s.programa !== 'PEG' ? await siguienteTecnico(s.delegacion) : null;   // Guardabosques no lleva visita
    await db.transaction(async (tx) => {
      await tx.query('update solicitudes set turnada_en=$1, tecnico_id=$2 where id=$3', [h, tecnico?.id ?? null, s.id]);
      if (tecnico) await anotar(tx, req.usuario, 'asignar visita', 'solicitud', s.folio, tecnico.nombre);
      await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'turno', fecha: h, usuario: req.usuario, datos: { documentos: s.documentos.length } });
      await avisar(tx, s.id, h, `Los documentos de tu solicitud ${s.folio} están completos y pasó a revisión.`, req.usuario);
      await anotar(tx, req.usuario, 'turnar', 'solicitud', s.folio, 'al área responsable');
    });
    res.json(await detalle(s.id, req.usuario));
  }));
  return { detalle };
}
