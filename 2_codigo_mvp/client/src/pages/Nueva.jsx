import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { Campo, Documentos, Error } from './comunes.jsx';

// Captura en el orden del formato FO-PB-501A: I persona solicitante, II predio, III programas, IV documentos.
export default function Nueva({ usuario }) {
  const ir = useNavigate();
  const [cat, setCat] = useState(null);
  const [f, setF] = useState({ fecha_recepcion: '', tipo: 'propietario', nombre: '', curp: '', representante: false, persona_id: null,
    predio: '', municipio_id: '', localidad: '', certificado: false, refrendo: false, refrendo_folio: '', doc_legal_vigente: false });
  const [sel, setSel] = useState({});            // concepto id → superficie
  const [docs, setDocs] = useState([]); const [marcados, setMarcados] = useState(new Set());
  const [clavePre, setClavePre] = useState(''); const [pre, setPre] = useState(null);
  const [sugeridas, setSugeridas] = useState([]); const [error, setError] = useState(''); const [enviando, setEnviando] = useState(false);
  useEffect(() => { api('/catalogos').then((c) => { setCat(c); setF((x) => ({ ...x, fecha_recepcion: c.hoy })); }).catch((x) => setError(x.message)); }, []);
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const ids = useMemo(() => Object.keys(sel).map(Number), [sel]);
  const elegidos = cat ? cat.conceptos.filter((k) => ids.includes(k.id)) : [];
  const admiteRefrendo = elegidos.length > 0 && elegidos.every((k) => k.refrendo);

  useEffect(() => {
    if (!ids.length) return setDocs([]);
    api('/publico/requisitos', { metodo: 'POST', cuerpo: { conceptos: ids, tipo: f.tipo, representante: f.representante, certificado: f.certificado,
      refrendo: f.refrendo && admiteRefrendo, docLegalVigente: f.doc_legal_vigente } }).then(setDocs).catch(() => {});
  }, [ids, f.tipo, f.representante, f.certificado, f.refrendo, f.doc_legal_vigente, admiteRefrendo]);
  useEffect(() => {   // HU-18: proponer personas ya registradas
    const q = f.curp.length >= 5 ? f.curp : f.nombre;
    if (f.persona_id || q.trim().length < 5) return setSugeridas([]);
    const t = setTimeout(() => api('/personas?q=' + encodeURIComponent(q)).then(setSugeridas).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [f.curp, f.nombre, f.persona_id]);

  if (!cat) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const municipio = cat.municipios.find((m) => String(m.id) === String(f.municipio_id));
  const ajeno = municipio && municipio.delegacion !== usuario.delegacion;
  const faltan = docs.filter((d) => !marcados.has(d.numero));
  const marcar = (n, v) => { const s = new Set(marcados); v ? s.add(n) : s.delete(n); setMarcados(s); };
  const alternar = (k) => { const s = { ...sel }; if (k.id in s) delete s[k.id]; else s[k.id] = ''; setSel(s); };
  const porPrograma = cat.conceptos.reduce((a, k) => ({ ...a, [k.programa_nombre]: [...(a[k.programa_nombre] || []), k] }), {});

  const cargarPre = async () => {   // HU-59: trae lo que la persona ya capturó en línea
    setError('');
    try {
      const p = await api('/preregistros/' + encodeURIComponent(clavePre.trim()));
      setF((x) => ({ ...x, tipo: p.tipo, nombre: p.nombre, curp: p.curp || '', representante: p.representante, persona_id: null, predio: p.predio, municipio_id: String(p.municipio_id),
        localidad: p.localidad || '', certificado: p.certificado, refrendo: !!p.refrendo_folio, refrendo_folio: p.refrendo_folio || '', doc_legal_vigente: p.doc_legal_vigente }));
      setSel(Object.fromEntries(p.conceptos.map((k) => [k.id, String(k.superficie)]))); setMarcados(new Set()); setPre(p);
    } catch (x) { setPre(null); setError(x.message); }
  };
  const guardar = async (e) => {
    e.preventDefault(); setError(''); setEnviando(true);
    try {
      const s = await api('/solicitudes', { metodo: 'POST', cuerpo: { ...f, preregistro: pre?.clave, municipio_id: Number(f.municipio_id), refrendo_folio: f.refrendo && admiteRefrendo ? f.refrendo_folio : '',
        conceptos: ids.map((id) => ({ id, superficie: sel[id] })), entregados: docs.filter((d) => marcados.has(d.numero)).map((d) => d.numero) } });
      ir(`/solicitudes/${s.id}?nuevo=1`);
    } catch (x) { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); } finally { setEnviando(false); }
  };

  return (
    <form onSubmit={guardar}>
      <h1>Nueva solicitud</h1>
      <Error texto={error} />
      <div className="tarjeta">
        <div className="fila">
          <label className="campo crece"><span>Clave de pre-registro en línea</span><input value={clavePre} onChange={(e) => setClavePre(e.target.value.toUpperCase())} placeholder="PRE-7K4M2Q" /></label>
          <button type="button" className="btn fantasma" disabled={!clavePre.trim()} onClick={cargarPre}>Traer datos</button>
        </div>
        {pre ? <p className="aviso ok">Se cargó el pre-registro {pre.clave}, hecho el {fecha(pre.creado)}. Revisa los datos contra los originales y marca los documentos que entrega.</p>
          : <p className="nota">Si la persona llenó su solicitud en línea, con su clave no hay que capturarla de nuevo.</p>}
      </div>
      <div className="tarjeta">
        <h2><span className="paso">I</span> Persona solicitante</h2>
        <div className="rejilla">
          <Campo etiqueta="Tipo de persona"><select value={f.tipo} onChange={pon('tipo')}>{cat.tipos.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
          <Campo etiqueta="CURP" ayuda="De la persona física o de quien representa."><input value={f.curp} maxLength={18} onChange={(e) => setF({ ...f, curp: e.target.value.toUpperCase(), persona_id: null })} /></Campo>
          <Campo etiqueta="Nombre o denominación" ancho="doble"><input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value, persona_id: null })} required /></Campo>
        </div>
        {sugeridas.length > 0 && <div className="sugeridas"><span>Ya registrada:</span>{sugeridas.map((p) => (
          <button type="button" key={p.id} onClick={() => { setF({ ...f, persona_id: p.id, nombre: p.nombre, curp: p.curp || '', tipo: p.tipo }); setSugeridas([]); }}>{p.nombre}{p.curp ? ` · ${p.curp}` : ''}</button>))}</div>}
        {f.persona_id && <p className="nota">Se usará la persona ya registrada.</p>}
        <label className="marca-linea"><input type="checkbox" checked={f.representante} onChange={pon('representante')} /> Gestiona un representante legal</label>
      </div>
      <div className="tarjeta">
        <h2><span className="paso">II</span> Predio</h2>
        <div className="rejilla">
          <Campo etiqueta="Nombre del predio" ancho="doble"><input value={f.predio} onChange={pon('predio')} required /></Campo>
          <Campo etiqueta="Municipio"><select value={f.municipio_id} onChange={pon('municipio_id')} required><option value="">Elige un municipio</option>{cat.municipios.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select></Campo>
          <Campo etiqueta="Localidad"><input value={f.localidad} onChange={pon('localidad')} /></Campo>
        </div>
        {ajeno && <p className="error">Ese municipio corresponde a la Delegación {cat.delegaciones.find((d) => d.clave === municipio.delegacion)?.nombre}. La solicitud solo se recibe en esa Delegación.</p>}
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
              </div>))}
          </fieldset>))}
        {admiteRefrendo && <div className="refrendo">
          <label className="marca-linea"><input type="checkbox" checked={f.refrendo} onChange={pon('refrendo')} /> Es refrendo o mantenimiento de un ejercicio anterior</label>
          {f.refrendo && <div className="rejilla">
            <Campo etiqueta="Folio anterior"><input value={f.refrendo_folio} onChange={(e) => setF({ ...f, refrendo_folio: e.target.value.toUpperCase() })} placeholder="PB2501007" required /></Campo>
            <label className="marca-linea"><input type="checkbox" checked={f.doc_legal_vigente} onChange={pon('doc_legal_vigente')} /> La documentación legal está en archivo y tiene tres años o menos</label>
          </div>}
        </div>}
      </div>
      <div className="tarjeta">
        <h2><span className="paso">IV</span> Documentos entregados</h2>
        {docs.length === 0 ? <p className="nota">Elige al menos un concepto para ver los documentos que aplican.</p> : <>
          {pre && pre.listos.length > 0 && <p className="nota">En su pre-registro la persona indicó que ya tenía los documentos {pre.listos.join(', ')}.</p>}
          <Documentos docs={docs} marcados={marcados} alCambiar={marcar} />
          <p className={faltan.length ? 'aviso' : 'aviso ok'}>{faltan.length
            ? `Faltan ${faltan.length} documento${faltan.length > 1 ? 's' : ''}. Al guardar se calcula la fecha límite de ${cat.convocatoria.plazo_dias} días hábiles, sin pasar del ${fecha(cat.convocatoria.cierre)}.`
            : 'La solicitud está completa. Al guardar se emite el comprobante de recepción.'}</p></>}
        <Campo etiqueta="Fecha de recepción"><input type="date" value={f.fecha_recepcion} max={cat.hoy} onChange={pon('fecha_recepcion')} required /></Campo>
      </div>
      <div className="fila fin"><button type="button" className="btn fantasma" onClick={() => ir('/solicitudes')}>Cancelar</button>
        <button className="btn" disabled={enviando || !ids.length || ajeno}>{enviando ? 'Guardando…' : 'Recibir solicitud'}</button></div>
    </form>
  );
}
