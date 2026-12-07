import { useEffect, useState } from 'react';
import { api, fecha } from '../api.js';
import { Campo, Error } from './comunes.jsx';
export default function Configuracion() {
  const [c, setC] = useState(null); const [error, setError] = useState(''); const [ok, setOk] = useState(''); const [dia, setDia] = useState({ fecha: '', motivo: '' });
  const cargar = () => api('/convocatoria').then(setC).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!c) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const pon = (campo) => (e) => setC({ ...c, [campo]: e.target.value });
  const ponK = (id, campo, v) => setC({ ...c, conceptos: c.conceptos.map((k) => k.id === id ? { ...k, [campo]: v } : k) });
  const guardar = async (cambios = {}) => { setError(''); setOk(''); try { await api('/convocatoria', { metodo: 'PUT', cuerpo: { ...c, ...cambios } }); await cargar(); setOk('Cambios guardados.'); } catch (x) { setError(x.message); } };
  return (
    <section>
      <div className="fila entre"><h1>Convocatoria {c.ejercicio}</h1><span className={`estado ${c.estado === 'publicada' ? 'completa' : 'pendiente'}`}>{c.estado === 'publicada' ? 'Publicada' : 'Borrador'}</span></div>
      <Error texto={error} />{ok && <p className="aviso ok">{ok}</p>}
      <div className="tarjeta">
        <h2>Fechas y plazos</h2>
        <div className="rejilla">
          <Campo etiqueta="Nombre" ancho="doble"><input value={c.nombre} onChange={pon('nombre')} /></Campo>
          <Campo etiqueta="Inicio de recepción"><input type="date" value={c.inicio} onChange={pon('inicio')} /></Campo>
          <Campo etiqueta="Cierre"><input type="date" value={c.cierre} onChange={pon('cierre')} /></Campo>
          <Campo etiqueta="Días hábiles para completar"><input type="number" min="1" max="30" value={c.plazo_dias} onChange={pon('plazo_dias')} /></Campo>
          <Campo etiqueta="Fecha simulada (demostración)" ayuda="Vacía, el sistema usa la fecha real."><input type="date" value={c.fecha_simulada || ''} onChange={pon('fecha_simulada')} /></Campo>
        </div>
        <div className="fila fin"><button className="btn fantasma" onClick={() => guardar({ estado: c.estado === 'publicada' ? 'borrador' : 'publicada' })}>{c.estado === 'publicada' ? 'Pasar a borrador' : 'Publicar convocatoria'}</button>
          <button className="btn" onClick={() => guardar()}>Guardar</button></div>
      </div>
      <div className="tarjeta">
        <h2>Conceptos, montos y superficies</h2>
        <table className="tabla"><thead><tr><th>Abierto</th><th>Concepto</th><th>Monto por ha</th><th>Sup. mínima</th><th>Sup. máxima</th><th>Fuente</th></tr></thead>
          <tbody>{c.conceptos.map((k) => (
            <tr key={k.id}><td><input type="checkbox" aria-label={`Abrir ${k.nombre}`} checked={k.abierto} onChange={(e) => ponK(k.id, 'abierto', e.target.checked)} /></td><td>{k.nombre}</td>
              {['monto', 'sup_min', 'sup_max'].map((campo) => <td key={campo}><input className="corto" type="number" aria-label={campo} value={k[campo] ?? ''} onChange={(e) => ponK(k.id, campo, e.target.value)} /></td>)}
              <td className="gris">{k.params?.fuente}</td></tr>))}</tbody></table>
        <div className="fila fin"><button className="btn" onClick={() => guardar()}>Guardar conceptos</button></div>
      </div>
      <div className="dos">
        <div className="tarjeta">
          <h2>Días inhábiles</h2>
          <ul className="avisos">{c.inhabiles.map((d) => <li key={d.id} className="fila entre"><span><b>{fecha(d.fecha, true)}</b> · {d.motivo}</span>
            <button className="btn fantasma chico" onClick={async () => { await api(`/convocatoria/inhabiles/${d.id}`, { metodo: 'DELETE' }); cargar(); }}>Quitar</button></li>)}</ul>
          <form className="fila" onSubmit={async (e) => { e.preventDefault(); try { await api('/convocatoria/inhabiles', { metodo: 'POST', cuerpo: dia }); setDia({ fecha: '', motivo: '' }); cargar(); } catch (x) { setError(x.message); } }}>
            <Campo etiqueta="Fecha"><input type="date" value={dia.fecha} onChange={(e) => setDia({ ...dia, fecha: e.target.value })} required /></Campo>
            <Campo etiqueta="Motivo" ancho="crece"><input value={dia.motivo} onChange={(e) => setDia({ ...dia, motivo: e.target.value })} /></Campo>
            <button className="btn">Agregar</button></form>
          <p className="nota">Los días inhábiles no cuentan para el plazo de las solicitudes que se reciban a partir de ahora.</p>
        </div>
        <div className="tarjeta">
          <h2>Documentos del formato</h2>
          <ol className="lista-docs">{c.requisitos.map((r) => <li key={r.id} value={r.numero}>{r.descripcion}<small> · {regla(r.regla)}</small></li>)}</ol>
        </div>
      </div>
    </section>
  );
}
function regla(g) {
  if (g.siempre) return 'todas las solicitudes';
  if (g.tipos) return g.tipos.includes('nucleo_agrario') ? 'ejidos y comunidades' : 'personas jurídicas colectivas';
  if (g.representante) return 'cuando gestiona un representante';
  if (g.conceptos) return 'conceptos ' + g.conceptos.join(', ');
  return `${g.programa}${g.certificado ? ' con predio certificado' : ''}`;
}
