import { useEffect, useState } from 'react';
import { api, fecha } from '../api.js';
import { Campo, Error, Estado } from './comunes.jsx';

// Dictaminación de los expedientes turnados. El área responsable emite el dictamen técnico con la tabla de puntos
// del programa y la Unidad Jurídica el jurídico, por separado (HU-30, HU-31).
export default function Dictamen({ usuario }) {
  const [d, setD] = useState(null); const [abierta, setAbierta] = useState(null); const [error, setError] = useState('');
  const [f, setF] = useState({}); const [resp, setResp] = useState({});
  const cargar = () => api('/dictamen').then(setD).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!d) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const tecnica = usuario.perfil === 'area', juridica = usuario.perfil === 'juridica';
  const llave = (x) => `${x.id}-${x.concepto_id}`;
  const abrir = (x) => { setError(''); setAbierta(llave(x)); setResp(x.respuestas || {});
    setF(tecnica ? { factible: x.tecnico !== 'no_factible', sup_factible: x.sup_factible ?? x.superficie, motivo: x.motivo || '' } : { procedente: x.juridico !== 'no_procedente', motivo: x.motivo_juridico || '' }); };
  const guardar = async (x) => {
    setError('');
    try {
      if (tecnica) await api(`/dictamen/${x.id}/tecnico/${x.concepto_id}`, { metodo: 'PUT', cuerpo: { ...f, respuestas: resp } });
      else await api(`/dictamen/${x.id}/juridico`, { metodo: 'PUT', cuerpo: f });
      setAbierta(null); await cargar();
    } catch (e) { setError(e.message); }
  };
  const pendientes = d.filas.filter((x) => (tecnica ? !x.tecnico : juridica ? !x.juridico : !x.tecnico || !x.juridico)).length;
  return (
    <section>
      <h1>Dictaminación</h1>
      <p className="entrada">{d.filas.length} expedientes turnados por las Delegaciones. {pendientes ? `${pendientes === 1 ? 'Falta 1' : `Faltan ${pendientes}`} por dictaminar.` : 'Todos tienen dictamen.'}</p>
      {d.filas.length === 0 ? <p className="tarjeta nota">Todavía no hay expedientes turnados.</p> : (
        <div className="tarjeta sin-relleno"><table className="tabla">
          <thead><tr><th>Folio</th><th>Solicitante</th><th>Concepto</th><th className="der">Solicitado</th><th>Dictamen técnico</th><th>Dictamen jurídico</th><th /></tr></thead>
          <tbody>{d.filas.map((x) => {
            const criterios = d.criterios[x.programa] || [], suma = criterios.reduce((t, c) => t + (c.opciones[resp[c.numero]]?.[1] ?? 0), 0);
            return [
              <tr key={llave(x)}>
                <td className="mono">{x.folio}</td><td>{x.persona}<br /><span className="gris">{x.municipio} · {x.delegacion_nombre}</span></td><td>{x.concepto}</td><td className="der">{x.superficie} ha</td>
                <td>{!x.tecnico ? <span className="gris">Sin dictamen</span> : x.tecnico === 'factible' ? <><Estado valor="factible" /><br /><span className="gris">{x.sup_factible} ha{x.puntos != null && <> · <b>{x.puntos}</b> puntos</>}</span></> : <><Estado valor="no_factible" /><br /><span className="gris">{x.motivo}</span></>}</td>
                <td>{!x.juridico ? <span className="gris">Sin dictamen</span> : x.juridico === 'procedente' ? <Estado valor="procedente" /> : <><Estado valor="no_procedente" /><br /><span className="gris">{x.motivo_juridico}</span></>}</td>
                <td className="der">{(tecnica || juridica) && !x.lista && <button className="btn fantasma chico" onClick={() => (abierta === llave(x) ? setAbierta(null) : abrir(x))}>{abierta === llave(x) ? 'Cerrar' : 'Dictaminar'}</button>}{x.lista && <Estado valor={x.lista} />}</td>
              </tr>,
              abierta === llave(x) && <tr key={llave(x) + 'f'}><td colSpan={7} className="panel">
                <h3>{tecnica ? 'Dictamen técnico' : 'Dictamen jurídico'} de {x.folio} · recibida el {fecha(x.fecha_recepcion)}</h3>
                <Error texto={error} />
                {tecnica ? <>
                  <div className="fila">
                    <label className="marca-linea"><input type="radio" name="fac" checked={f.factible} onChange={() => setF({ ...f, factible: true })} /> Factible</label>
                    <label className="marca-linea"><input type="radio" name="fac" checked={!f.factible} onChange={() => setF({ ...f, factible: false })} /> No factible</label>
                  </div>
                  {f.factible ? <>
                    {x.datos && <p className="nota">La persona declaró en su solicitud: {[x.datos.zona && `vegetación ${x.datos.zona}`, x.datos.cobertura != null && `cobertura arbolada de ${x.datos.cobertura}%`, x.datos.arboles != null && `${x.datos.arboles} árboles`, x.datos.fsc && 'certificación FSC'].filter(Boolean).join(', ')}.</p>}
                    <Campo etiqueta="Superficie factible (hectáreas)" ayuda={`De la visita técnica. Lo solicitado son ${x.superficie} ha.`}><input className="corto" type="number" min="0.1" step="0.1" max={x.superficie} value={f.sup_factible} onChange={(e) => setF({ ...f, sup_factible: e.target.value })} /></Campo>
                    {criterios.length > 0 ? <>
                      <h3>Tabla de puntos del programa</h3>
                      <div className="rejilla al-pie">{criterios.map((c) => (
                        <Campo key={c.numero} etiqueta={`${c.numero}. ${c.texto}`}><select value={resp[c.numero] ?? ''} onChange={(e) => setResp({ ...resp, [c.numero]: e.target.value === '' ? undefined : Number(e.target.value) })}>
                          <option value="">Elige</option>{c.opciones.map(([t, p], i) => <option key={i} value={i}>{t} · {p} puntos</option>)}</select></Campo>))}</div>
                      <p className="aviso ok">Puntaje: <b>{suma}</b> de 100.</p>
                    </> : <p className="nota">Las reglas de este programa no publican tabla de puntos. Si el presupuesto no alcanza, cuenta el orden de recepción.</p>}
                  </> : <Campo etiqueta="Motivo por el que no es factible"><input value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} /></Campo>}
                </> : <>
                  <div className="fila">
                    <label className="marca-linea"><input type="radio" name="pro" checked={f.procedente} onChange={() => setF({ ...f, procedente: true })} /> Procedente</label>
                    <label className="marca-linea"><input type="radio" name="pro" checked={!f.procedente} onChange={() => setF({ ...f, procedente: false })} /> No procedente</label>
                  </div>
                  {!f.procedente && <Campo etiqueta="Motivo por el que no procede"><input value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} /></Campo>}
                </>}
                <div className="fila fin"><button className="btn" onClick={() => guardar(x)}>Guardar dictamen</button></div>
              </td></tr>];
          })}</tbody>
        </table></div>)}
    </section>
  );
}
