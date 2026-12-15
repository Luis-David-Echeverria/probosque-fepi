import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { Campo, Documentos, Error } from './comunes.jsx';
import CamposSolicitud, { SOLICITUD_VACIA, cargarEn, conceptosDe, useDocumentos } from './CamposSolicitud.jsx';

// Captura en ventanilla y modificación antes de turnar, en el orden del formato FO-PB-501A: I persona solicitante, II predio, III programas, IV documentos.
export default function Nueva({ usuario }) {
  const ir = useNavigate(), { id } = useParams(); const [folio, setFolio] = useState('');
  const [cat, setCat] = useState(null);
  const [f, setF] = useState({ ...SOLICITUD_VACIA, fecha_recepcion: '' });
  const [sel, setSel] = useState({}); const [datos, setDatos] = useState({}); const [marcados, setMarcados] = useState(new Set());
  const [clavePre, setClavePre] = useState(''); const [pre, setPre] = useState(null);
  const [sugeridas, setSugeridas] = useState([]); const [predios, setPredios] = useState([]); const [error, setError] = useState(''); const [enviando, setEnviando] = useState(false);
  const docs = useDocumentos(f, sel);
  useEffect(() => { api('/catalogos').then((c) => { setCat(c); setF((x) => ({ ...x, fecha_recepcion: c.hoy })); }).catch((x) => setError(x.message));
    if (id) api(`/solicitudes/${id}`).then((s) => { cargarEn({ ...s, nombre: s.persona }, { setF, setSel, setDatos }); setF((x) => ({ ...x, persona_id: s.persona_id })); setMarcados(new Set(s.documentos.filter((d) => d.entregado).map((d) => d.numero))); setFolio(s.folio); }).catch((x) => setError(x.message));
  }, [id]);
  useEffect(() => {   // proponer personas ya registradas
    const q = f.curp.length >= 5 ? f.curp : f.nombre;
    if (f.persona_id || q.trim().length < 5) return setSugeridas([]);
    const t = setTimeout(() => api('/personas?q=' + encodeURIComponent(q)).then(setSugeridas).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [f.curp, f.nombre, f.persona_id]);

  if (!cat || (id && !folio)) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const municipio = cat.municipios.find((m) => String(m.id) === String(f.municipio_id));
  const ajeno = municipio && municipio.delegacion !== usuario.delegacion;
  const faltan = docs.filter((d) => !marcados.has(d.numero)).length;
  const marcar = (n, v) => { const s = new Set(marcados); v ? s.add(n) : s.delete(n); setMarcados(s); };
  const fallo = (x) => { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const cargarPre = async () => {   // trae lo que la persona ya capturó en línea
    setError('');
    try { const p = await api('/preregistros/' + encodeURIComponent(clavePre.trim())); cargarEn(p, { setF, setSel, setDatos }); setMarcados(new Set()); setPre(p); } catch (x) { setPre(null); fallo(x); }
  };
  const guardar = async (e) => {
    e.preventDefault(); setError(''); setEnviando(true);
    try {
      const s = await api(id ? `/solicitudes/${id}` : '/solicitudes', { metodo: id ? 'PUT' : 'POST', cuerpo: { ...f, preregistro: pre?.clave, municipio_id: Number(f.municipio_id), refrendo_folio: f.refrendo ? f.refrendo_folio : '',
        conceptos: conceptosDe(sel, datos), entregados: docs.filter((d) => marcados.has(d.numero)).map((d) => d.numero) } });
      ir(`/solicitudes/${s.id}${id ? '' : '?nuevo=1'}`);
    } catch (x) { fallo(x); } finally { setEnviando(false); }
  };

  return (
    <form onSubmit={guardar}>
      <h1>{id ? `Modificar ${folio}` : 'Nueva solicitud'}</h1>
      <Error texto={error} />
      {!id && <div className="tarjeta">
        <div className="fila">
          <Campo etiqueta="Clave de pre-registro en línea" ancho="crece"><input value={clavePre} onChange={(e) => setClavePre(e.target.value.toUpperCase())} placeholder="PRE-7K4M2Q" /></Campo>
          <button type="button" className="btn fantasma al-campo" disabled={!clavePre.trim()} onClick={cargarPre}>Traer datos</button>
        </div>
        {pre && <p className="aviso ok">Se cargó el pre-registro {pre.clave}, hecho el {fecha(pre.creado)}.</p>}
      </div>}
      <CamposSolicitud c={cat} {...{ f, setF, sel, setSel, datos, setDatos }}
        sugerencias={sugeridas.length > 0 ? <div className="sugeridas"><span>Ya registrada:</span>{sugeridas.map((p) => (
          <button type="button" key={p.id} onClick={() => { setF({ ...f, persona_id: p.id, nombre: p.nombre, curp: p.curp || '', tipo: p.tipo }); setPredios(p.predios || []); setSugeridas([]); }}>{p.nombre}{p.curp ? ` · ${p.curp}` : ''}</button>))}</div>
          : f.persona_id && !id && <p className="nota">Se usará la persona ya registrada.</p>}
        predios={f.persona_id && predios.length > 0 && <div className="sugeridas"><span>Predios que ya tiene registrados:</span>{predios.map((p) => (
          <button type="button" key={p.id} onClick={() => setF({ ...f, predio: p.nombre, municipio_id: String(p.municipio_id), localidad: p.localidad || '', certificado: p.certificado })}>{p.nombre} · {p.municipio}</button>))}</div>}
        avisoMunicipio={ajeno && <p className="error">Ese municipio corresponde a la Delegación {cat.delegaciones.find((d) => d.clave === municipio.delegacion)?.nombre}.</p>} />
      {!id && <div className="tarjeta">
        <h2><span className="paso">IV</span> Documentos entregados</h2>
        {docs.length === 0 ? <p className="nota">Elige un programa para ver los documentos que aplican.</p> : <>
          {pre?.listos?.length > 0 && <div className="fila"><button type="button" className="btn fantasma chico" onClick={() => setMarcados(new Set(pre.listos))}>Marcar los {pre.listos.length} que indicó en su pre-registro</button></div>}
          <Documentos docs={docs} marcados={marcados} alCambiar={marcar} />
          {faltan > 0 && <p className="aviso">Faltan {faltan} documento{faltan > 1 ? 's' : ''}: tendrá {cat.convocatoria.plazo_dias} días hábiles para entregarlos.</p>}</>}
        <div className="rejilla">
          <Campo etiqueta="Fecha de recepción"><input type="date" value={f.fecha_recepcion} max={cat.hoy} onChange={(e) => setF({ ...f, fecha_recepcion: e.target.value })} required /></Campo>
          <Campo etiqueta="Observaciones a los documentos" ancho="doble"><input value={f.formato.observaciones || ''} onChange={(e) => setF({ ...f, formato: { ...f.formato, observaciones: e.target.value } })} /></Campo>
        </div>
      </div>}
      <div className="fila fin"><button type="button" className="btn fantasma" onClick={() => ir(id ? `/solicitudes/${id}` : '/solicitudes')}>Cancelar</button>
        <button className="btn" disabled={enviando || !Object.keys(sel).length || ajeno}>{enviando ? 'Guardando…' : id ? 'Guardar cambios' : 'Recibir solicitud'}</button></div>
    </form>
  );
}
