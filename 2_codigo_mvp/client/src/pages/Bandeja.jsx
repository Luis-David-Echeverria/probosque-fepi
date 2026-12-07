import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fecha, ESTADOS } from '../api.js';
import { Estado, Error } from './comunes.jsx';
export default function Bandeja({ usuario }) {
  const [filas, setFilas] = useState(null); const [filtro, setFiltro] = useState('todas'); const [error, setError] = useState('');
  useEffect(() => { api('/solicitudes').then(setFilas).catch((x) => setError(x.message)); }, []);
  if (error) return <Error texto={error} />;
  if (!filas) return <p className="nota">Cargando…</p>;
  const cuenta = (e) => filas.filter((f) => f.estado === e).length;
  const vista = filtro === 'todas' ? filas : filas.filter((f) => f.estado === filtro);
  return (
    <section>
      <div className="fila entre"><h1>Solicitudes {usuario.perfil === 'ventanilla' ? 'de la Delegación' : 'de todas las Delegaciones'}</h1>
        {usuario.perfil === 'ventanilla' && <Link className="btn" to="/solicitudes/nueva">Nueva solicitud</Link>}</div>
      <div className="filtros">
        <button className={filtro === 'todas' ? 'on' : ''} onClick={() => setFiltro('todas')}>Todas <b>{filas.length}</b></button>
        {Object.entries(ESTADOS).map(([e, n]) => <button key={e} className={filtro === e ? 'on' : ''} onClick={() => setFiltro(e)}>{n} <b>{cuenta(e)}</b></button>)}
      </div>
      {vista.length === 0 ? <p className="tarjeta nota">No hay solicitudes en esta vista.</p> : (
        <div className="tarjeta sin-relleno"><table className="tabla">
          <thead><tr><th>Folio</th><th>Solicitante</th><th>Predio</th><th>Programas</th><th>Faltan</th><th>Fecha límite</th><th>Estado</th></tr></thead>
          <tbody>{vista.map((f) => (
            <tr key={f.id}><td><Link className="mono" to={`/solicitudes/${f.id}`}>{f.folio}</Link></td><td>{f.persona}</td><td>{f.predio}</td><td>{f.programas}</td>
              <td>{f.faltantes || '—'}</td><td>{f.estado === 'pendiente' ? <b>{fecha(f.fecha_limite, true)}</b> : <span className="gris">{fecha(f.fecha_limite)}</span>}</td><td><Estado valor={f.estado} /></td></tr>))}</tbody>
        </table></div>)}
      <p className="nota">Las pendientes van primero, ordenadas por la fecha límite más próxima.</p>
    </section>
  );
}
