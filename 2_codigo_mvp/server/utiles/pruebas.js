// Ayuda para las pruebas: una base en memoria con su API, las sesiones de cada perfil y los pasos largos del trámite.
import { abrir } from '../src/db.js';
import { crearApp } from '../src/app.js';
import { CLAVE_DEMO } from '../src/semilla.js';

export async function levantar(test) {
  const db = await abrir(null), app = crearApp(db), srv = app.listen(0), base = `http://localhost:${srv.address().port}/api`;
  test.after(() => { srv.close(); return db.close(); });
  async function api(ruta, { token, ...o } = {}) {
    const r = await fetch(base + ruta, { ...o, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: o.body && JSON.stringify(o.body) });
    return { estado: r.status, datos: await r.json() };
  }
  const T = {};
  for (const [k, usuario] of Object.entries({ toluca: 'ventanilla.toluca', valle: 'ventanilla.valle', area: 'area.tecnica', juridica: 'juridica', ejecutora: 'ejecutora', finanzas: 'finanzas', admin: 'admin' }))
    T[k] = (await api('/login', { method: 'POST', body: { usuario, clave: CLAVE_DEMO } })).datos.token;
  const post = (ruta, quien, body) => api(ruta, { method: 'POST', token: T[quien], body }), put = (ruta, quien, body) => api(ruta, { method: 'PUT', token: T[quien], body }), get = (ruta, quien) => api(ruta, { token: T[quien] });
  const hoy = (f) => db.query(`update ajustes set valor=$1 where clave='fecha_simulada'`, [f]);
  const fechaActual = async () => (await db.query(`select valor from ajustes where clave='fecha_simulada'`)).rows[0].valor;
  const estado = async (valor) => put('/convocatoria', 'ejecutora', { ...(await get('/convocatoria', 'ejecutora')).datos, estado: valor });

  // visita en campo con las mismas medidas para todos los conceptos de la solicitud
  const visitar = async (s, medidas, quien = 'toluca') => post(`/solicitudes/${s.id}/visita`, quien, { fecha: await fechaActual(), tecnico: 'Personal técnico de prueba', conceptos: s.conceptos.map((k) => ({ id: k.id, superficie: k.superficie, ...medidas })) });
  // dictamen jurídico: todos los puntos se cumplen, salvo los que se indiquen
  const juridico = async (s, fallan = []) => {
    const f = (await get('/dictamen', 'juridica')).datos.filas.find((x) => x.id === s.id);
    return put(`/dictamen/${s.id}/juridico`, 'juridica', { puntos: Object.fromEntries(f.revision.map((p) => [p.clave, !fallan.includes(p.clave)])) });
  };
  const ASISTEN = ['presidencia', 'secretaria', 'contraloria', 'conafor', 'semarnat', 'uach', 'uaemex', 'ejidos', 'colegio', 'dpf', 'daf', 'uippe', 'uj'];
  // listado preliminar, sesión del comité y publicación de resultados; deja la fecha de trabajo como estaba
  async function aprobar(programa, presupuesto, acuerdo) {
    const h = await fechaActual(), manana = new Date(Date.parse(h + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
    const bien = (r) => { if (r.estado >= 400) throw new Error(r.datos.error); return r.datos; };
    try {
      bien(await post(`/comite/${programa}/listado`, 'ejecutora', {}));
      const { id } = bien(await post(`/comite/${programa}/sesiones`, 'ejecutora', { tipo: 'extraordinaria', fecha: manana, hora: '11:00', lugar: 'Metepec' }));
      await hoy(manana);
      bien(await post(`/comite/sesiones/${id}/celebrar`, 'ejecutora', { asistentes: ASISTEN, vocales: { total: 5, presentes: 4 }, votos: { favor: 5, contra: 0 }, presupuesto, acuerdo }));
      return bien(await post(`/comite/sesiones/${id}/publicar`, 'ejecutora', {}));
    } finally { await hoy(h); }
  }
  return { db, app, api, T, get, post, put, hoy, estado, visitar, juridico, aprobar, ASISTEN };
}
