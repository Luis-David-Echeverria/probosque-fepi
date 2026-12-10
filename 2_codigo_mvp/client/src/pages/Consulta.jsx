import { useState } from 'react';
import { api, fecha, pesos } from '../api.js';
import { Estado, Error, Expediente, FichaPreregistro } from './comunes.jsx';
const TEXTO = {
  pendiente: 'Faltan documentos. Entrégalos en tu Delegación a más tardar en la fecha límite; después de ese día la solicitud se desecha.',
  completa: 'Tu solicitud tiene todos sus documentos. Sigue la visita técnica y la dictaminación.',
  turnada: 'Tu expediente ya se envió al área que lo va a dictaminar.',
  desechada: 'La solicitud se desechó porque no se completaron los documentos dentro del plazo.',
};
export default function Consulta() {
  const [folio, setFolio] = useState(''); const [r, setR] = useState(null); const [error, setError] = useState('');
  const buscar = async (e) => { e.preventDefault(); setError(''); setR(null); try { const t = folio.trim(); setR(await api((t.startsWith('PRE') ? '/publico/preregistros/' : '/publico/folio/') + encodeURIComponent(t))); } catch (x) { setError(x.message); } };
  return (
    <section className="angosto">
      <h1>Consultar mi solicitud</h1>
      <form className="tarjeta fila" onSubmit={buscar}>
        <label className="campo crece"><span>Folio o clave de pre-registro</span><input value={folio} onChange={(e) => setFolio(e.target.value.toUpperCase())} placeholder="PB2601001" /></label>
        <button className="btn" disabled={!folio.trim()}>Consultar</button>
      </form>
      <Error texto={error} />
      {r && r.clave && <FichaPreregistro r={r} />}
      {r && !r.clave && (
        <div className="tarjeta">
          <div className="fila entre"><h2 className="folio">{r.folio}</h2><Estado valor={r.estado} /></div>
          <p>{TEXTO[r.estado]}</p>
          <dl className="datos"><div><dt>Recibida</dt><dd>{fecha(r.fecha_recepcion, true)}</dd></div>
            {r.estado === 'pendiente' && <div><dt>Fecha límite</dt><dd><b>{fecha(r.fecha_limite, true)}</b></dd></div>}</dl>
          {r.resultado?.length > 0 && <><h3>Resultado publicado</h3><ul className="avisos">{r.resultado.map((x) => <li key={x.concepto}>{x.concepto}: <Estado valor={x.lista} />{x.lista === 'beneficiaria' && <> · apoyo de <b>{pesos(x.monto)}</b></>}</li>)}</ul></>}
          {r.apoyos?.length > 0 && <><h3>Seguimiento del apoyo</h3><ul className="avisos">{r.apoyos.map((x) => <li key={x.concepto}>{x.concepto}: <b>{x.etapa}</b></li>)}</ul></>}
          {r.faltantes.length > 0 && <><h3>Documentos que faltan</h3><ol className="lista-docs">{r.faltantes.map((d) => <li key={d.numero} value={d.numero}>{d.descripcion}</li>)}</ol></>}
          <h3>Acuses de tu trámite</h3><Expediente acuses={r.acuses} />
        </div>
      )}
      <p className="nota">Esta consulta no muestra nombres ni datos del predio.</p>
    </section>
  );
}
