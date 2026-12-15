import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { Documentos, Error, FichaPreregistro } from './comunes.jsx';
import CamposSolicitud, { SOLICITUD_VACIA, conceptosDe, useDocumentos } from './CamposSolicitud.jsx';
import Formato from './Formato.jsx';

// Solicitud en línea: la persona llena su Solicitud Única antes de ir a la Delegación y la imprime en el formato oficial.
export default function Preregistro() {
  const [c, setC] = useState(null);
  const [f, setF] = useState(SOLICITUD_VACIA);
  const [sel, setSel] = useState({}); const [datos, setDatos] = useState({}); const [listos, setListos] = useState(new Set());
  const [error, setError] = useState(''); const [enviando, setEnviando] = useState(false); const [hecho, setHecho] = useState(null); const [ver, setVer] = useState(false);
  const docs = useDocumentos(f, sel);
  useEffect(() => { api('/publico/convocatoria').then(setC).catch((x) => setError(x.message)); }, []);

  if (!c) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const municipio = c.municipios?.find((m) => String(m.id) === String(f.municipio_id)), elegidos = c.conceptos?.filter((k) => k.id in sel) || [];
  // El formato se llena con lo que se acaba de capturar en esta pantalla: la consulta pública nunca regresa datos personales.
  if (hecho && ver) return (<>
    <div className="fila entre no-imprimir"><button className="btn fantasma" onClick={() => setVer(false)}>Volver</button><button className="btn" onClick={() => window.print()}>Imprimir</button></div>
    <Formato s={{ ejercicio: c.ejercicio, folio: hecho.clave, refrendo: f.refrendo ? f.refrendo_folio : '', tipo: f.tipo, nombre: f.nombre, formato: f.formato, predio: f.predio, municipio: municipio?.nombre, localidad: f.localidad, certificado: f.certificado,
      conceptos: elegidos.map((k) => ({ clave: k.clave, programa: k.programa, superficie: sel[k.id], datos: datos[k.id] })), documentos: docs, entregados: new Set() }} />
  </>);
  if (hecho) return (
    <section className="angosto">
      <h1>Tu solicitud quedó guardada</h1>
      <FichaPreregistro r={hecho} />
      <div className="fila fin no-imprimir"><button className="btn fantasma" onClick={() => window.print()}>Imprimir esta hoja</button><button className="btn" onClick={() => { setVer(true); window.scrollTo({ top: 0 }); }}>Ver mi Solicitud Única</button></div>
    </section>
  );
  if (!c.publicada || !c.recibe) return <section className="angosto"><h1>Solicitud en línea</h1><p className="tarjeta">Por ahora no hay una convocatoria con recepción abierta.</p></section>;

  const delegacion = municipio && c.delegaciones.find((d) => d.clave === municipio.delegacion);
  const marcar = (n, v) => { const s = new Set(listos); v ? s.add(n) : s.delete(n); setListos(s); };
  const faltan = docs.filter((d) => !listos.has(d.numero)).length, cierre = elegidos[0]?.recepcion.cierre || c.cierre;
  const guardar = async (e) => {
    e.preventDefault(); setError(''); setEnviando(true);
    try {
      setHecho(await api('/publico/preregistros', { metodo: 'POST', cuerpo: { ...f, municipio_id: Number(f.municipio_id), refrendo_folio: f.refrendo ? f.refrendo_folio : '', conceptos: conceptosDe(sel, datos),
        listos: docs.filter((d) => listos.has(d.numero)).map((d) => d.numero) } }));
      window.scrollTo({ top: 0 });
    } catch (x) { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); } finally { setEnviando(false); }
  };

  return (
    <form onSubmit={guardar}>
      <h1>Solicitud en línea</h1>
      <p className="entrada">Llena aquí tu Solicitud Única antes de ir a la Delegación.</p>
      <Error texto={error} />
      <CamposSolicitud enLinea c={c} {...{ f, setF, sel, setSel, datos, setDatos }}
        avisoMunicipio={delegacion && <p className="aviso ok">Te corresponde la Delegación Regional Forestal <b>{delegacion.nombre}</b>: {delegacion.direccion}.</p>} />
      <div className="tarjeta">
        <h2><span className="paso">IV</span> Documentos que ya tengo</h2>
        {docs.length === 0 ? <p className="nota">Elige un programa para ver los documentos que te corresponden.</p> : <>
          <Documentos docs={docs} marcados={listos} alCambiar={marcar} verbo="listos" />
          {faltan > 0 && <p className="aviso">Te falta reunir {faltan} documento{faltan > 1 ? 's' : ''} antes del {fecha(cierre)}.</p>}</>}
      </div>
      <div className="fila fin"><Link className="btn fantasma" to="/">Cancelar</Link>
        <button className="btn" disabled={enviando || !Object.keys(sel).length}>{enviando ? 'Guardando…' : 'Guardar mi solicitud'}</button></div>
    </form>
  );
}
