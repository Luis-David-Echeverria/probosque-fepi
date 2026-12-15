import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { Estado, Error } from './comunes.jsx';
export default function Bandeja({ usuario }) {
  const [filas, setFilas] = useState(null); const [filtro, setFiltro] = useState('todas'); const [anio, setAnio] = useState(''); const [error, setError] = useState('');
  useEffect(() => { api('/solicitudes').then(setFilas).catch((x) => setError(x.message)); }, []);
  if (error) return <Error texto={error} />;
  if (!filas) return <p className="nota">Cargando…</p>;
  const anios = [...new Set(filas.map((f) => f.ejercicio))], elegido = Number(anio) || anios[0], delAnio = filas.filter((f) => f.ejercicio === elegido);
  const FILTROS = [['todas', 'Todas', () => true], ['pendiente', 'Con faltantes', (f) => f.estado === 'pendiente'], ['completa', 'Por turnar', (f) => f.estado === 'completa'], ['visita', 'Por visitar', (f) => f.por_visitar], ['turnada', 'Turnadas', (f) => f.estado === 'turnada'], ['desechada', 'Desechadas', (f) => f.estado === 'desechada']];
  const vista = delAnio.filter(FILTROS.find(([k]) => k === filtro)[2]);
  return (
    <section>
      <div className="fila entre"><h1>Solicitudes {usuario.perfil === 'ventanilla' ? 'de la Delegación' : 'de todas las Delegaciones'}</h1>
        <div className="fila">{anios.length > 1 && <label className="campo en-linea"><span>Ejercicio</span><select value={elegido} onChange={(e) => setAnio(e.target.value)}>{anios.map((a) => <option key={a}>{a}</option>)}</select></label>}
          {usuario.perfil === 'ventanilla' && <Link className="btn" to="/solicitudes/nueva">Nueva solicitud</Link>}</div></div>
      <div className="filtros">
        {FILTROS.map(([k, n, cond]) => <button key={k} className={filtro === k ? 'on' : ''} onClick={() => setFiltro(k)}>{n} <b>{delAnio.filter(cond).length}</b></button>)}
      </div>
      {vista.length === 0 ? <p className="tarjeta nota">No hay solicitudes en esta vista.</p> : (
        <div className="tarjeta sin-relleno"><table className="tabla">
          <thead><tr><th>Folio</th><th>Solicitante</th><th>Predio</th><th>Programas</th><th>Faltan</th><th>Fecha límite</th><th>Estado</th></tr></thead>
          <tbody>{vista.map((f) => (
            <tr key={f.id}><td><Link className="mono" to={`/solicitudes/${f.id}`}>{f.folio}</Link></td><td>{f.persona}</td><td>{f.predio}</td><td>{f.programas}</td>
              <td>{f.faltantes || '—'}</td><td>{f.estado === 'pendiente' ? <b>{fecha(f.fecha_limite, true)}</b> : <span className="gris">{fecha(f.fecha_limite)}</span>}</td><td><Estado valor={f.estado} />{f.por_visitar && <><br /><span className="gris">Falta la visita</span></>}</td></tr>))}</tbody>
        </table></div>)}
    </section>
  );
}
