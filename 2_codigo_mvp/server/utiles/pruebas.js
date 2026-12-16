// Ayuda para las pruebas: una base en memoria con su API, las sesiones de cada perfil y los pasos largos del trámite.
import { abrir } from '../src/db.js';
import { crearApp } from '../src/app.js';
import { CLAVE_DEMO } from '../src/semilla.js';
import { quorum as contar } from '../src/reglas.js';

const quorum = (comite, asistentes, vocales) => contar({ ...comite, requeridos: [] }, asistentes, vocales);

export async function levantar(test) {
  const db = await abrir(null), app = crearApp(db), srv = app.listen(0), base = `http://localhost:${srv.address().port}/api`;
  test.after(() => { srv.close(); return db.close(); });
  async function api(ruta, { token, ...o } = {}) {
    const r = await fetch(base + ruta, { ...o, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: o.body && JSON.stringify(o.body) });
    return { estado: r.status, datos: await r.json() };
  }
  api.base = base;
  const T = {};
  for (const [k, usuario] of Object.entries({ toluca: 'ventanilla.toluca', valle: 'ventanilla.valle', area: 'area.tecnica', juridica: 'juridica', ejecutora: 'ejecutora', finanzas: 'finanzas', admin: 'admin' }))
    T[k] = (await api('/login', { method: 'POST', body: { usuario, clave: CLAVE_DEMO } })).datos.token;
  const post = (ruta, quien, body) => api(ruta, { method: 'POST', token: T[quien], body }), put = (ruta, quien, body) => api(ruta, { method: 'PUT', token: T[quien], body }), get = (ruta, quien) => api(ruta, { token: T[quien] });
  const hoy = (f) => db.query(`insert into ajustes values ('fecha_simulada', $1) on conflict (clave) do update set valor=excluded.valor`, [f]);
  await hoy('2026-03-10');
  const fechaActual = async () => (await db.query(`select valor from ajustes where clave='fecha_simulada'`)).rows[0].valor;
  const cat = (await get('/catalogos', 'ejecutora')).datos, conv = Object.fromEntries(cat.convocatorias.map((c) => [c.programa, c.id]));   // la convocatoria 2026 de cada programa
  const estado = (programa, valor) => db.query('update convocatorias set estado=$1 where id=$2', [valor, conv[programa]]);
  const subir = async (quien, nombre = 'prueba.pdf', cuerpo = '%PDF-1.4 prueba', ruta = quien ? '/archivos' : '/publico/archivos') => {
    const r = await fetch(`${base}${ruta}?nombre=${encodeURIComponent(nombre)}`, { method: 'POST', headers: { 'content-type': 'application/pdf', ...(quien && { authorization: `Bearer ${T[quien]}` }) }, body: cuerpo });
    return { estado: r.status, datos: await r.json() };
  };
  // Una solicitud con los datos mínimos que pide cada programa. El nombre completo se parte en nombre y apellido; un núcleo agrario lleva su comisariado.
  const con = (clave) => cat.conceptos.find((k) => k.clave === clave).id, mun = (n) => cat.municipios.find((m) => m.nombre === n).id;
  const persona = (clave, nombre, ap1) => ({ [`${clave}_nombre`]: nombre, [`${clave}_ap1`]: ap1 });
  function pedir(nombre, clave, superficie, extra = {}) {
    const nucleo = (extra.tipo || (clave === 'PEG' ? 'nucleo_agrario' : 'propietario')) === 'nucleo_agrario', [n, ...ap] = nombre.split(' ');
    return { tipo: nucleo ? 'nucleo_agrario' : 'propietario', ...(nucleo ? { nombre } : { partes: { nombre: n, ap1: ap.join(' ') } }), predio: `Predio de ${nombre}`, municipio_id: mun('Toluca'), conceptos: [{ id: con(clave), superficie }],
      entregados: clave === 'PEG' ? [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].map((x) => 100 + x) : [1, 2, 3, 4, 5, 6, 10], ...extra,
      formato: { correo: 'prueba@example.com', ...(nucleo && { ...persona('presidente', 'Presidencia', 'Prueba'), ...persona('secretario', 'Secretaría', 'Prueba'), segunda_cargo: 'secretario' }),
        ...(clave === 'PEG' ? { ...persona('propuesta', 'Guardabosque', 'Prueba'), propuesta_curp: 'GUEE920115MMCJMX09' } : !nucleo && persona('segunda', 'Segunda', 'Persona')), ...extra.formato } };
  }
  const recibir = (b, quien = 'toluca') => post('/solicitudes', quien, b);
  async function turnar(b, quien = 'toluca') {
    const r = await recibir(b, quien); if (r.estado >= 400) throw new Error(r.datos.error);
    await validar(r.datos, quien); const t = await post(`/solicitudes/${r.datos.id}/turnar`, quien); if (t.estado >= 400) throw new Error(t.datos.error);
    return t.datos;
  }
  // la ventanilla recibe todos los documentos que faltan y los marca válidos
  const validar = async (s, quien = 'toluca') => put(`/solicitudes/${s.id}/documentos`, quien, { documentos: s.documentos.map((d) => ({ id: d.id, entregado: true, estado: 'valido' })) });
  // dictamen técnico: todos los puntos se cumplen, salvo los que se indiquen
  const tecnico = async (s, clave, { fallan = [], si = 99, ...b } = {}) => {
    const f = (await get('/dictamen', 'area')).datos, x = f.filas.find((y) => y.id === s.id && (!clave || y.concepto_id === clave));
    return put(`/dictamen/${s.id}/tecnico/${x.concepto_id}`, 'area', { puntos: Object.fromEntries(x.revision_tecnica.map((p) => [p.clave, !fallan.includes(p.clave)])), notas: Object.fromEntries(fallan.map((p) => [p, 'No cumple en la revisión'])),
      sup_factible: Math.min(x.superficie, x.visita_conceptos?.[0]?.superficie ?? x.superficie), respuestas: Object.fromEntries((f.criterios[x.programa] || []).map((c, i) => [c.numero, i < si ? 0 : 1])), ...b });
  };

  // visita en campo con las mismas medidas para todos los conceptos de la solicitud
  const visitar = async (s, medidas, quien = 'toluca') => post(`/solicitudes/${s.id}/visita`, quien, { fecha: await fechaActual(), tecnico: 'Personal técnico de prueba', conceptos: s.conceptos.map((k) => ({ id: k.id, superficie: k.superficie, ...medidas })) });
  // dictamen jurídico: todos los puntos se cumplen, salvo los que se indiquen
  const juridico = async (s, fallan = []) => {
    const f = (await get('/dictamen', 'juridica')).datos.filas.find((x) => x.id === s.id);
    return put(`/dictamen/${s.id}/juridico`, 'juridica', { puntos: Object.fromEntries(f.revision.map((p) => [p.clave, !fallan.includes(p.clave)])), notas: Object.fromEntries(fallan.map((p) => [p, 'No cumple en la revisión'])) });
  };
  const ASISTEN = ['presidencia', 'secretaria', 'contraloria', 'conafor', 'semarnat', 'uach', 'uaemex', 'ejidos', 'colegio', 'dpf', 'daf', 'uippe', 'uj'];
  // listado preliminar, sesión del comité y publicación de resultados; deja la fecha de trabajo como estaba
  async function aprobar(programa, presupuesto, acuerdo) {
    const h = await fechaActual(), manana = new Date(Date.parse(h + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
    const bien = (r) => { if (r.estado >= 400) throw new Error(r.datos.error); return r.datos; };
    try {
      bien(await post(`/comite/${conv[programa]}/listado`, 'ejecutora', {}));
      const { id, comite } = bien(await post(`/comite/${conv[programa]}/sesiones`, 'ejecutora', { tipo: 'extraordinaria', fecha: manana, hora: '11:00', lugar: 'Metepec' }));
      await hoy(manana);
      bien(await post(`/comite/sesiones/${id}/celebrar`, 'ejecutora', { asistentes: ASISTEN, vocales: { total: 5, presentes: 4 }, votos: { favor: quorum(comite, ASISTEN, { total: 5, presentes: 4 }).presentes }, presupuesto, acuerdo }));
      return bien(await post(`/comite/sesiones/${id}/publicar`, 'ejecutora', {}));
    } finally { await hoy(h); }
  }
  return { db, app, api, T, cat, conv, con, mun, pedir, recibir, turnar, get, post, put, hoy, estado, subir, validar, visitar, tecnico, juridico, aprobar, ASISTEN };
}
