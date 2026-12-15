import { useEffect, useState } from 'react';
import { api, fecha } from '../api.js';
import { Campo, Error, Estado } from './comunes.jsx';

// Alta, publicación y cierre de la convocatoria de cada ejercicio, con sus programas, conceptos, fechas y formatos.
export default function Configuracion() {
  const [lista, setLista] = useState([]), [c, setC] = useState(null), [nueva, setNueva] = useState(null), [programas, setProgramas] = useState([]);
  const [error, setError] = useState(''), [ok, setOk] = useState(''), [dia, setDia] = useState({ fecha: '', motivo: '' });
  const cargar = async (id) => { try { setLista(await api('/convocatorias')); const r = await api('/convocatoria' + (id ? `?id=${id}` : '')); setC({ ...r, documentos: (r.documentos || []).join('\n') }); } catch (x) { setError(x.message); } };
  useEffect(() => { cargar(); api('/catalogos').then((x) => setProgramas(x.programas.filter((p) => p.en_mvp))).catch(() => {}); }, []);
  if (!c) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const pon = (campo) => (e) => setC({ ...c, [campo]: e.target.value }), limpiar = () => { setError(''); setOk(''); };
  const ponK = (id, campo, v) => setC({ ...c, conceptos: c.conceptos.map((k) => (k.id === id ? { ...k, [campo]: v } : k)) });
  const guardar = async (cambios = {}, mensaje = 'Cambios guardados.') => { limpiar(); try { await api('/convocatoria', { metodo: 'PUT', cuerpo: { ...c, ...cambios } }); await cargar(c.id); setOk(mensaje); } catch (x) { setError(x.message); } window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const abrirNueva = () => { limpiar(); const e = Math.max(...lista.map((x) => x.ejercicio)) + 1; setNueva({ ejercicio: e, nombre: `Convocatoria ${e} de los programas de apoyo forestal`, inicio: '', cierre: '', programas: programas.map((p) => p.clave), documentos: '' }); };
  const crear = async (e) => { e.preventDefault(); limpiar(); try { const r = await api('/convocatorias', { metodo: 'POST', cuerpo: nueva }); setNueva(null); await cargar(r.id); setOk(`La convocatoria ${r.ejercicio} quedó en borrador.`); } catch (x) { setError(x.message); } };
  const ponN = (campo) => (e) => setNueva({ ...nueva, [campo]: e.target.value });
  return (
    <section>
      <div className="fila entre"><h1>Convocatorias</h1>{!nueva && <button className="btn" onClick={abrirNueva}>Crear convocatoria</button>}</div>
      <Error texto={error} />{ok && <p className="aviso ok">{ok}</p>}
      {nueva ? <form className="tarjeta" onSubmit={crear}>
        <h2>Nueva convocatoria</h2>
        <div className="rejilla">
          <Campo etiqueta="Ejercicio"><input type="number" min="2024" max="2100" value={nueva.ejercicio} onChange={ponN('ejercicio')} required /></Campo>
          <Campo etiqueta="Nombre" ancho="doble"><input value={nueva.nombre} onChange={ponN('nombre')} required /></Campo>
          <Campo etiqueta="Inicio de recepción"><input type="date" value={nueva.inicio} onChange={ponN('inicio')} required /></Campo>
          <Campo etiqueta="Cierre de recepción"><input type="date" value={nueva.cierre} onChange={ponN('cierre')} required /></Campo>
        </div>
        <h3>Programas que abre</h3>
        {programas.map((p) => <label className="marca-linea" key={p.clave}><input type="checkbox" checked={nueva.programas.includes(p.clave)} onChange={(e) => setNueva({ ...nueva, programas: e.target.checked ? [...nueva.programas, p.clave] : nueva.programas.filter((x) => x !== p.clave) })} /> {p.nombre}</label>)}
        <Campo etiqueta="Convocatoria, reglas de operación y formatos" ayuda="Un documento por renglón."><textarea rows="4" value={nueva.documentos} onChange={ponN('documentos')} /></Campo>
        <div className="fila fin"><button type="button" className="btn fantasma" onClick={() => setNueva(null)}>Cancelar</button><button className="btn">Crear en borrador</button></div>
      </form> : <>
        <div className="filtros">{lista.map((x) => <button key={x.id} className={x.id === c.id ? 'on' : ''} onClick={() => { limpiar(); cargar(x.id); }}>{x.ejercicio} <b>{x.solicitudes}</b></button>)}</div>
        <div className="tarjeta">
          <h2>Convocatoria {c.ejercicio} <Estado valor={c.estado} /></h2>
          <div className="rejilla">
            <Campo etiqueta="Nombre" ancho="doble"><input value={c.nombre} onChange={pon('nombre')} /></Campo>
            <Campo etiqueta="Inicio de recepción"><input type="date" value={c.inicio} onChange={pon('inicio')} /></Campo>
            <Campo etiqueta="Cierre de recepción"><input type="date" value={c.cierre} onChange={pon('cierre')} /></Campo>
            <Campo etiqueta="Días hábiles para completar"><input type="number" min="1" max="30" value={c.plazo_dias} onChange={pon('plazo_dias')} /></Campo>
            <Campo etiqueta="Fecha de trabajo" ayuda="Vacía, el sistema usa la fecha real."><input type="date" value={c.fecha_simulada || ''} onChange={pon('fecha_simulada')} /></Campo>
          </div>
          <Campo etiqueta="Convocatoria, reglas de operación y formatos" ayuda="Un documento por renglón."><textarea rows="5" value={c.documentos} onChange={pon('documentos')} /></Campo>
          <div className="fila fin">
            {c.estado === 'publicada' && <button className="btn fantasma" onClick={() => guardar({ estado: 'borrador' }, 'La convocatoria volvió a borrador.')}>Pasar a borrador</button>}
            {c.estado === 'publicada' && <button className="btn fantasma" onClick={() => guardar({ estado: 'cerrada' }, 'La recepción quedó cerrada.')}>Cerrar la recepción</button>}
            {c.estado !== 'publicada' && <button className="btn fantasma" onClick={() => guardar({ estado: 'publicada' }, 'La convocatoria quedó publicada.')}>{c.estado === 'cerrada' ? 'Reabrir la recepción' : 'Publicar convocatoria'}</button>}
            <button className="btn" onClick={() => guardar()}>Guardar</button></div>
        </div>
        <div className="tarjeta">
          <h2>Programas y conceptos</h2>
          <table className="tabla"><thead><tr><th>Abierto</th><th>Programa</th><th>Concepto</th><th>Monto</th><th>Sup. mínima (ha)</th><th>Sup. máxima (ha)</th></tr></thead>
            <tbody>{c.conceptos.map((k) => (
              <tr key={k.id}><td><input type="checkbox" aria-label={`Abrir ${k.nombre}`} checked={k.abierto} onChange={(e) => ponK(k.id, 'abierto', e.target.checked)} /></td><td>{k.programa_nombre}</td><td>{k.nombre}</td>
                {[['monto', 'Monto'], ['sup_min', 'Superficie mínima'], ['sup_max', 'Superficie máxima']].map(([campo, n]) => <td key={campo}>{k.params?.unidad && campo !== 'monto' ? '—' : <input className="corto" type="number" aria-label={`${n} de ${k.nombre}`} value={k[campo] ?? ''} onChange={(e) => ponK(k.id, campo, e.target.value)} />}</td>)}</tr>))}</tbody></table>
          <div className="fila fin"><button className="btn" onClick={() => guardar()}>Guardar conceptos</button></div>
        </div>
        <div className="dos">
          <div className="tarjeta">
            <h2>Días inhábiles</h2>
            <ul className="avisos">{c.inhabiles.map((d) => <li key={d.id} className="fila entre"><span><b>{fecha(d.fecha, true)}</b>{d.motivo ? ` · ${d.motivo}` : ''}</span>
              <button className="btn fantasma chico" onClick={async () => { await api(`/convocatoria/inhabiles/${d.id}`, { metodo: 'DELETE' }); cargar(c.id); }}>Quitar</button></li>)}</ul>
            <form className="fila" onSubmit={async (e) => { e.preventDefault(); try { await api('/convocatoria/inhabiles', { metodo: 'POST', cuerpo: { ...dia, id: c.id } }); setDia({ fecha: '', motivo: '' }); cargar(c.id); } catch (x) { setError(x.message); } }}>
              <Campo etiqueta="Fecha"><input type="date" value={dia.fecha} onChange={(e) => setDia({ ...dia, fecha: e.target.value })} required /></Campo>
              <Campo etiqueta="Motivo" ancho="crece"><input value={dia.motivo} onChange={(e) => setDia({ ...dia, motivo: e.target.value })} /></Campo>
              <button className="btn al-campo">Agregar</button></form>
          </div>
          <div className="tarjeta">
            <h2>Documentos que se piden</h2>
            {[[(r) => r.numero < 100, 'Solicitud Única'], [(r) => r.numero > 100, 'Guardabosques']].map(([cond, t]) => c.requisitos.some(cond) && <div key={t}><h3>{t}</h3>
              <ol className="lista-docs">{c.requisitos.filter(cond).map((r) => <li key={r.id} value={r.numero % 100}>{r.descripcion}</li>)}</ol></div>)}
          </div>
        </div>
      </>}
    </section>
  );
}
