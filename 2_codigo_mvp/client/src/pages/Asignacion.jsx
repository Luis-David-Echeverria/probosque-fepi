import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fecha, pesos } from '../api.js';
import { Campo, Error, Estado } from './comunes.jsx';

// Asignación de apoyos según el presupuesto: del puntaje más alto hacia abajo y, en empate, por fecha de registro (HU-34, HU-35, HU-36).
export default function Asignacion() {
  const [ps, setPs] = useState(null); const [pres, setPres] = useState({}); const [acuerdo, setAcuerdo] = useState({}); const [error, setError] = useState('');
  const cargar = (p = pres) => api('/asignacion?' + new URLSearchParams(Object.entries(p).filter(([, v]) => v !== ''))).then(setPs).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  useEffect(() => { const t = setTimeout(() => cargar(), 300); return () => clearTimeout(t); }, [pres]);
  if (!ps) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const reasignar = async (p) => {
    setError('');
    try { await api(`/asignacion/${p.clave}/reasignar`, { metodo: 'POST', cuerpo: { acuerdo: acuerdo[p.clave] } }); setAcuerdo({ ...acuerdo, [p.clave]: '' }); await cargar(); }
    catch (x) { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };
  const publicar = async (p) => {
    setError('');
    try { await api(`/asignacion/${p.clave}`, { metodo: 'POST', cuerpo: { presupuesto: pres[p.clave] ?? p.presupuesto, acuerdo: acuerdo[p.clave] } }); await cargar(); }
    catch (x) { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };
  return (
    <section>
      <h1>Asignación de apoyos</h1>
      <p className="entrada">Con el presupuesto de cada programa, el sistema ordena las solicitudes factibles como dicen sus reglas y arma la lista de beneficiarias y la de espera. El comité las aprueba con su acuerdo.</p>
      <Error texto={error} />
      {ps.map((p) => {
        const n = (l) => p.lista.filter((f) => f.lista === l).length;
        return (
          <div className="tarjeta" key={p.clave}>
            <div className="fila entre"><h2>{p.nombre}</h2>{p.publicada && <Estado valor="publicada" />}</div>
            {p.recibidas === 0 ? <p className="nota">No hay expedientes turnados de este programa.</p> : <>
              <dl className="datos cifras">
                <div><dt>Expedientes</dt><dd>{p.recibidas}</dd></div><div><dt>Sin dictamen</dt><dd>{p.sinDictamen}</dd></div>
                <div><dt>Beneficiarias</dt><dd>{n('beneficiaria')}</dd></div><div><dt>En lista de espera</dt><dd>{n('espera')}</dd></div><div><dt>No factibles</dt><dd>{p.noFactibles.length}</dd></div>
              </dl>
              {!p.publicada && <div className="rejilla">
                <Campo etiqueta="Presupuesto del programa (pesos)"><input type="number" min="0" step="1000" value={pres[p.clave] ?? (p.presupuesto || '')} onChange={(e) => setPres({ ...pres, [p.clave]: e.target.value })} /></Campo>
                <Campo etiqueta="Acuerdo del comité"><input value={acuerdo[p.clave] || ''} onChange={(e) => setAcuerdo({ ...acuerdo, [p.clave]: e.target.value })} placeholder="CT-01/2026" /></Campo>
              </div>}
              <p className="nota">{p.conTabla ? 'Orden: puntaje de la tabla del programa y, en empate, fecha de registro.' : 'Las reglas de este programa no publican tabla de puntos: el orden es el de recepción.'}</p>
              {p.lista.length > 0 && <table className="tabla">
                <thead><tr><th>Orden</th><th>Folio</th><th>Municipio</th><th className="der">Puntos</th><th>Recibida</th><th className="der">Superficie</th><th className="der">Apoyo</th><th>Lista</th></tr></thead>
                <tbody>{p.lista.map((f) => <tr key={f.folio + f.concepto_id}><td>{f.orden}</td><td className="mono">{f.folio}</td><td>{f.municipio}</td><td className="der">{f.puntos ?? '—'}</td><td>{fecha(f.fecha_recepcion)}</td>
                  <td className="der">{f.sup_factible} ha</td><td className="der">{pesos(f.monto)}</td><td><Estado valor={f.lista} /></td></tr>)}</tbody>
                <tfoot><tr><td colSpan={6}>Asignado</td><td className="der"><b>{pesos(p.asignado)}</b></td><td /></tr>
                  <tr><td colSpan={6}>Faltaría para la lista de espera</td><td className="der">{pesos(p.en_espera)}</td><td /></tr>
                  <tr><td colSpan={6}>Presupuesto sin asignar</td><td className="der">{pesos(p.disponible)}</td><td /></tr></tfoot>
              </table>}
              {p.publicada ? <p className="aviso ok">Publicado el {fecha(p.fecha)} con el acuerdo {p.acuerdo}. <Link to="/resultados">Ver resultados públicos</Link>.</p>
                : <div className="fila fin"><button className="btn" disabled={p.sinDictamen > 0 || !(pres[p.clave] > 0) || !(acuerdo[p.clave] || '').trim()} onClick={() => publicar(p)}>Aprobar y publicar resultados</button></div>}
              {p.liberado && <div className="panel-apoyo">
                <h3>Reasignación a la lista de espera</h3>
                <p>Presupuesto disponible, contando lo no asignado y lo liberado por bajas, reintegros y pagos proporcionales: <b>{pesos(p.liberado.disponible)}</b>.{' '}
                  {p.liberado.siguiente ? <>Sigue en la lista de espera el folio <b className="mono">{p.liberado.siguiente.folio}</b>, que necesita {pesos(p.liberado.siguiente.monto)}.</> : 'No hay solicitudes en lista de espera.'}</p>
                {p.liberado.siguiente && (p.liberado.siguiente.monto <= p.liberado.disponible
                  ? <div className="fila"><Campo etiqueta="Acuerdo del comité que autoriza"><input value={acuerdo[p.clave] || ''} onChange={(e) => setAcuerdo({ ...acuerdo, [p.clave]: e.target.value })} placeholder="CT-06/2026" /></Campo>
                    <button className="btn" disabled={!(acuerdo[p.clave] || '').trim()} onClick={() => reasignar(p)}>Reasignar al siguiente</button></div>
                  : <p className="nota">Todavía no alcanza para reasignar.</p>)}
              </div>}
              {!p.publicada && p.sinDictamen > 0 && <p className="aviso">Faltan {p.sinDictamen} dictámenes. No se puede asignar hasta que todos los expedientes turnados estén dictaminados.</p>}
            </>}
          </div>);
      })}
    </section>
  );
}
