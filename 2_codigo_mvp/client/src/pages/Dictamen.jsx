import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, cantidad, fecha, pesos } from '../api.js';
import { Campo, CORTOS, Error, Estado, Programa } from './comunes.jsx';
import { DatosSolicitud, TablaDocumentos } from './Solicitud.jsx';
import { medidaTexto } from './Visita.jsx';

// Dictaminación de los expedientes turnados. El área responsable emite el dictamen técnico y la Unidad Jurídica el jurídico: cada punto se marca cumple o no cumple y el resultado sale al final.
export default function Dictamen({ usuario }) {
  const [d, setD] = useState(null), [abierta, setAbierta] = useState(null), [error, setError] = useState(''), [filtro, setFiltro] = useState('pendientes'), [anio, setAnio] = useState(''), [programa, setPrograma] = useState('');
  const [f, setF] = useState({}), [resp, setResp] = useState({}), [expediente, setExpediente] = useState(null), [guardado, setGuardado] = useState(false);
  const cargar = () => api('/dictamen').then(setD).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!d) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const tecnica = usuario.perfil === 'area', juridica = usuario.perfil === 'juridica', llave = (x) => `${x.id}-${x.concepto_id}`;
  const anios = [...new Set(d.filas.map((x) => x.ejercicio))], elegido = Number(anio) || anios[0], delAnio = d.filas.filter((x) => x.ejercicio === elegido && (!programa || x.programa === programa));
  const espera = (x) => x.pide_visita && !x.visita_fecha;
  const GRUPOS = { pendientes: ['Por dictaminar', (x) => (tecnica ? !x.tecnico && !espera(x) : juridica ? !x.juridico : !x.tecnico || !x.juridico)], visita: ['Sin visita', espera], listos: ['Dictaminadas', (x) => (tecnica ? x.tecnico : juridica ? x.juridico : x.tecnico && x.juridico)], todas: ['Todas', () => true] };
  const filas = delAnio.filter((x) => GRUPOS[filtro][1](x) || llave(x) === abierta);   // la que está abierta no desaparece al dictaminarla
  const cerrar = () => { setAbierta(null); setError(''); };
  const abrir = (x) => {
    setError(''); setGuardado(false); setAbierta(llave(x)); setExpediente(null); api(`/solicitudes/${x.id}`).then(setExpediente).catch((e) => setError(e.message));
    const medida = x.visita_conceptos?.find((v) => v.id === x.concepto_id)?.superficie ?? x.superficie;
    setResp(x.respuestas || Object.fromEntries(Object.entries(x.sugeridas || {}).filter(([, v]) => v != null)));
    setF(tecnica ? { puntos: x.tecnico_puntos || Object.fromEntries(x.revision_tecnica.filter((p) => p.auto != null).map((p) => [p.clave, p.auto])), notas: x.tecnico_notas || Object.fromEntries(x.revision_tecnica.filter((p) => p.auto === false).map((p) => [p.clave, p.dato])), sup_factible: x.sup_factible ?? Math.min(x.superficie, medida) }
      : { puntos: x.juridico_puntos || (x.incumplida ? { incumplidas: false } : {}), notas: x.juridico_notas || (x.incumplida ? { incumplidas: 'Tiene un reintegro pendiente' } : {}) });
  };
  const guardar = async (x) => {
    setError('');
    try {
      await api(`/dictamen/${x.id}/${tecnica ? `tecnico/${x.concepto_id}` : 'juridico'}`, { metodo: 'PUT', cuerpo: tecnica ? { ...f, respuestas: resp } : f });
      await cargar(); setGuardado(true);
    } catch (e) { setError(e.message); }
  };
  return (
    <section>
      <div className="fila entre"><h1>Dictaminación</h1><div className="fila">
        <label className="campo en-linea"><span>Programa</span><select value={programa} onChange={(e) => { setPrograma(e.target.value); cerrar(); }}><option value="">Todos</option>{Object.entries(CORTOS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        {anios.length > 1 && <label className="campo en-linea"><span>Ejercicio</span><select value={elegido} onChange={(e) => { setAnio(e.target.value); cerrar(); }}>{anios.map((a) => <option key={a}>{a}</option>)}</select></label>}</div></div>
      <div className="filtros">{Object.entries(GRUPOS).map(([k, [n, cond]]) => <button key={k} className={filtro === k ? 'on' : ''} onClick={() => { setFiltro(k); cerrar(); }}>{n} <b>{delAnio.filter(cond).length}</b></button>)}</div>
      {filas.length === 0 ? <p className="tarjeta nota">No hay expedientes en esta vista.</p> : (
        <div className="tarjeta sin-relleno"><table className="tabla">
          <thead><tr><th>Folio</th><th>Solicitante</th><th>Programa</th><th className="der">Solicitado</th><th>Dictamen técnico</th><th>Dictamen jurídico</th><th /></tr></thead>
          <tbody>{filas.map((x) => [
            <tr key={llave(x)}>
              <td><Link className="mono" to={`/solicitudes/${x.id}`}>{x.folio}</Link></td><td>{x.persona}<br /><span className="gris">{x.municipio} · {x.delegacion_nombre}</span></td><td><span className={`etiqueta ${x.programa}`}>{CORTOS[x.programa]}</span><br /><span className="gris">{x.concepto}</span></td><td className="der">{cantidad(x.superficie, x.programa)}</td>
              <td>{!x.tecnico ? <span className="gris">{espera(x) ? 'Falta la visita' : 'Sin dictamen'}</span> : <><Estado valor={x.tecnico} />{x.puntos != null && <><br /><span className="gris"><b>{x.puntos}</b> puntos</span></>}</>}</td>
              <td>{!x.juridico ? <span className="gris">Sin dictamen</span> : <Estado valor={x.juridico} />}</td>
              <td className="der">{x.lista && <><Estado valor={x.lista} /><br /></>}{(juridica || tecnica) && !(tecnica && espera(x)) && <button className="btn fantasma chico" onClick={() => (abierta === llave(x) ? cerrar() : abrir(x))}>{abierta === llave(x) ? 'Cerrar' : x.lista || (tecnica ? x.tecnico : x.juridico) ? 'Ver dictamen' : 'Dictaminar'}</button>}</td>
            </tr>,
            abierta === llave(x) && <tr key={llave(x) + 'f'}><td colSpan={7} className="panel">
              <Programa clave={x.programa} nombre={x.concepto}><p>{x.convocatoria}</p></Programa>
              <h3>Expediente {x.folio}</h3>
              {expediente ? <details><summary>Datos de la solicitud</summary><DatosSolicitud s={expediente} /></details> : <p className="nota">Cargando…</p>}
              {expediente && <details><summary>Documentos ({expediente.documentos.length})</summary><TablaDocumentos documentos={expediente.documentos} /></details>}
              {tecnica && <Medido x={x} />}
              <h3>{tecnica ? 'Dictamen técnico' : 'Dictamen jurídico'}</h3>
              <p className="gris">Dictamina: {(tecnica ? x.tecnico_por : x.juridico_por) || usuario.nombre}</p>
              <Puntos revision={tecnica ? x.revision_tecnica : x.revision} f={f} setF={(v) => { setGuardado(false); setF(v); }} bloqueado={!!x.lista} />
              {tecnica && x.revision_tecnica.every((p) => f.puntos?.[p.clave]) && <Prioridad {...{ x, f, setF, resp, setResp }} criterios={d.criterios[x.programa] || []} bloqueado={!!x.lista} />}
              <Resultado revision={tecnica ? x.revision_tecnica : x.revision} f={f} textos={tecnica ? ['Factible', 'No factible'] : ['Procedente', 'No procedente']} />
              {(guardado || x.lista) && <p className="dictamen-final" role="status">{tecnica ? x.textos.tecnico : x.textos.juridico}</p>}
              <Error texto={error} />
              {!x.lista && <div className="fila fin"><button className="btn" onClick={() => guardar(x)}>{(tecnica ? x.tecnico : x.juridico) ? 'Corregir dictamen' : 'Emitir dictamen'}</button></div>}
            </td></tr>])}</tbody>
        </table></div>)}
    </section>
  );
}

// Lo que se midió en la visita y lo que calcula el sistema con eso.
function Medido({ x }) {
  const visita = x.visita_conceptos?.find((v) => v.id === x.concepto_id), c = x.calculo;
  return visita ? <div className="calculo">
    <div><b>Visita del {fecha(x.visita_fecha)}</b><br />{medidaTexto(visita)}{x.visita_observaciones && <><br /><span className="gris">{x.visita_observaciones}</span></>}</div>
    {c && <div><b className={c.elegible ? 'cumple' : 'no-cumple'}>{c.elegible ? 'Cumple el mínimo del concepto' : 'No cumple el mínimo del concepto'}</b>
      {c.densidad != null && <><br />{x.params.metodo === 'densidad' ? 'Densidad' : 'Cobertura'} de {c.densidad.toFixed(1)}%, mínimo {c.minimo}%</>}
      {c.monto > 0 && <><br />{c.superficiePagable} ha × {pesos(c.cuota)} = <b>{pesos(c.monto)}</b></>}</div>}
  </div> : null;
}

function Puntos({ revision, f, setF, bloqueado }) {
  const pon = (clave, v) => setF({ ...f, puntos: { ...f.puntos, [clave]: v } }), nota = (clave) => (e) => setF({ ...f, notas: { ...f.notas, [clave]: e.target.value } });
  return (
    <table className="puntos-j"><thead><tr><th>Punto que se revisa</th><th>Cumple</th><th>No cumple</th><th>Observación</th></tr></thead><tbody>{revision.map((p) => (
      <tr key={p.clave}><td>{p.texto}{p.dato && <><br /><span className="gris">{p.dato}</span></>}</td>
        <td><input type="radio" name={p.clave} disabled={bloqueado} aria-label={`Cumple: ${p.texto}`} checked={f.puntos?.[p.clave] === true} onChange={() => pon(p.clave, true)} /></td>
        <td><input type="radio" name={p.clave} disabled={bloqueado} aria-label={`No cumple: ${p.texto}`} checked={f.puntos?.[p.clave] === false} onChange={() => pon(p.clave, false)} /></td>
        <td><input disabled={bloqueado} aria-label={`Observación: ${p.texto}`} value={f.notas?.[p.clave] || ''} onChange={nota(p.clave)} /></td></tr>))}</tbody></table>);
}

function Resultado({ revision, f, textos: [si, no] }) {
  const faltan = revision.filter((p) => typeof f.puntos?.[p.clave] !== 'boolean').length, fallan = revision.filter((p) => f.puntos?.[p.clave] === false).length;
  if (faltan) return <p className="aviso">Falta revisar {faltan} punto{faltan > 1 ? 's' : ''}.</p>;
  return <p className={fallan ? 'error' : 'aviso ok'}>Resultado: <b>{fallan ? no : si}</b></p>;
}

// Superficie factible y tabla de prioridad, con la que el comité ordena las solicitudes factibles.
function Prioridad({ x, f, setF, resp, setResp, criterios, bloqueado }) {
  const medida = x.visita_conceptos?.find((v) => v.id === x.concepto_id)?.superficie ?? x.superficie, tope = Math.min(x.superficie, medida);
  const suma = criterios.reduce((t, c) => t + (c.opciones[resp[c.numero]]?.[1] ?? 0), 0), maximo = criterios.reduce((t, c) => t + Math.max(...c.opciones.map((o) => o[1])), 0);
  return (<>
    {x.programa !== 'PEG' && <Campo etiqueta="Superficie factible (hectáreas)" ayuda={`Hasta ${tope} ha.`}><input className="corto" type="number" min="0.1" step="0.1" max={tope} disabled={bloqueado} value={f.sup_factible} onChange={(e) => setF({ ...f, sup_factible: e.target.value })} /></Campo>}
    <h3>Prioridad de la solicitud</h3>
    <div className="rejilla al-pie">{criterios.map((k) => (
      <Campo key={k.numero} etiqueta={`${k.numero}. ${k.texto}`}><select disabled={bloqueado} value={resp[k.numero] ?? ''} onChange={(e) => setResp({ ...resp, [k.numero]: e.target.value === '' ? undefined : Number(e.target.value) })}>
        <option value="">Elige</option>{k.opciones.map(([t, p], i) => <option key={i} value={i}>{t} · {p} {p === 1 ? 'punto' : 'puntos'}</option>)}</select></Campo>))}</div>
    <p className="ficha">Puntaje: <b>{suma}</b> de {maximo}</p>
  </>);
}
