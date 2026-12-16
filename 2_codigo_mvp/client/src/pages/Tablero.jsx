import { useEffect, useState } from 'react';
import { api, cantidad, pesos, ESTADOS } from '../api.js';
import { Error } from './comunes.jsx';

const PLURAL = { pendiente: 'Pendientes', por_validar: 'Por validar', completa: 'Completas', turnada: 'Turnadas', desechada: 'Desechadas' };
// Tablero de la instancia ejecutora: cómo va la recepción en todas las Delegaciones (HU-20).
export default function Tablero() {
  const [t, setT] = useState(null), [anio, setAnio] = useState(''); const [error, setError] = useState('');
  useEffect(() => { api('/tablero' + (anio ? `?ejercicio=${anio}` : '')).then(setT).catch((x) => setError(x.message)); }, [anio]);
  if (!t) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const mayor = Math.max(1, ...t.porDelegacion.map((d) => d.total)), ESTADO = ['pendiente', 'por_validar', 'completa', 'turnada', 'desechada'];
  return (
    <section>
      <div className="fila entre"><h1>Tablero</h1><label className="campo en-linea"><span>Ejercicio</span><select value={t.ejercicio} onChange={(e) => setAnio(e.target.value)}>{t.ejercicios.map((a) => <option key={a}>{a}</option>)}</select></label></div>
      <dl className="datos cifras tarjeta">
        <div><dt>Solicitudes recibidas</dt><dd>{t.total}</dd></div>
        {ESTADO.map((e) => <div key={e}><dt>{PLURAL[e]}</dt><dd>{t.porEstado[e]}</dd></div>)}
        <div><dt>Pre-registros en línea</dt><dd>{t.preregistros.total}</dd></div><div><dt>Ya recibidos en ventanilla</dt><dd>{t.preregistros.recibidos}</dd></div>
      </dl>
      {t.apoyos.length > 0 && <div className="tarjeta sin-relleno">
        <h2 className="con-relleno">Avance de los apoyos aprobados</h2>
        <table className="tabla"><thead><tr><th>Programa</th><th className="der">Apoyos</th><th className="der">Contratos firmados</th><th className="der">Asignado</th><th className="der">Pagado</th><th className="der">Verificados</th><th className="der">Bajas</th><th className="der">Por reintegrar</th><th className="der">Cerrados</th></tr></thead>
          <tbody>{t.apoyos.map((p) => <tr key={p.clave}><td>{p.nombre}</td><td className="der">{p.apoyos}</td><td className="der">{p.firmados}</td><td className="der">{pesos(p.asignado)}</td><td className="der">{pesos(p.pagado)}</td>
            <td className="der">{p.verificados}</td><td className="der">{p.bajas}</td><td className="der">{pesos(p.por_reintegrar)}</td><td className="der">{p.cerrados}</td></tr>)}</tbody></table>
      </div>}
      <div className="dos">
        <div className="tarjeta">
          <h2>Solicitudes por Delegación</h2>
          <table className="barras"><tbody>{t.porDelegacion.map((d) => (
            <tr key={d.clave}><th scope="row">{d.nombre}</th>
              <td><div className="barra-h" role="img" aria-label={ESTADO.map((e) => `${d[e]} ${PLURAL[e].toLowerCase()}`).join(', ')} style={{ width: `${(d.total / mayor) * 100}%` }}>{ESTADO.map((e) => d[e] > 0 && <i key={e} className={e} style={{ flex: d[e] }} />)}</div></td>
              <td className="der"><b>{d.total}</b></td></tr>))}</tbody></table>
          <p className="leyenda">{ESTADO.map((e) => <span key={e}><i className={e} />{ESTADOS[e]}</span>)}</p>
        </div>
        <div>
          <div className="tarjeta">
            <h2>Por programa</h2>
            <table className="tabla"><thead><tr><th>Programa</th><th className="der">Solicitudes</th><th className="der">Superficie</th><th className="der">Monto solicitado</th></tr></thead>
              <tbody>{t.porPrograma.map((p) => <tr key={p.nombre}><td>{p.nombre}</td><td className="der">{p.solicitudes}</td><td className="der">{p.clave === 'PEG' ? '—' : cantidad(p.superficie)}</td><td className="der">{pesos(p.monto)}</td></tr>)}</tbody></table>
          </div>
          <div className="tarjeta">
            <h2>Documentos que más faltan</h2>
            {t.faltantes.length === 0 ? <p className="nota">Ninguna solicitud tiene documentos faltantes.</p>
              : <ol className="lista-docs">{t.faltantes.map((f) => <li key={f.numero} value={f.numero % 100}>{f.descripcion} <small>· falta en {f.veces}</small></li>)}</ol>}
          </div>
        </div>
      </div>
    </section>
  );
}
