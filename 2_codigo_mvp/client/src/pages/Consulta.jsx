import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, fecha, pesos } from '../api.js';
import { Acuses, Adjuntar, Campo, Error, Estado, FichaPreregistro, Programa } from './comunes.jsx';

const ESTADO_PASO = { aprobado: 'Aprobado', rechazado: 'No aprobado', espera: 'Lista de espera', pendiente: 'Pendiente' };

// Consulta pública por folio: los pasos del trámite con su fecha, los avisos y los acuses. Sin datos personales ni quién dictaminó.
export default function Consulta() {
  const [params, setParams] = useSearchParams(), pedido = params.get('folio') || '';
  const [folio, setFolio] = useState(pedido), [r, setR] = useState(null), [ok, setOk] = useState(''), [error, setError] = useState('');
  const traer = async (t) => { setError(''); try { setR(await api((t.startsWith('PRE') ? '/publico/preregistros/' : '/publico/folio/') + encodeURIComponent(t))); } catch (x) { setR(null); setError(x.message); } };
  useEffect(() => { setFolio(pedido); setR(null); setOk(''); if (pedido) traer(pedido); }, [pedido]);
  return (
    <section className="angosto">
      <h1>Consultar mi solicitud</h1>
      <form className="tarjeta fila" onSubmit={(e) => { e.preventDefault(); const t = folio.trim(); if (t === pedido) traer(t); else setParams({ folio: t }); }}>
        <label className="campo crece"><span>Folio o clave de pre-registro</span><input value={folio} onChange={(e) => setFolio(e.target.value.toUpperCase())} placeholder="PB2601001" /></label>
        <button className="btn al-campo" disabled={!folio.trim()}>Consultar</button>
      </form>
      <Error texto={error} />
      {ok && <p className="aviso ok" role="status">{ok}</p>}
      {r?.clave && <FichaPreregistro r={r} />}
      {r && !r.clave && <>
        <Programa clave={r.programa} nombre={r.programa_nombre}><p>{r.convocatoria}</p></Programa>
        <div className={`tarjeta con-borde ${r.programa}`}>
          <h2 className="folio">{r.folio}</h2>
          <ol className="pasos">{r.pasos.map((p) => <li key={p.texto} className={p.estado}><div><b>{p.texto}</b><br /><span className="gris">{p.fecha ? fecha(p.fecha) : 'Pendiente'}</span></div>{p.fecha && ESTADO_PASO[p.estado] && <span className={`estado ${{ aprobado: 'factible', rechazado: 'no_factible', espera: 'espera' }[p.estado]}`}>{ESTADO_PASO[p.estado]}</span>}</li>)}</ol>
          {r.resultado.length > 0 && <><h3>Resolución</h3><ul className="avisos">{r.resultado.map((x) => <li key={x.concepto}>{x.concepto}: <Estado valor={x.lista} />{x.lista === 'beneficiaria' && x.monto > 0 && <> · apoyo de <b>{pesos(x.monto)}</b></>}{x.motivo && <><br /><span className="gris">{x.motivo}</span></>}</li>)}</ul></>}
        </div>
        {r.estado === 'pendiente' && r.faltantes.length > 0 && <Corregir r={r} alTerminar={async () => { await traer(r.folio); setOk('Documento recibido.'); }} />}
        {r.avisos.length > 0 && <div className="tarjeta"><h2>Avisos</h2><ul className="avisos">{r.avisos.map((a, i) => <li key={i}><b>{fecha(a.fecha)}</b><br />{a.texto}</li>)}</ul></div>}
        <div className="tarjeta"><h2>Acuses</h2><Acuses acuses={r.acuses} /></div>
      </>}
    </section>
  );
}

// Corregir en línea un documento que faltó o no fue válido. Como el folio es público, se confirma que quien lo hace es la persona solicitante.
function Corregir({ r, alTerminar }) {
  const [clave, setClave] = useState('');
  return (
    <div className="tarjeta">
      <h2>Documentos por corregir</h2>
      <p>Entrégalos a más tardar el <b>{fecha(r.fecha_limite, true)}</b>.</p>
      <Campo etiqueta="Tu clave de pre-registro o CURP"><input value={clave} maxLength={18} onChange={(e) => setClave(e.target.value.toUpperCase())} /></Campo>
      <ul className="docs">{r.faltantes.map((d) => <li key={d.numero}><div className="doc"><span className="num">{d.numero % 100}</span><span>{d.descripcion}{d.motivo && <><br /><span className="no-cumple">{d.motivo}</span></>}</span></div>
        <div className="doc-archivo">{clave.trim().length > 8 && <Adjuntar ruta="/publico/archivos" para={d.descripcion} alSubir={async (a) => { await api(`/publico/folio/${r.folio}/documentos`, { metodo: 'POST', cuerpo: { clave, numero: d.numero, archivo: a.id } }); await alTerminar(); }} />}</div></li>)}</ul>
    </div>);
}
