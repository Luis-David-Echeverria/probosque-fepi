import { useEffect, useState } from 'react';
import { api, cantidad, fecha, pesos } from '../api.js';
import { Error, Programa } from './comunes.jsx';

// Resultados publicados de cada programa. Los totales se calculan de los mismos registros (HU-13). Sin nombres.
export default function Resultados() {
  const [rs, setRs] = useState(null); const [anio, setAnio] = useState(''); const [error, setError] = useState('');
  useEffect(() => { api('/publico/resultados').then(setRs).catch((x) => setError(x.message)); }, []);
  if (!rs) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const anios = [...new Set(rs.map((r) => r.ejercicio))], elegido = Number(anio) || anios[0];
  const Tabla = ({ filas, espera, programa }) => (
    <table className="tabla"><thead><tr><th>Folio</th><th>Municipio</th><th>Concepto</th><th className="der">Puntos</th><th className="der">Aprobado</th><th className="der">{espera ? 'Apoyo que le correspondería' : 'Apoyo'}</th></tr></thead>
      <tbody>{filas.map((f) => <tr key={f.folio + f.concepto}><td className="mono">{f.folio}</td><td>{f.municipio}</td><td>{f.concepto}</td><td className="der">{f.puntos ?? '—'}</td><td className="der">{cantidad(f.superficie, programa)}</td><td className="der">{f.monto === 0 ? 'Solo planta' : pesos(f.monto)}</td></tr>)}</tbody></table>);
  return (
    <section>
      <div className="fila entre"><h1>Resultados</h1>{anios.length > 1 && <label className="campo en-linea"><span>Ejercicio</span><select value={elegido} onChange={(e) => setAnio(e.target.value)}>{anios.map((a) => <option key={a}>{a}</option>)}</select></label>}</div>
      {rs.length === 0 && <p className="tarjeta">Todavía no hay resultados publicados.</p>}
      {rs.filter((r) => r.ejercicio === elegido).map((r) => (
        <div className={`tarjeta con-borde ${r.programa}`} key={r.id}>
          <Programa clave={r.programa} nombre={r.nombre}><p>{r.convocatoria}</p></Programa>
          <p className="nota">Aprobados con el acuerdo {r.acuerdo} y publicados el {fecha(r.fecha)}.</p>
          <dl className="datos cifras">
            <div><dt>Solicitudes beneficiarias</dt><dd>{r.totales.beneficiarias}</dd></div>{r.programa !== 'PEG' && <div><dt>Superficie apoyada</dt><dd>{r.totales.superficie.toLocaleString('es-MX')} ha</dd></div>}
            <div><dt>Monto asignado</dt><dd>{pesos(r.totales.monto)}</dd></div><div><dt>En lista de espera</dt><dd>{r.totales.espera}</dd></div>
          </dl>
          <h3>Solicitudes beneficiarias</h3><Tabla filas={r.beneficiarias} programa={r.programa} />
          {r.espera.length > 0 && <><h3>Lista de espera por presupuesto</h3><Tabla filas={r.espera} programa={r.programa} espera /></>}
          {r.no_factibles.length > 0 && <><h3>Solicitudes no factibles</h3>
            <table className="tabla"><thead><tr><th>Folio</th><th>Municipio</th><th>Motivo</th></tr></thead><tbody>{r.no_factibles.map((f) => <tr key={f.folio}><td className="mono">{f.folio}</td><td>{f.municipio}</td><td>{f.motivo}</td></tr>)}</tbody></table></>}
        </div>))}
    </section>
  );
}
