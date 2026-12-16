// Pruebas de aceptación sobre la API, con una base de datos en memoria: solicitudes, validación de documentos, pre-registro y consulta pública.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantar } from '../utiles/pruebas.js';

const { api, T, conv, con, mun, pedir, recibir, get, post, put, hoy, subir, validar, estado } = await levantar(test);
const { toluca, valle, ejecutora } = T;
const ejido = pedir('Ejido de prueba Uno', 'PSA-ALTA', 120, { tipo: 'nucleo_agrario', entregados: [1, 2, 3, 4], fecha_recepcion: '2026-03-03' });
let primera, pre;

test('La parte pública da las nueve Delegaciones con su oficina y sus municipios, y el mapa los dibuja todos (CONV-080 a CONV-082)', async () => {
  const { delegaciones } = (await api('/publico/convocatoria')).datos;
  assert.equal(delegaciones.length, 9);
  assert.ok(delegaciones.every((d) => d.direccion));
  assert.deepEqual(delegaciones.filter((d) => !d.telefono).map((d) => d.nombre), ['Jilotepec']);
  const municipios = delegaciones.flatMap((d) => d.municipios.split(', ')).sort();
  assert.equal(municipios.length, 125);
  const mapa = JSON.parse(readFileSync(new URL('../../client/src/datos/mapaMunicipios.json', import.meta.url), 'utf8'));
  assert.deepEqual(mapa.municipios.map((m) => m.nombre).sort(), municipios);
});

test('HU-05: se recibe la solicitud con folio, lista de documentos y fecha límite', async () => {
  const r = await recibir(ejido);
  assert.equal(r.estado, 201); primera = r.datos;
  assert.equal(primera.folio, 'PB2601001');
  assert.deepEqual(primera.documentos.map((d) => d.numero), [1, 2, 3, 4, 5, 6]);
  assert.equal(primera.fecha_limite, '2026-03-10'); assert.equal(primera.estado, 'pendiente');
  assert.deepEqual([primera.programa, primera.convocatoria, primera.formato.segunda], ['PSAHEM', 'Convocatoria 2026 Pago por Servicios Ambientales Hidrológicos', 'Secretaría Prueba']);
});
test('HU-05 / RN-4: no se recibe un predio de otra Delegación (CONV-076)', async () => {
  const r = await recibir({ ...ejido, municipio_id: mun('Valle de Bravo') });
  assert.equal(r.estado, 400); assert.match(r.datos.error, /Valle de Bravo/);
});
test('HU-01: no se reciben solicitudes antes del inicio ni después del cierre (CONV-091)', async () => {
  assert.match((await recibir({ ...ejido, fecha_recepcion: '2026-01-15' })).datos.error, /a partir del 28 de enero/);
  await hoy('2026-03-30'); assert.match((await recibir({ ...ejido, fecha_recepcion: '2026-03-30' })).datos.error, /cerró el 27 de marzo/); await hoy('2026-03-10');
});
test('Cada solicitud es de un solo programa y lleva los datos que pide su formato', async () => {
  const falla = async (b) => (await recibir({ ...pedir('Ana Prueba', 'CC', 10), ...b })).datos.error;
  assert.match(await falla({ conceptos: [{ id: con('CC'), superficie: 5 }, { id: con('PFC'), superficie: 5 }] }), /un solo programa/);
  assert.match(await falla({ partes: { nombre: 'Ana' } }), /apellido paterno/);
  assert.match(await falla({ formato: {} }), /segunda persona beneficiaria/);
  assert.match((await recibir({ ...ejido, formato: { ...ejido.formato, segunda_cargo: '', segunda_nombre: 'Otra', segunda_ap1: 'Persona' } })).datos.error, /integrante del comisariado/);
  assert.match((await recibir(pedir('Ana Prueba', 'PFC', 10, { formato: { correo: '' } }))).datos.error, /correo electrónico/);
  assert.match((await recibir(pedir('Ejido', 'PEG', 1, { formato: { propuesta_curp: 'GUEE100115HMCJMXA9' }, fecha_recepcion: '2026-03-10' }))).datos.error, /a partir del 24 de marzo/);
});
test('función común: una Delegación no ve las solicitudes de otra', async () => {
  assert.equal((await get(`/solicitudes/${primera.id}`, 'valle')).estado, 403);
  assert.equal((await get('/solicitudes', 'valle')).datos.length, 0);
  assert.equal((await get('/solicitudes', 'ejecutora')).datos.length, 1);
});
test('HU-06: la consulta por folio da estado, pasos y faltantes sin datos personales ni quién los revisó', async () => {
  const r = (await api('/publico/folio/PB2601001')).datos;
  assert.equal(r.estado, 'pendiente'); assert.deepEqual(r.faltantes.map((f) => f.numero), [5, 6]);
  assert.deepEqual(r.pasos.map((p) => [p.texto, p.estado]), [['Solicitud recibida', 'hecho'], ['Revisión de documentos', 'pendiente'], ['Visita en campo', 'pendiente'], ['Revisión técnica', 'pendiente'], ['Revisión jurídica', 'pendiente'], ['Resultado', 'pendiente']]);
  assert.ok(!/Ejido de prueba|Ventanilla/.test(JSON.stringify(r)));
});
test('HU-05: cada documento se valida; el que no cumple lleva su motivo y se avisa a la persona en ese momento', async () => {
  const ruta = `/solicitudes/${primera.id}/documentos`, uno = primera.documentos[0], marcar = (b) => put(ruta, 'toluca', { documentos: [{ id: uno.id, ...b }] });
  assert.match((await marcar({ entregado: false, estado: 'valido' })).datos.error, /Marca como recibido/);
  assert.match((await marcar({ entregado: true, estado: 'invalido' })).datos.error, /por qué no es válido/);
  assert.equal((await put(ruta, 'ejecutora', { documentos: [] })).estado, 403);
  const r = (await marcar({ entregado: true, estado: 'invalido', motivo: 'La identificación está vencida' })).datos;
  assert.equal(r.estado, 'pendiente'); assert.equal(r.acuses.at(-1).tipo, 'observaciones'); assert.equal(r.avisos.length, 1);
  const pub = (await api('/publico/folio/PB2601001')).datos;
  assert.deepEqual(pub.faltantes.map((f) => [f.numero, f.motivo]), [[1, 'La identificación está vencida'], [5, null], [6, null]]); assert.match(pub.avisos[0].texto, /10 de marzo de 2026: Identificación oficial .*vencida/);
  await marcar({ entregado: true, estado: 'invalido', motivo: 'La identificación está vencida' });
  assert.equal((await get(`/solicitudes/${primera.id}`, 'toluca')).datos.avisos.length, 1);   // guardar otra vez lo mismo no repite el aviso
});
test('HU-05: solo se turna con todos los documentos válidos', async () => {
  assert.equal((await post(`/solicitudes/${primera.id}/turnar`, 'toluca')).estado, 400);
  const recibidos = await put(`/solicitudes/${primera.id}/documentos`, 'toluca', { documentos: primera.documentos.map((d) => ({ id: d.id, entregado: true })) });
  assert.equal(recibidos.datos.estado, 'por_validar'); assert.equal((await post(`/solicitudes/${primera.id}/turnar`, 'toluca')).estado, 400);
  const r = (await validar(primera)).datos; assert.equal(r.estado, 'completa'); assert.ok(r.documentos.every((d) => d.motivo === 'Cumple')); assert.equal(r.acuses.at(-1).tipo, 'validacion');
  assert.equal((await post(`/solicitudes/${primera.id}/turnar`, 'toluca')).datos.estado, 'turnada');
});
test('HU-04: el refrendo con documentación vigente solo pide la CURP, y solo en conceptos que lo admiten', async () => {
  const b = pedir('Ejido de prueba Dos', 'CC', 30, { tipo: 'nucleo_agrario', refrendo_folio: 'PB2501007', doc_legal_vigente: true, entregados: [], fecha_recepcion: '2026-03-03' });
  const r = await recibir(b);
  assert.deepEqual(r.datos.documentos.map((d) => d.numero), [2]); assert.equal(r.datos.folio, 'PB2601002');   // el consecutivo es uno por Delegación, sin importar el programa
  assert.match((await recibir({ ...b, conceptos: [{ id: con('PFC'), superficie: 5 }] })).datos.error, /no admite refrendo/);
});
test('HU-04: la persona se pre-registra en línea con sus documentos adjuntos y recibe su clave, sin datos personales', async () => {
  const a = await subir(null, 'mi INE.pdf'); assert.equal(a.estado, 201); assert.equal(a.datos.nombre, 'mi INE.pdf');
  assert.match((await subir(null, 'pagina.html', '<html></html>')).datos.error, /Adjunta un PDF/);
  const b = { ...pedir('Ejido de prueba Tres', 'PSA-ALTA', 120, { tipo: 'nucleo_agrario', municipio_id: mun('Valle de Bravo') }), archivos: { 1: a.datos.id, 2: 'no-existe' }, listos: [3] };
  const fuera = await api('/publico/preregistros', { method: 'POST', body: { ...b, conceptos: [{ id: con('PSA-ALTA'), superficie: 5 }] } });
  assert.equal(fuera.estado, 400); assert.match(fuera.datos.error, /20 a 400/);
  const r = await api('/publico/preregistros', { method: 'POST', body: b });
  assert.equal(r.estado, 201); pre = r.datos;
  assert.match(pre.clave, /^PRE-[2-9A-Z]{6}$/);
  assert.equal(pre.delegacion.nombre, 'Valle de Bravo'); assert.ok(pre.delegacion.direccion);
  assert.deepEqual(pre.documentos.filter((d) => d.adjunto).map((d) => d.numero), [1]); assert.deepEqual(pre.documentos.filter((d) => !d.listo).map((d) => d.numero), [2, 4, 5, 6]);
  const consulta = (await api(`/publico/preregistros/${pre.clave}`)).datos;
  assert.equal(consulta.folio, null); assert.ok(!JSON.stringify(consulta).includes('Ejido de prueba'));
});
test('HU-05: la ventanilla recibe el pre-registro sin volver a capturar; solo en su Delegación y una sola vez', async () => {
  assert.equal((await get(`/preregistros/${pre.clave}`, 'toluca')).estado, 403);
  assert.equal((await api(`/preregistros/${pre.clave}`)).estado, 401);
  assert.deepEqual((await get('/preregistros', 'valle')).datos.map((p) => p.clave), [pre.clave]); assert.equal((await get('/preregistros', 'toluca')).datos.length, 0);
  const datos = (await get(`/preregistros/${pre.clave}`, 'valle')).datos;
  assert.equal(datos.nombre, 'Ejido de prueba Tres'); assert.deepEqual(datos.listos, [1, 3]);
  const r = await recibir({ ...datos, entregados: datos.listos, preregistro: pre.clave, fecha_recepcion: '2026-03-10' }, 'valle');
  assert.equal(r.estado, 201); assert.equal(r.datos.folio, 'PB2607001'); assert.equal(r.datos.persona, 'Ejido de prueba Tres'); assert.equal(r.datos.documentos[0].archivo_nombre, 'mi INE.pdf');
  assert.equal((await api(`/publico/preregistros/${pre.clave}`)).datos.folio, 'PB2607001');
  assert.equal((await get(`/preregistros/${pre.clave}`, 'valle')).estado, 409);
  // el documento de una persona no se abre desde fuera ni desde otra Delegación
  const ver = async (ruta, token) => (await fetch(`${api.base}${ruta}`, { headers: token ? { authorization: `Bearer ${token}` } : {} })).status, id = r.datos.documentos[0].archivo;
  assert.deepEqual([await ver(`/archivos/${id}`, valle), await ver(`/archivos/${id}`, toluca), await ver(`/archivos/${id}`), await ver(`/publico/archivos/${id}`), await ver(`/archivos/${id}`, T.juridica)], [200, 403, 401, 404, 200]);
  assert.equal(await ver('/publico/archivos/conv-2026'), 200);
});
test('La persona corrige en línea el documento que no fue válido, con su folio y la clave del pre-registro', async () => {
  const s = (await get('/solicitudes', 'valle')).datos[0], d = (await get(`/solicitudes/${s.id}`, 'valle')).datos.documentos[0], a = (await subir(null, 'INE nueva.pdf')).datos.id;
  const corregir = (b) => api(`/publico/folio/${s.folio}/documentos`, { method: 'POST', body: { numero: 1, archivo: a, ...b } });
  await put(`/solicitudes/${s.id}/documentos`, 'valle', { documentos: [{ id: d.id, entregado: true, estado: 'invalido', motivo: 'No se lee' }] });
  assert.equal((await corregir({ clave: 'PRE-AAAAAA' })).estado, 403); assert.equal((await corregir({})).estado, 403);
  assert.equal((await corregir({ clave: pre.clave })).estado, 200); assert.match((await corregir({ clave: pre.clave })).datos.error, /ya se recibió/);
  const despues = (await get(`/solicitudes/${s.id}`, 'valle')).datos.documentos[0]; assert.deepEqual([despues.entregado, despues.estado, despues.archivo_nombre], [true, null, 'INE nueva.pdf']);
});
test('HU-05: al pasar la fecha límite la solicitud queda desechada y ya no se puede completar (CONV-087)', async () => {
  await hoy('2026-03-12');
  const s = (await get('/solicitudes', 'toluca')).datos.find((x) => x.folio === 'PB2601002');
  assert.equal(s.estado, 'desechada');
  assert.equal((await put(`/solicitudes/${s.id}/documentos`, 'toluca', { documentos: [] })).estado, 400);
  assert.deepEqual((await api('/publico/folio/PB2601002')).datos.pasos.map((p) => p.estado), ['hecho', 'rechazado']);
});
test('Si la ventanilla revisa después del plazo y algo no es válido, los cinco días corren desde ese aviso', async () => {
  const s = (await recibir(pedir('Persona Revisada Tarde', 'CC', 10, { fecha_recepcion: '2026-03-03' }))).datos; assert.equal(s.estado, 'por_validar');
  const r = (await put(`/solicitudes/${s.id}/documentos`, 'toluca', { documentos: [{ id: s.documentos[0].id, entregado: true, estado: 'invalido', motivo: 'No se lee' }] })).datos;
  assert.deepEqual([r.estado, r.fecha_limite], ['pendiente', '2026-03-20']);
});
test('HU-02: una convocatoria en borrador no se ve en la parte pública ni recibe solicitudes', async () => {
  await estado('PSAHEM', 'borrador');
  assert.equal((await api(`/publico/convocatorias/${conv.PSAHEM}`)).estado, 404); assert.ok(!(await api('/publico/convocatoria')).datos.convocatorias.some((c) => c.programa === 'PSAHEM'));
  assert.equal((await recibir({ ...ejido, fecha_recepcion: '2026-03-12' })).estado, 400);
});
test('función común: la ventanilla no puede cambiar la convocatoria ni ver usuarios', async () => {
  assert.equal((await api('/convocatorias', { token: toluca })).estado, 403);
  assert.equal((await api('/usuarios', { token: ejecutora })).estado, 403);
  assert.equal((await api('/solicitudes')).estado, 401);
});
