import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, cantidad, fecha, pesos } from '../api.js';
import { Campo, Error, Estado } from './comunes.jsx';
import { medidaTexto } from './Visita.jsx';

// Dictaminación de los expedientes turnados: el área responsable emite el dictamen técnico con la visita y la tabla de puntos, y la Unidad Jurídica el jurídico, por separado.
export default function Dictamen({ usuario }) {
  const [d, setD] = useState(null); const [abierta, setAbierta] = useState(null); const [error, setError] = useState(''); const [filtro, setFiltro] = useState('pendientes'); const [anio, setAnio] = useState('');
  const [f, setF] = useState({}); const [resp, setResp] = useState({});
  const cargar = () => api('/dictamen').then(setD).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!d) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const tecnica = usuario.perfil === 'area', juridica = usuario.perfil === 'juridica', llave = (x) => `${x.id}-${x.concepto_id}`;
  const anios = [...new Set(d.filas.map((x) => x.ejercicio))], elegido = Number(anio) || anios[0], delAnio = d.filas.filter((x) => x.ejercicio === elegido);
  const espera = (x) => x.pide_visita && !x.visita_fecha;
  const GRUPOS = { pendientes: ['Por dictaminar', (x) => (tecnica ? !x.tecnico && !espera(x) : juridica ? !x.juridico : !x.tecnico || !x.juridico)], visita: ['Sin visita', espera], listos: ['Dictaminadas', (x) => x.tecnico && x.juridico], todas: ['Todas', () => true] };
  const filas = delAnio.filter(GRUPOS[filtro][1]);
  const abrir = (x) => {
    setError(''); setAbierta(llave(x)); setResp(x.respuestas || {});
    const medida = x.visita_conceptos?.find((v) => v.id === x.concepto_id)?.superficie ?? x.superficie;
    setF(tecnica ? { factible: x.tecnico ? x.tecnico === 'factible' : x.calculo ? x.calculo.elegible : true, sup_factible: x.sup_factible ?? Math.min(x.superficie, medida), motivo: x.motivo || (x.calculo && !x.calculo.elegible && x.calculo.avisos[0]) || '' }
      : { puntos: x.juridico_puntos || {}, observaciones: '' });
  };
  const guardar = async (x) => {
    setError('');
    try {
      if (tecnica) await api(`/dictamen/${x.id}/tecnico/${x.concepto_id}`, { metodo: 'PUT', cuerpo: { ...f, respuestas: resp } });
      else await api(`/dictamen/${x.id}/juridico`, { metodo: 'PUT', cuerpo: f });
      setAbierta(null); await cargar();
    } catch (e) { setError(e.message); }
  };
  return (
    <section>
      <div className="fila entre"><h1>Dictaminación</h1>
        {anios.length > 1 && <label className="campo en-linea"><span>Ejercicio</span><select value={elegido} onChange={(e) => setAnio(e.target.value)}>{anios.map((a) => <option key={a}>{a}</option>)}</select></label>}</div>
      <div className="filtros">{Object.entries(GRUPOS).map(([k, [n, cond]]) => <button key={k} className={filtro === k ? 'on' : ''} onClick={() => { setFiltro(k); setAbierta(null); }}>{n} <b>{delAnio.filter(cond).length}</b></button>)}</div>
      {filas.length === 0 ? <p className="tarjeta nota">No hay expedientes en esta vista.</p> : (
        <div className="tarjeta sin-relleno"><table className="tabla">
          <thead><tr><th>Folio</th><th>Solicitante</th><th>Concepto</th><th className="der">Solicitado</th><th>Dictamen técnico</th><th>Dictamen jurídico</th><th /></tr></thead>
          <tbody>{filas.map((x) => [
            <tr key={llave(x)}>
              <td className="mono">{usuario.perfil === 'ejecutora' ? <Link to={`/solicitudes/${x.id}`}>{x.folio}</Link> : x.folio}</td><td>{x.persona}<br /><span className="gris">{x.municipio} · {x.delegacion_nombre}</span></td><td>{x.concepto}</td><td className="der">{cantidad(x.superficie, x.programa)}</td>
              <td>{!x.tecnico ? <span className="gris">{espera(x) ? 'Falta la visita' : 'Sin dictamen'}</span> : x.tecnico === 'factible' ? <><Estado valor="factible" /><br /><span className="gris">{cantidad(x.sup_factible, x.programa)}{x.puntos != null && <> · <b>{x.puntos}</b> puntos</>}</span></> : <><Estado valor="no_factible" /><br /><span className="gris">{x.motivo}</span></>}</td>
              <td>{!x.juridico ? <span className="gris">Sin dictamen</span> : x.juridico === 'procedente' ? <Estado valor="procedente" /> : <><Estado valor="no_procedente" /><br /><span className="gris">{x.motivo_juridico}</span></>}</td>
              <td className="der">{x.lista ? <Estado valor={x.lista} /> : (juridica || (tecnica && !espera(x))) && <button className="btn fantasma chico" onClick={() => (abierta === llave(x) ? setAbierta(null) : abrir(x))}>{abierta === llave(x) ? 'Cerrar' : 'Dictaminar'}</button>}</td>
            </tr>,
            abierta === llave(x) && <tr key={llave(x) + 'f'}><td colSpan={7} className="panel">
              <h3>{tecnica ? 'Dictamen técnico' : 'Dictamen jurídico'} de {x.folio}, recibida el {fecha(x.fecha_recepcion)}</h3>
              <Error texto={error} />
              {tecnica ? <Tecnico {...{ x, f, setF, resp, setResp }} criterios={d.criterios[x.programa] || []} /> : <Juridico {...{ x, f, setF }} />}
              <div className="fila fin"><button className="btn" onClick={() => guardar(x)}>Guardar dictamen</button></div>
            </td></tr>])}</tbody>
        </table></div>)}
    </section>
  );
}

function Tecnico({ x, f, setF, resp, setResp, criterios }) {
  const visita = x.visita_conceptos?.find((v) => v.id === x.concepto_id), suma = criterios.reduce((t, c) => t + (c.opciones[resp[c.numero]]?.[1] ?? 0), 0), maximo = criterios.reduce((t, c) => t + Math.max(...c.opciones.map((o) => o[1])), 0);
  const c = x.calculo, peg = x.programa === 'PEG', tope = Math.min(x.superficie, visita?.superficie ?? x.superficie);
  return (<>
    {visita && <div className="calculo">
      <div><b>Visita del {fecha(x.visita_fecha)}</b><br />{medidaTexto(visita)}{x.visita_observaciones && <><br /><span className="gris">{x.visita_observaciones}</span></>}</div>
      {c && <div><b className={c.elegible ? 'cumple' : 'no-cumple'}>{c.elegible ? 'Cumple el mínimo del concepto' : 'No cumple el mínimo del concepto'}</b>
        {c.densidad != null && <><br />{x.params.metodo === 'densidad' ? 'Densidad' : 'Cobertura'} de {c.densidad.toFixed(1)}%, mínimo {c.minimo}%</>}
        {c.monto != null && <><br />{c.superficiePagable} ha × {pesos(c.cuota)} = <b>{pesos(c.monto)}</b></>}</div>}
    </div>}
    <div className="fila">
      <label className="marca-linea"><input type="radio" name="fac" checked={f.factible} onChange={() => setF({ ...f, factible: true })} /> Factible</label>
      <label className="marca-linea"><input type="radio" name="fac" checked={!f.factible} onChange={() => setF({ ...f, factible: false })} /> No factible</label>
    </div>
    {f.factible ? <>
      {!peg && <Campo etiqueta="Superficie factible (hectáreas)" ayuda={`Hasta ${tope} ha.`}><input className="corto" type="number" min="0.1" step="0.1" max={tope} value={f.sup_factible} onChange={(e) => setF({ ...f, sup_factible: e.target.value })} /></Campo>}
      {criterios.length > 0 && <>
        <h3>Tabla de puntos del programa</h3>
        <div className="rejilla al-pie">{criterios.map((k) => (
          <Campo key={k.numero} etiqueta={`${k.numero}. ${k.texto}`}><select value={resp[k.numero] ?? ''} onChange={(e) => setResp({ ...resp, [k.numero]: e.target.value === '' ? undefined : Number(e.target.value) })}>
            <option value="">Elige</option>{k.opciones.map(([t, p], i) => <option key={i} value={i}>{t} · {p} puntos</option>)}</select></Campo>))}</div>
        <p className="aviso ok">Puntaje: <b>{suma}</b> de {maximo}.</p>
      </>}
    </> : <Campo etiqueta="Motivo por el que no es factible"><input value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} /></Campo>}
  </>);
}

function Juridico({ x, f, setF }) {
  const fallan = x.revision.filter((p) => f.puntos[p.clave] === false), faltan = x.revision.filter((p) => typeof f.puntos[p.clave] !== 'boolean');
  const pon = (clave, v) => setF({ ...f, puntos: { ...f.puntos, [clave]: v } });
  return (<>
    {x.incumplida && <p className="error">Esta persona tiene un reintegro pendiente de un apoyo anterior.</p>}
    <table className="puntos-j"><tbody>{x.revision.map((p) => (
      <tr key={p.clave}><td>{p.texto}</td>
        <td className="der"><label><input type="radio" name={p.clave} checked={f.puntos[p.clave] === true} onChange={() => pon(p.clave, true)} /> Cumple</label></td>
        <td className="der"><label><input type="radio" name={p.clave} checked={f.puntos[p.clave] === false} onChange={() => pon(p.clave, false)} /> No cumple</label></td></tr>))}</tbody></table>
    {faltan.length === 0 && <p className={fallan.length ? 'error' : 'aviso ok'}>{fallan.length ? 'No procedente' : 'Procedente'}</p>}
    {fallan.length > 0 && <Campo etiqueta="Observaciones"><input value={f.observaciones} onChange={(e) => setF({ ...f, observaciones: e.target.value })} /></Campo>}
  </>);
}
