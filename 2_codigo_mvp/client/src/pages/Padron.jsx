import { useEffect, useState } from 'react';
import { api, cantidad, pesos } from '../api.js';
import { Error } from './comunes.jsx';

// Padrón de personas beneficiarias y personas incumplidas.
export default function Padron() {
  const [d, setD] = useState(null), [programa, setPrograma] = useState(''), [error, setError] = useState('');
  const cargar = (id) => api('/padron' + (id ? `?convocatoria=${id}` : '')).then(setD).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!d) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const programas = [...new Set(d.beneficiarias.map((x) => x.programa))], filas = d.beneficiarias.filter((x) => !programa || x.programa === programa);
  const bajar = () => {
    const t = (v) => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;   // un texto que empieza con = se abriría como fórmula en Excel
    const lineas = [['Folio', 'Persona beneficiaria', 'Núcleo agrario', 'Programa', 'Concepto', 'Municipio', 'Delegación', 'Superficie (ha)', 'Apoyo', 'Pagado', 'Contrato', 'Situación'],
      ...filas.map((x) => [x.folio, x.persona, x.nucleo, x.programa, x.concepto, x.municipio, x.delegacion, x.superficie, x.monto, x.pagado, x.contrato, x.situacion])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lineas.map((l) => l.map(t).join(',')).join('\r\n')], { type: 'text/csv' }));
    a.download = `Padron_${d.convocatoria.ejercicio}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  const Persona = ({ x }) => <td>{x.persona}{x.nucleo && <><br /><span className="gris">{x.nucleo}</span></>}</td>;
  return (
    <section>
      <div className="fila entre"><h1>Padrón de personas beneficiarias</h1>
        <label className="campo en-linea"><span>Ejercicio</span><select value={d.convocatoria.id} onChange={(e) => { setPrograma(''); cargar(e.target.value); }}>{d.convocatorias.map((c) => <option key={c.id} value={c.id}>{c.ejercicio}</option>)}</select></label></div>
      <div className="fila entre"><div className="filtros">{['', ...programas].map((p) => <button key={p} className={programa === p ? 'on' : ''} onClick={() => setPrograma(p)}>{p || 'Todos'} <b>{d.beneficiarias.filter((x) => !p || x.programa === p).length}</b></button>)}</div>
        <button className="btn fantasma chico no-imprimir" disabled={!filas.length} onClick={bajar}>Descargar para Excel</button></div>
      {filas.length === 0 ? <p className="tarjeta nota">Todavía no hay personas beneficiarias en este ejercicio.</p> : <div className="tarjeta sin-relleno"><table className="tabla">
        <thead><tr><th>Folio</th><th>Persona beneficiaria</th><th>Concepto</th><th>Municipio</th><th className="der">Aprobado</th><th className="der">Apoyo</th><th className="der">Pagado</th><th>Etapa</th></tr></thead>
        <tbody>{filas.map((x) => <tr key={x.id}><td className="mono">{x.folio}</td><Persona x={x} /><td>{x.concepto}</td><td>{x.municipio}<br /><span className="gris">{x.delegacion}</span></td><td className="der">{cantidad(x.superficie, x.programa)}</td><td className="der">{pesos(x.monto)}</td><td className="der">{pesos(x.pagado)}</td><td>{x.situacion}</td></tr>)}</tbody></table></div>}
      <h2>Personas incumplidas</h2>
      {d.incumplidas.length === 0 ? <p className="tarjeta nota">No hay reintegros pendientes.</p> : <div className="tarjeta sin-relleno"><table className="tabla">
        <thead><tr><th>Folio</th><th>Persona</th><th>Concepto</th><th>Causa</th><th>Acuerdo</th><th className="der">Por reintegrar</th></tr></thead>
        <tbody>{d.incumplidas.map((x) => <tr key={x.id}><td className="mono">{x.folio}</td><Persona x={x} /><td>{x.concepto}</td><td>{x.causa}</td><td>{x.acuerdo}</td><td className="der">{pesos(x.por_reintegrar)}</td></tr>)}</tbody></table></div>}
    </section>
  );
}
