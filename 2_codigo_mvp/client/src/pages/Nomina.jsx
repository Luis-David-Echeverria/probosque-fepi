import { useEffect, useState } from 'react';
import { api, fecha, pesos } from '../api.js';
import { Campo, CORTOS, Documento, Error } from './comunes.jsx';

// Nómina: Finanzas elige los pagos ya solicitados y los dispersa en un solo lote.
const ORDINAL = ['Primera', 'Segunda', 'Tercera', 'Cuarta'];
export default function Nomina({ usuario }) {
  const [d, setD] = useState(null), [elegidos, setElegidos] = useState([]), [f, setF] = useState({ medio: 'transferencia', justificacion: '' }), [error, setError] = useState(''), [ok, setOk] = useState('');
  const cargar = () => api('/nominas').then(setD).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!d) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const finanzas = usuario.perfil === 'finanzas', lote = d.por_pagar.filter((p) => elegidos.includes(p.pago_id)), total = lote.reduce((t, p) => t + p.monto, 0);
  const marcar = (id) => setElegidos((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));
  const dispersar = async () => {
    setError(''); setOk('');
    try { const n = await api('/nominas', { metodo: 'POST', cuerpo: { pagos: elegidos, ...f } }); setElegidos([]); await cargar(); setOk(`Nómina ${n.numero} dispersada.`); } catch (x) { setError(x.message); }
  };
  return (
    <section>
      <h1>Nómina de pagos</h1>
      {ok && <p className="aviso ok" role="status">{ok}</p>}
      <Error texto={error} />
      <h2>Pagos por dispersar</h2>
      {d.por_pagar.length === 0 ? <p className="tarjeta nota">No hay pagos solicitados.</p> : <>
        <div className="tarjeta sin-relleno"><table className="tabla">
          <thead><tr>{finanzas && <th><input type="checkbox" aria-label="Elegir todos los pagos" checked={elegidos.length === d.por_pagar.length} onChange={(e) => setElegidos(e.target.checked ? d.por_pagar.map((p) => p.pago_id) : [])} /></th>}
            <th>Folio</th><th>Persona beneficiaria</th><th>Programa</th><th>Contrato</th><th>Ministración</th><th>Solicitada</th><th className="der">Monto</th></tr></thead>
          <tbody>{d.por_pagar.map((p) => (
            <tr key={p.pago_id}>{finanzas && <td><input type="checkbox" aria-label={`Elegir el pago de ${p.folio}`} checked={elegidos.includes(p.pago_id)} onChange={() => marcar(p.pago_id)} /></td>}
              <td className="mono">{p.folio}</td><td>{p.persona}</td><td><span className={`etiqueta ${p.programa}`}>{CORTOS[p.programa]}</span></td><td>{p.contrato}</td><td>{ORDINAL[p.numero - 1]}</td><td>{fecha(p.solicitada)}</td><td className="der">{pesos(p.monto)}</td></tr>))}</tbody>
        </table></div>
        {finanzas && <div className="tarjeta">
          <div className="rejilla">
            <Campo etiqueta="Medio de pago"><select value={f.medio} onChange={(e) => setF({ ...f, medio: e.target.value })}><option value="transferencia">Transferencia</option><option value="cheque">Cheque</option></select></Campo>
            {f.medio === 'cheque' && lote.some((p) => p.programa !== 'PSAHEM') && <Campo etiqueta="Causa justificada del cheque" ancho="doble"><input value={f.justificacion} onChange={(e) => setF({ ...f, justificacion: e.target.value })} /></Campo>}
          </div>
          <div className="fila entre"><p><b>{lote.length}</b> pagos · <b>{pesos(total)}</b></p><button className="btn" disabled={!lote.length} onClick={dispersar}>Dispersar la nómina</button></div>
        </div>}
      </>}
      <h2>Nóminas dispersadas</h2>
      {d.nominas.length === 0 ? <p className="tarjeta nota">Todavía no hay nóminas.</p> : (
        <div className="tarjeta sin-relleno"><table className="tabla">
          <thead><tr><th>Nómina</th><th>Fecha</th><th>Medio</th><th>Pagos</th><th className="der">Total</th><th>Documento</th></tr></thead>
          <tbody>{d.nominas.map((n) => <tr key={n.id}><td className="mono">{n.numero}</td><td>{fecha(n.fecha)}</td><td>{n.medio === 'cheque' ? 'Cheque' : 'Transferencia'}</td><td>{n.pagos}</td><td className="der">{pesos(n.total)}</td><td><Documento ruta={`nomina/${n.id}`} texto="Ver PDF" nombre={`nomina-${n.numero}.pdf`} /></td></tr>)}</tbody>
        </table></div>)}
    </section>);
}
