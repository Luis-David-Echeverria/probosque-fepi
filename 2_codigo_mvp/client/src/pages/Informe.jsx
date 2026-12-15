import { useEffect, useState } from 'react';
import { api, fecha, pesos } from '../api.js';
import { Error } from './comunes.jsx';

// Informe anual de la ejecución de los programas.
const N = (v) => (v == null ? '—' : v.toLocaleString('es-MX'));
const RENGLONES = [['Solicitudes recibidas', 'recibidas', N], ['Desechadas por documentos', 'desechadas', N], ['Con visita en campo', 'visitadas', N], ['Factibles', 'factibles', N], ['No factibles', 'no_factibles', N], ['Sesiones del comité', 'sesiones', N],
  ['Acuerdos', 'acuerdos', (v) => v.join(', ') || '—'], ['Presupuesto aprobado', 'presupuesto', pesos], ['Personas beneficiarias', 'beneficiarias', N], ['En lista de espera', 'en_espera', N], ['Superficie apoyada (ha)', 'superficie', N], ['Monto asignado', 'asignado', pesos],
  ['Contratos firmados', 'contratos', N], ['Monto pagado', 'pagado', pesos], ['Planta entregada (piezas)', 'planta', N], ['Verificados en campo', 'verificados', N], ['Apoyos cerrados', 'cerrados', N], ['Bajas', 'bajas', N], ['Por reintegrar', 'por_reintegrar', pesos], ['Reintegrado', 'reintegrado', pesos]];

export default function Informe() {
  const [d, setD] = useState(null), [error, setError] = useState('');
  const cargar = (id) => api('/informe' + (id ? `?convocatoria=${id}` : '')).then(setD).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!d) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const emitir = async () => { setError(''); try { await api('/informe', { metodo: 'POST', cuerpo: { convocatoria: d.convocatoria.id } }); await cargar(d.convocatoria.id); window.scrollTo({ top: 0 }); } catch (x) { setError(x.message); } };
  return (
    <section>
      <div className="fila entre"><h1>Informe anual {d.convocatoria.ejercicio}</h1>
        <label className="campo en-linea no-imprimir"><span>Ejercicio</span><select value={d.convocatoria.id} onChange={(e) => cargar(e.target.value)}>{d.convocatorias.map((c) => <option key={c.id} value={c.id}>{c.ejercicio}</option>)}</select></label></div>
      <Error texto={error} />
      {d.emitido && <p className="aviso ok">Emitido el {fecha(d.emitido.fecha)} por {d.emitido.usuario}.</p>}
      {d.programas.length === 0 ? <p className="tarjeta nota">Esta convocatoria no tiene solicitudes.</p> : <>
        <div className="tarjeta"><h2>Resultados por programa</h2>
          <table className="tabla informe"><thead><tr><th>Concepto</th>{d.programas.map((p) => <th key={p.clave} className="der">{p.nombre}</th>)}</tr></thead>
            <tbody>{RENGLONES.map(([t, k, fmt]) => <tr key={k}><td>{t}</td>{d.programas.map((p) => <td key={p.clave} className="der">{fmt(p[k])}</td>)}</tr>)}</tbody></table></div>
        <div className="tarjeta"><h2>Resultados por Delegación</h2>
          <table className="tabla"><thead><tr><th>Delegación</th><th className="der">Solicitudes</th><th className="der">Beneficiarias</th><th className="der">Pagado</th></tr></thead>
            <tbody>{d.porDelegacion.map((x) => <tr key={x.nombre}><td>{x.nombre}</td><td className="der">{x.recibidas}</td><td className="der">{x.beneficiarias}</td><td className="der">{pesos(x.pagado)}</td></tr>)}</tbody></table></div>
        <div className="fila fin no-imprimir"><button className="btn fantasma" onClick={() => window.print()}>Imprimir</button><button className="btn" onClick={emitir}>{d.emitido ? 'Emitir de nuevo' : 'Emitir el informe'}</button></div>
      </>}
    </section>
  );
}
