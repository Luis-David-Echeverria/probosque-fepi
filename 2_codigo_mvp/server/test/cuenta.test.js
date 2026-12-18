// Cuenta de la persona solicitante: se crea con un folio propio, ve solo lo suyo, deja su firma de muestra y envía su informe final.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { levantar } from '../utiles/pruebas.js';

const { api, T, pedir, turnar, recibir, get, post, put, visitar, tecnico, juridico, aprobar, estado, subir } = await levantar(test);
const CURP = 'CUSO800101HMCNLL09', secreta = randomBytes(9).toString('hex');   // la contraseña de prueba se genera en cada corrida
const mia = await turnar(pedir('Sol Cuenta', 'CC', 4, { fecha_recepcion: '2026-03-10', curp: CURP }));
const ajena = (await recibir(pedir('Otra Persona', 'CC', 4, { fecha_recepcion: '2026-03-10', curp: 'OAPE800101MMCTRR05' }))).datos;
const crear = (b) => api('/publico/cuenta', { method: 'POST', body: { folio: mia.folio, clave: CURP, usuario: 'sol.cuenta', contrasena: secreta, ...b } });
const abrir = async (ruta, quien) => { const r = await fetch(`${api.base}${ruta}`, { headers: { authorization: `Bearer ${T[quien]}` } }); return { estado: r.status, texto: Buffer.from(await r.arrayBuffer()).toString('latin1') }; };

test('La cuenta se crea con un folio propio y su CURP, una por persona', async () => {
  assert.equal((await crear({ clave: 'OAPE800101MMCTRR05' })).estado, 403);
  assert.match((await crear({ contrasena: 'corta' })).datos.error, /al menos 8 caracteres/);
  assert.match((await crear({ usuario: 'admin' })).datos.error, /ya existe/);
  const r = await crear({}); assert.equal(r.estado, 201); assert.deepEqual([r.datos.usuario.perfil, r.datos.usuario.nombre], ['solicitante', 'Sol Cuenta']); T.sol = r.datos.token;
  assert.match((await crear({ usuario: 'sol.dos' })).datos.error, /Ya tienes una cuenta/);
  assert.equal((await api('/login', { method: 'POST', body: { usuario: 'sol.cuenta', clave: secreta } })).estado, 200);
});

test('La persona ve sus solicitudes y nada del personal ni de otras personas', async () => {
  const c = (await get('/mi-cuenta', 'sol')).datos;
  assert.deepEqual(c.solicitudes.map((s) => s.folio), [mia.folio]); assert.equal(c.solicitudes[0].pasos[0].texto, 'Solicitud recibida'); assert.equal(c.firma, null);
  assert.equal((await get(`/solicitudes/${ajena.id}`, 'sol')).estado, 403); assert.equal((await get(`/solicitudes/${mia.id}`, 'sol')).estado, 200);
  assert.deepEqual((await get('/solicitudes', 'sol')).datos.map((s) => s.folio), [mia.folio]);
  for (const ruta of ['/apoyos', '/dictamen', '/tablero', '/usuarios', '/visitas', '/personas?q=Otra Persona']) assert.equal((await get(ruta, 'sol')).estado, 403, ruta);
  assert.equal((await get('/mi-cuenta', 'toluca')).estado, 403);
});

test('Deja la muestra de su firma, abre su contrato y envía su informe final', async () => {
  assert.match((await put('/mi-cuenta/firma', 'sol', { trazos: [[[0, 0], [500, 10]]] })).datos.error, /Dibuja tu firma/);
  assert.equal((await put('/mi-cuenta/firma', 'sol', { trazos: [[[10, 50], [120, 20], [290, 80]]] })).estado, 200);
  await visitar(mia, { arboles: 4000 }); await tecnico(mia); await juridico(mia); await estado('CC', 'cerrada'); await aprobar('CC', 500000, 'CT-CTA/2026');
  const a = (await get('/apoyos', 'ejecutora')).datos.find((x) => x.folio === mia.folio), paso = (quien, b = {}) => post(`/apoyos/${a.id}/avanzar`, quien, b);
  assert.equal((await paso('area')).estado, 200); assert.equal((await paso('toluca', { medio: 'Teléfono' })).estado, 200);
  const informe = (await subir('sol', 'informe.pdf', '%PDF-1.4 informe', '/archivos/privado')).datos.id;
  assert.match((await post(`/mi-cuenta/apoyos/${a.id}/informe`, 'sol', { archivo: informe })).datos.error, /contrato firmado/);
  const sinFirma = await abrir(`/documentos/contrato/${a.id}`, 'sol'); assert.equal(sinFirma.estado, 200); assert.ok(!sinFirma.texto.includes('0.9 w'));   // la firma no se dibuja antes de firmar
  assert.equal((await paso('toluca', { documento_bancario: true })).estado, 200);
  assert.ok((await abrir(`/documentos/contrato/${a.id}`, 'sol')).texto.includes('0.9 w'));
  assert.equal((await abrir(`/documentos/dictamen-juridico/${mia.id}`, 'sol')).estado, 403);
  const ajeno = (await subir('toluca', 'otro.pdf', '%PDF-1.4 otro', '/archivos/privado')).datos.id;
  assert.equal((await post(`/mi-cuenta/apoyos/${a.id}/informe`, 'sol', { archivo: ajeno })).estado, 400); assert.equal((await abrir(`/archivos/${ajeno}`, 'sol')).estado, 403);
  assert.equal((await post(`/mi-cuenta/apoyos/${a.id}/informe`, 'sol', { archivo: informe })).estado, 201);
  const mio = (await get('/mi-cuenta', 'sol')).datos.solicitudes[0].apoyos[0];
  assert.deepEqual([mio.contrato, mio.informe.nombre, mio.pagos.length], [a.contrato ?? mio.contrato, 'informe.pdf', 1]); assert.match(mio.contrato, /^CA-CC-2026-/);
  assert.equal((await get('/apoyos', 'toluca')).datos.find((x) => x.id === a.id).informe_nombre, 'informe.pdf');
  assert.equal((await abrir(`/archivos/${informe}`, 'toluca')).estado, 200);
});
