import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { Campo, DocumentosPorEntregar, Error, Programa, nombreCompleto } from './comunes.jsx';
import CamposSolicitud, { SOLICITUD_VACIA, cargarEn, conceptosDe, seleccionInicial, useDocumentos } from './CamposSolicitud.jsx';
import { ElegirConvocatoria } from './Preregistro.jsx';

// Recepción en ventanilla y modificación antes de turnar. Primero se elige el programa, o se recibe un pre-registro que ya lo trae.
export default function Nueva({ usuario }) {
  const ir = useNavigate(), { id } = useParams(), [folio, setFolio] = useState(''), [cat, setCat] = useState(null), [conv, setConv] = useState(null), [enLinea, setEnLinea] = useState([]);
  const [f, setF] = useState(SOLICITUD_VACIA), [sel, setSel] = useState({}), [datos, setDatos] = useState({}), [archivos, setArchivos] = useState({}), [clavePre, setClavePre] = useState(''), [pre, setPre] = useState(null);
  const [sugeridas, setSugeridas] = useState([]), [predios, setPredios] = useState([]), [error, setError] = useState(''), [enviando, setEnviando] = useState(false);
  const docs = useDocumentos(f, sel);
  useEffect(() => {
    api('/catalogos').then(setCat).catch((x) => setError(x.message));
    if (!id) api('/preregistros').then(setEnLinea).catch(() => {});
    else api(`/solicitudes/${id}`).then(async (s) => { setConv(await api(`/publico/convocatorias/${s.convocatoria_id}`)); cargarEn({ ...s, nombre: s.persona }, { setF, setSel, setDatos }); setF((x) => ({ ...x, persona_id: s.persona_id })); setFolio(s.folio); }).catch((x) => setError(x.message));
  }, [id]);
  const buscado = f.curp.length >= 5 ? f.curp : nombreCompleto(f.partes) || f.nombre;
  useEffect(() => {   // proponer personas ya registradas
    if (id || f.persona_id || buscado.trim().length < 5) return setSugeridas([]);
    const t = setTimeout(() => api('/personas?q=' + encodeURIComponent(buscado)).then(setSugeridas).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [buscado, f.persona_id]);

  if (!cat || (id && !folio)) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const municipio = cat.municipios.find((m) => String(m.id) === String(f.municipio_id)), delegacion = municipio && cat.delegaciones.find((d) => d.clave === municipio.delegacion), ajeno = municipio && municipio.delegacion !== usuario.delegacion;
  const faltan = docs.filter((d) => !archivos[d.numero]?.recibido).length, fallo = (x) => { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const elegir = async (cual) => {
    setError('');
    try { const x = await api(`/publico/convocatorias/${cual}`); setF(SOLICITUD_VACIA); setDatos({}); setArchivos({}); setPredios([]); setPre(null); setSel(seleccionInicial(x.conceptos)); setConv(x); window.scrollTo({ top: 0 }); } catch (x) { fallo(x); }
  };
  const cargarPre = async (clave) => {   // trae lo que la persona ya capturó y adjuntó en línea
    setError('');
    try {
      const p = await api('/preregistros/' + encodeURIComponent(clave.trim())); setConv(await api(`/publico/convocatorias/${p.convocatoria}`)); cargarEn(p, { setF, setSel, setDatos });
      setArchivos(Object.fromEntries(Object.entries(p.archivos || {}).map(([n, a]) => [n, { recibido: true, ...a }]))); setPre(p); window.scrollTo({ top: 0 });
    } catch (x) { fallo(x); }
  };
  const guardar = async (e) => {
    e.preventDefault(); setError(''); setEnviando(true);
    try {
      const s = await api(id ? `/solicitudes/${id}` : '/solicitudes', { metodo: id ? 'PUT' : 'POST', cuerpo: { ...f, preregistro: pre?.clave, municipio_id: Number(f.municipio_id), refrendo_folio: f.refrendo ? f.refrendo_folio : '', conceptos: conceptosDe(sel, datos),
        entregados: docs.filter((d) => archivos[d.numero]?.recibido).map((d) => d.numero), archivos: Object.fromEntries(docs.filter((d) => archivos[d.numero]?.id).map((d) => [d.numero, archivos[d.numero].id])) } });
      ir(`/solicitudes/${s.id}${id ? '' : '?nuevo=1'}`);
    } catch (x) { fallo(x); } finally { setEnviando(false); }
  };
  if (!conv) return (
    <section>
      <h1>Nueva solicitud</h1><Error texto={error} />
      <div className="dos">
        <ElegirConvocatoria convocatorias={cat.convocatorias} alElegir={elegir} />
        <div className="tarjeta"><h2>Pre-registros en línea</h2>
          {enLinea.length === 0 ? <p className="nota">No hay pre-registros por recibir.</p> : <ul className="avisos">{enLinea.map((p) => <li key={p.clave} className="fila entre"><span><b>{p.persona}</b><br /><span className="gris">{p.convocatoria} · {p.clave} · {fecha(p.creado)}</span></span>
            <button className="btn chico" onClick={() => cargarPre(p.clave)}>Recibir</button></li>)}</ul>}
          <form className="fila" onSubmit={(e) => { e.preventDefault(); cargarPre(clavePre); }}><Campo etiqueta="Clave de pre-registro" ancho="crece"><input value={clavePre} onChange={(e) => setClavePre(e.target.value.toUpperCase())} placeholder="PRE-7K4M2Q" /></Campo>
            <button className="btn fantasma al-campo" disabled={!clavePre.trim()}>Buscar</button></form>
        </div>
      </div>
    </section>);
  return (
    <form onSubmit={guardar}>
      <Programa clave={conv.programa} nombre={conv.programa_nombre}><p>{conv.nombre}</p></Programa>
      <div className="fila entre"><h1>{id ? `Modificar ${folio}` : 'Nueva solicitud'}</h1>{!id && <button type="button" className="btn fantasma chico" onClick={() => setConv(null)}>Cambiar de programa</button>}</div>
      <Error texto={error} />
      {pre && <p className="aviso ok">Se cargó el pre-registro {pre.clave}, hecho el {fecha(pre.creado)}.</p>}
      <CamposSolicitud sinRefrendo={!!id} c={cat} {...{ conv, f, setF, sel, setSel, datos, setDatos }}
        sugerencias={sugeridas.length > 0 ? <div className="sugeridas"><span>Ya registrada:</span>{sugeridas.map((p) => (
          <button type="button" key={p.id} onClick={() => { setF({ ...f, persona_id: p.id, nombre: p.nombre, partes: p.partes || {}, curp: p.curp || '', tipo: conv.programa === 'PEG' ? f.tipo : p.tipo }); setPredios(p.predios || []); setSugeridas([]); }}>{p.nombre}{p.curp ? ` · ${p.curp}` : ''}</button>))}</div>
          : f.persona_id && !id && <p className="nota">Se usará la persona ya registrada.</p>}
        predios={f.persona_id && predios.length > 0 && <div className="sugeridas"><span>Predios que ya tiene registrados:</span>{predios.map((p) => (
          <button type="button" key={p.id} onClick={() => setF({ ...f, predio: p.nombre, municipio_id: String(p.municipio_id), localidad: p.localidad || '', certificado: p.certificado })}>{p.nombre} · {p.municipio}</button>))}</div>}
        avisoMunicipio={delegacion && (ajeno ? <p className="error">Ese municipio corresponde a la Delegación {delegacion.nombre}.</p> : <p className="aviso ok">Delegación Regional Forestal {delegacion.nombre}.</p>)}>
        {!id && <div className="tarjeta">
          <h2><span className="paso">4</span> Documentos recibidos</h2>
          {docs.length === 0 ? <p className="nota">Elige un concepto para ver los documentos que aplican.</p> : <>
            <DocumentosPorEntregar ventanilla docs={docs} valor={archivos} alCambiar={setArchivos} />
            {faltan > 0 && <p className="aviso">Faltan {faltan} documento{faltan > 1 ? 's' : ''}: tendrá hasta 5 días hábiles para entregarlos.</p>}</>}
          <Campo etiqueta="Observaciones a los documentos"><input value={f.formato.observaciones || ''} onChange={(e) => setF({ ...f, formato: { ...f.formato, observaciones: e.target.value } })} /></Campo>
        </div>}
      </CamposSolicitud>
      <div className="fila fin"><button type="button" className="btn fantasma" onClick={() => ir(id ? `/solicitudes/${id}` : '/solicitudes')}>Cancelar</button>
        <button className="btn" disabled={enviando || !Object.keys(sel).length || ajeno}>{enviando ? 'Guardando…' : id ? 'Guardar cambios' : 'Recibir solicitud'}</button></div>
    </form>
  );
}
