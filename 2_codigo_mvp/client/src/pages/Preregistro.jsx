import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { DocumentosPorEntregar, Error, FichaPreregistro, Programa, nombreCompleto } from './comunes.jsx';
import CamposSolicitud, { SOLICITUD_VACIA, conceptosDe, seleccionInicial, useDocumentos } from './CamposSolicitud.jsx';
import Formato from './Formato.jsx';

// Elegir la convocatoria a la que se aplica. Cada solicitud es de un solo programa.
export function ElegirConvocatoria({ convocatorias, alElegir }) {
  const abiertas = convocatorias.filter((x) => x.recepcion.abierta);
  if (!abiertas.length) return <p className="tarjeta nota">Por ahora no hay convocatorias que reciban solicitudes.</p>;
  return (
    <div className="tarjeta elegir"><h2 id="elige">¿A qué programa vas a aplicar?</h2>
      <div role="radiogroup" aria-labelledby="elige">{abiertas.map((x) => <label key={x.id} className={`opcion ${x.programa}`}><input type="radio" name="convocatoria" checked={false} onChange={() => alElegir(x.id)} />
        <span><b>{x.programa_nombre}</b><br />{x.nombre}, recibe hasta el {fecha(x.cierre)}</span></label>)}</div>
    </div>);
}

// Solicitud en línea: la persona llena su Solicitud Única y adjunta sus documentos antes de ir a la Delegación.
export default function Preregistro() {
  const [params, setParams] = useSearchParams(), id = Number(params.get('convocatoria')) || null;
  const [c, setC] = useState(null), [conv, setConv] = useState(null), [f, setF] = useState(SOLICITUD_VACIA), [sel, setSel] = useState({}), [datos, setDatos] = useState({}), [archivos, setArchivos] = useState({});
  const [error, setError] = useState(''), [enviando, setEnviando] = useState(false), [hecho, setHecho] = useState(null), [ver, setVer] = useState(false);
  const docs = useDocumentos(f, sel);
  useEffect(() => { api('/publico/convocatoria').then(setC).catch((x) => setError(x.message)); }, []);
  useEffect(() => {
    setConv(null); setHecho(null); setArchivos({}); setDatos({}); setF(SOLICITUD_VACIA); setError('');
    if (id) api(`/publico/convocatorias/${id}`).then((x) => { setSel(seleccionInicial(x.conceptos)); setConv(x); }).catch((x) => setError(x.message));
  }, [id]);

  if (!c || (id && !conv)) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  if (!id) return <section className="angosto"><h1>Solicitud en línea</h1><ElegirConvocatoria convocatorias={c.convocatorias} alElegir={(x) => setParams({ convocatoria: x })} /></section>;
  const municipio = c.municipios.find((m) => String(m.id) === String(f.municipio_id)), elegidos = conv.conceptos.filter((k) => k.id in sel), nombre = ['propietario', 'poseedor'].includes(f.tipo) ? nombreCompleto(f.partes) : f.nombre;
  if (hecho && ver) {   // el formato se llena con lo que se acaba de capturar aquí: la consulta pública nunca regresa datos personales
    const formato = { ...f.formato };
    for (const k of ['presidente', 'secretario', 'tesorero', 'segunda', 'representante', 'propuesta']) formato[k] = nombreCompleto({ nombre: formato[`${k}_nombre`], ap1: formato[`${k}_ap1`], ap2: formato[`${k}_ap2`] });
    if (formato.segunda_cargo && f.tipo === 'nucleo_agrario') formato.segunda = formato[formato.segunda_cargo];
    return (<>
      <div className="fila entre no-imprimir"><button className="btn fantasma" onClick={() => setVer(false)}>Volver</button><button className="btn" onClick={() => window.print()}>Imprimir</button></div>
      <Formato s={{ ejercicio: conv.ejercicio, folio: hecho.clave, refrendo: f.refrendo ? f.refrendo_folio : '', tipo: f.tipo, nombre, formato, predio: f.predio, municipio: municipio?.nombre, localidad: f.localidad, certificado: f.certificado,
        conceptos: elegidos.map((k) => ({ clave: k.clave, programa: k.programa, superficie: sel[k.id], datos: datos[k.id] })), documentos: docs, entregados: new Set() }} />
    </>);
  }
  if (hecho) return (
    <section className="angosto">
      <h1>Tu solicitud quedó guardada</h1>
      <FichaPreregistro r={hecho} />
      <div className="fila fin no-imprimir"><button className="btn fantasma" onClick={() => window.print()}>Imprimir esta hoja</button><button className="btn" onClick={() => { setVer(true); window.scrollTo({ top: 0 }); }}>Ver mi Solicitud Única</button></div>
    </section>
  );
  if (!conv.recepcion.abierta) return <section className="angosto"><Programa clave={conv.programa} nombre={conv.programa_nombre} /><h1>{conv.nombre}</h1><p className="aviso">{conv.recepcion.motivo}</p><Link to={`/programas/${conv.programa}`}>Ver las convocatorias del programa</Link></section>;

  const delegacion = municipio && c.delegaciones.find((d) => d.clave === municipio.delegacion), faltan = docs.filter((d) => !archivos[d.numero]?.id).length;
  const guardar = async (e) => {
    e.preventDefault(); setError(''); setEnviando(true);
    try {
      setHecho(await api('/publico/preregistros', { metodo: 'POST', cuerpo: { ...f, nombre, municipio_id: Number(f.municipio_id), refrendo_folio: f.refrendo ? f.refrendo_folio : '', conceptos: conceptosDe(sel, datos),
        archivos: Object.fromEntries(docs.filter((d) => archivos[d.numero]?.id).map((d) => [d.numero, archivos[d.numero].id])) } }));
      window.scrollTo({ top: 0 });
    } catch (x) { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); } finally { setEnviando(false); }
  };
  return (
    <form onSubmit={guardar}>
      <Programa clave={conv.programa} nombre={conv.programa_nombre}><p>Estás aplicando a la {conv.nombre}.</p></Programa>
      <h1>Solicitud en línea</h1>
      <p className="entrada">Llena aquí tu Solicitud Única antes de ir a la Delegación.</p>
      <Error texto={error} />
      <CamposSolicitud enLinea {...{ c, conv, f, setF, sel, setSel, datos, setDatos }}
        avisoMunicipio={delegacion && <p className="aviso ok">Te corresponde la Delegación Regional Forestal <b>{delegacion.nombre}</b>: {delegacion.direccion}.</p>}>
        <div className="tarjeta">
          <h2><span className="paso">4</span> Documentos</h2>
          {docs.length === 0 ? <p className="nota">Elige un concepto para ver los documentos que te corresponden.</p> : <>
            <DocumentosPorEntregar docs={docs} valor={archivos} alCambiar={setArchivos} />
            {faltan > 0 && <p className="aviso">Te falta adjuntar {faltan} documento{faltan > 1 ? 's' : ''}.</p>}</>}
        </div>
      </CamposSolicitud>
      <div className="fila fin"><Link className="btn fantasma" to={`/convocatorias/${conv.id}`}>Cancelar</Link>
        <button className="btn" disabled={enviando || !elegidos.length}>{enviando ? 'Guardando…' : 'Guardar mi solicitud'}</button></div>
    </form>
  );
}
