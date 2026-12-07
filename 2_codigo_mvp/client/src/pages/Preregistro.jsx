import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { Campo, Documentos, Error, FichaPreregistro } from './comunes.jsx';

// Pre-registro en línea: la persona llena su Solicitud Única antes de ir a la Delegación (HU-58).
// Sigue el orden del formato FO-PB-501A: I persona solicitante, II predio, III programas, IV documentos.
export default function Preregistro() {
  const [c, setC] = useState(null);
  const [f, setF] = useState({ tipo: 'propietario', nombre: '', curp: '', representante: false, predio: '', municipio_id: '', localidad: '', certificado: false,
    refrendo: false, refrendo_folio: '', doc_legal_vigente: false });
  const [sel, setSel] = useState({});            // concepto id → superficie
  const [docs, setDocs] = useState([]); const [listos, setListos] = useState(new Set());
  const [error, setError] = useState(''); const [enviando, setEnviando] = useState(false); const [hecho, setHecho] = useState(null);
  useEffect(() => { api('/publico/convocatoria').then(setC).catch((x) => setError(x.message)); }, []);
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const ids = useMemo(() => Object.keys(sel).map(Number), [sel]);
  const elegidos = c?.conceptos ? c.conceptos.filter((k) => ids.includes(k.id)) : [];
  const admiteRefrendo = elegidos.length > 0 && elegidos.every((k) => k.refrendo);
  useEffect(() => {
    if (!ids.length) return setDocs([]);
    api('/publico/requisitos', { metodo: 'POST', cuerpo: { conceptos: ids, tipo: f.tipo, representante: f.representante, certificado: f.certificado,
      refrendo: f.refrendo && admiteRefrendo, docLegalVigente: f.doc_legal_vigente } }).then(setDocs).catch(() => {});
  }, [ids, f.tipo, f.representante, f.certificado, f.refrendo, f.doc_legal_vigente, admiteRefrendo]);

  if (!c) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  if (hecho) return (
    <section className="angosto">
      <h1>Tu pre-registro quedó guardado</h1>
      <FichaPreregistro r={hecho} />
      <div className="fila fin no-imprimir"><button className="btn fantasma" onClick={() => window.print()}>Imprimir</button><Link className="btn" to="/">Volver a la convocatoria</Link></div>
    </section>
  );
  const abierta = c.publicada && c.hoy >= c.inicio && c.hoy <= c.cierre;
  if (!abierta) return <section className="angosto"><h1>Solicitud en línea</h1><p className="tarjeta">Por ahora no hay una convocatoria con recepción abierta.</p></section>;

  const municipio = c.municipios.find((m) => String(m.id) === String(f.municipio_id));
  const delegacion = municipio && c.delegaciones.find((d) => d.clave === municipio.delegacion);
  const fuera = (k) => sel[k.id] !== '' && ((k.sup_min != null && Number(sel[k.id]) < k.sup_min) || (k.sup_max != null && Number(sel[k.id]) > k.sup_max));
  const marcar = (n, v) => { const s = new Set(listos); v ? s.add(n) : s.delete(n); setListos(s); };
  const alternar = (k) => { const s = { ...sel }; if (k.id in s) delete s[k.id]; else s[k.id] = ''; setSel(s); };
  const porPrograma = c.conceptos.reduce((a, k) => ({ ...a, [k.programa_nombre]: [...(a[k.programa_nombre] || []), k] }), {});
  const faltan = docs.filter((d) => !listos.has(d.numero)).length;

  const guardar = async (e) => {
    e.preventDefault(); setError(''); setEnviando(true);
    try {
      setHecho(await api('/publico/preregistros', { metodo: 'POST', cuerpo: { ...f, municipio_id: Number(f.municipio_id), refrendo_folio: f.refrendo && admiteRefrendo ? f.refrendo_folio : '',
        conceptos: ids.map((id) => ({ id, superficie: sel[id] })), listos: docs.filter((d) => listos.has(d.numero)).map((d) => d.numero) } }));
      window.scrollTo({ top: 0 });
    } catch (x) { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); } finally { setEnviando(false); }
  };

  return (
    <form onSubmit={guardar}>
      <h1>Solicitud en línea</h1>
      <p className="entrada">Llena aquí tu Solicitud Única antes de ir a la Delegación. Te decimos al momento qué oficina te toca y qué documentos necesitas, y en ventanilla solo cotejan tus originales.</p>
      <Error texto={error} />
      <div className="tarjeta">
        <h2><span className="paso">I</span> Persona solicitante</h2>
        <div className="rejilla">
          <Campo etiqueta="Soy"><select value={f.tipo} onChange={pon('tipo')}>{c.tipos.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
          <Campo etiqueta="CURP" ayuda="De la persona física o de quien representa."><input value={f.curp} maxLength={18} onChange={(e) => setF({ ...f, curp: e.target.value.toUpperCase() })} /></Campo>
          <Campo etiqueta="Nombre o denominación" ancho="doble"><input value={f.nombre} onChange={pon('nombre')} required /></Campo>
        </div>
        <label className="marca-linea"><input type="checkbox" checked={f.representante} onChange={pon('representante')} /> Gestiona un representante legal</label>
      </div>
      <div className="tarjeta">
        <h2><span className="paso">II</span> Predio</h2>
        <div className="rejilla">
          <Campo etiqueta="Nombre del predio" ancho="doble"><input value={f.predio} onChange={pon('predio')} required /></Campo>
          <Campo etiqueta="Municipio"><select value={f.municipio_id} onChange={pon('municipio_id')} required><option value="">Elige un municipio</option>{c.municipios.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select></Campo>
          <Campo etiqueta="Localidad"><input value={f.localidad} onChange={pon('localidad')} /></Campo>
        </div>
        {delegacion && <p className="aviso ok">Te corresponde la Delegación Regional Forestal <b>{delegacion.nombre}</b>: {delegacion.direccion}.</p>}
        <label className="marca-linea"><input type="checkbox" checked={f.certificado} onChange={pon('certificado')} /> El predio tiene certificado de manejo forestal</label>
      </div>
      <div className="tarjeta">
        <h2><span className="paso">III</span> Programas y conceptos</h2>
        {Object.entries(porPrograma).map(([prog, ks]) => (
          <fieldset key={prog}><legend>{prog}</legend>
            {ks.map((k) => (
              <div className="concepto" key={k.id}>
                <label className="marca-linea"><input type="checkbox" checked={k.id in sel} onChange={() => alternar(k)} /> {k.nombre}</label>
                {k.id in sel && <label className="sup">Superficie <input type="number" min="0.1" step="0.1" required value={sel[k.id]} onChange={(e) => setSel({ ...sel, [k.id]: e.target.value })} /> ha</label>}
                {k.id in sel && fuera(k) && <p className="error">Este concepto apoya de {k.sup_min ?? '—'} a {k.sup_max ?? '—'} hectáreas.</p>}
              </div>))}
          </fieldset>))}
        {admiteRefrendo && <div className="refrendo">
          <label className="marca-linea"><input type="checkbox" checked={f.refrendo} onChange={pon('refrendo')} /> Es refrendo o mantenimiento de un ejercicio anterior</label>
          {f.refrendo && <div className="rejilla">
            <Campo etiqueta="Folio anterior"><input value={f.refrendo_folio} onChange={(e) => setF({ ...f, refrendo_folio: e.target.value.toUpperCase() })} placeholder="PB2501007" required /></Campo>
            <label className="marca-linea"><input type="checkbox" checked={f.doc_legal_vigente} onChange={pon('doc_legal_vigente')} /> Mi documentación legal ya está en PROBOSQUE y tiene tres años o menos</label>
          </div>}
        </div>}
      </div>
      <div className="tarjeta">
        <h2><span className="paso">IV</span> Documentos que ya tengo</h2>
        {docs.length === 0 ? <p className="nota">Elige al menos un concepto para ver los documentos que te corresponden.</p> : <>
          <Documentos docs={docs} marcados={listos} alCambiar={marcar} verbo="listos" />
          <p className={faltan ? 'aviso' : 'aviso ok'}>{faltan
            ? `Te falta reunir ${faltan} documento${faltan > 1 ? 's' : ''}. Puedes guardar tu pre-registro y llevarlos a la Delegación antes del ${fecha(c.cierre)}.`
            : 'Tienes todos los documentos. Llévalos en original a la Delegación.'}</p></>}
      </div>
      <div className="fila fin"><Link className="btn fantasma" to="/">Cancelar</Link>
        <button className="btn" disabled={enviando || !ids.length || elegidos.some(fuera)}>{enviando ? 'Guardando…' : 'Guardar pre-registro'}</button></div>
    </form>
  );
}
