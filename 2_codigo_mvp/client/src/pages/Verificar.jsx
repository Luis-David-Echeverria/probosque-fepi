import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { DatosAcuse, Error, Expediente } from './comunes.jsx';

// Comprobación pública de un acuse. El código hace el papel del sello: solo lo genera el sistema y deja de coincidir si alguien cambia el acuse.
export default function Verificar() {
  const { codigo } = useParams(); const [params] = useSearchParams(); const ir = useNavigate();
  const [texto, setTexto] = useState(codigo || ''); const [v, setV] = useState(null); const [exp, setExp] = useState(null); const [error, setError] = useState('');
  useEffect(() => {
    setV(null); setError(''); setTexto(codigo || '');
    if (codigo) api('/publico/verificar/' + encodeURIComponent(codigo)).then(setV).catch((x) => setError(x.message));
  }, [codigo]);
  const folio = v?.folio || params.get('folio');
  useEffect(() => { setExp(null); if (folio) api('/publico/folio/' + encodeURIComponent(folio)).then(setExp).catch(() => {}); }, [folio]);
  return (
    <section className="angosto">
      <h1>Verificar un acuse</h1>
      <p className="entrada no-imprimir">Cada paso del trámite deja un acuse con un código. Escríbelo aquí para comprobar que es auténtico y que nadie lo cambió.</p>
      <form className="tarjeta fila no-imprimir" onSubmit={(e) => { e.preventDefault(); ir('/verificar/' + encodeURIComponent(texto.trim().toUpperCase())); }}>
        <label className="campo crece"><span>Código del acuse</span><input value={texto} onChange={(e) => setTexto(e.target.value.toUpperCase())} placeholder="AC-7K4M-2QXD" /></label>
        <button className="btn" disabled={!texto.trim()}>Verificar</button>
      </form>
      <Error texto={error} />
      {v && <article className="tarjeta comprobante">
        <p className={`veredicto ${v.integro ? 'si' : 'no'}`}>{v.integro ? 'Acuse auténtico' : 'Este acuse fue alterado'}</p>
        {!v.integro && <p className="error">El contenido guardado ya no coincide con su sello. No lo tomes como válido y repórtalo a PROBOSQUE.</p>}
        <p className="sub">Acuse de</p><h2>{v.texto}</h2>
        <dl className="datos">
          <div><dt>Folio de la solicitud</dt><dd className="mono">{v.folio}</dd></div><div><dt>Fecha</dt><dd>{fecha(v.fecha, true)}</dd></div>
          <div><dt>Lo emitió</dt><dd>{v.emisor}</dd></div><div><dt>Sello digital</dt><dd className="mono">{v.codigo}</dd></div>
        </dl>
        <DatosAcuse datos={v.datos} />
        <p className="nota">El acuse no lleva nombre, CURP ni datos del predio. El sello se comprueba en esta misma página.</p>
        <div className="fila fin no-imprimir"><button className="btn fantasma" onClick={() => window.print()}>Imprimir acuse</button></div>
      </article>}
      {exp?.acuses?.length > 0 && <div className="tarjeta no-imprimir"><h2>Expediente del folio {exp.folio}</h2><Expediente acuses={exp.acuses} /></div>}
    </section>
  );
}
