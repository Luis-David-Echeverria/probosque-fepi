// Cliente de la API. Guarda la sesión en sessionStorage para que se cierre al cerrar la pestaña.
const LLAVE = 'probosque.sesion';
export const sesion = {
  leer() { try { return JSON.parse(sessionStorage.getItem(LLAVE)); } catch { return null; } },
  guardar(s) { try { sessionStorage.setItem(LLAVE, JSON.stringify(s)); } catch { /* sin almacenamiento: la sesión dura hasta recargar */ } },
  borrar() { try { sessionStorage.removeItem(LLAVE); } catch { /* nada */ } },
};
export async function api(ruta, { metodo = 'GET', cuerpo } = {}) {
  const s = sesion.leer();
  const r = await fetch('/api' + ruta, { method: metodo, body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    headers: { 'content-type': 'application/json', ...(s?.token && { authorization: `Bearer ${s.token}` }) } });
  const datos = await r.json().catch(() => ({}));
  if (r.status === 401 && s) { sesion.borrar(); window.location.assign('/entrar'); }
  if (!r.ok) throw new Error(datos.error || 'No se pudo completar la operación.');
  return datos;
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export function fecha(s, conDia = false) {
  if (!s) return '';
  const [a, m, d] = s.slice(0, 10).split('-').map(Number);
  const dia = conDia ? DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()] + ' ' : '';
  return `${dia}${d} de ${MESES[m - 1]} de ${a}`;
}
export const pesos = (n) => n == null ? 'Sin monto' : n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: Number.isInteger(n) ? 0 : 2, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
// Guardabosques apoya a una persona, no una superficie
export const cantidad = (n, programa) => (programa === 'PEG' ? '1 persona' : n == null ? '—' : `${n.toLocaleString('es-MX')} ha`);
export const ESTADOS = { pendiente: 'Pendiente', completa: 'Completa', turnada: 'Turnada', desechada: 'Desechada', factible: 'Factible', no_factible: 'No factible',
  procedente: 'Procedente', no_procedente: 'No procedente', beneficiaria: 'Beneficiaria', espera: 'Lista de espera', publicada: 'Publicada', borrador: 'Borrador', cerrada: 'Recepción cerrada', cerrado: 'Cerrado', baja: 'Baja' };
