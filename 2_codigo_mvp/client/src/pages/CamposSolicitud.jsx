import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';
import { Campo, Error } from './comunes.jsx';

// Secciones I a III de la Solicitud Única. Las usan la solicitud en línea y la ventanilla, así que piden lo mismo y en el mismo orden del formato oficial.
export const SOLICITUD_VACIA = { tipo: 'propietario', nombre: '', curp: '', representante: false, persona_id: null, predio: '', municipio_id: '', localidad: '', certificado: false,
  refrendo: false, refrendo_folio: '', doc_legal_vigente: false, formato: {} };
const GRUPOS = ['Mujeres o pueblos indígenas', 'Personas afromexicanas', 'Personas con enfermedades crónico degenerativas', 'Víctimas u ofendidas en delitos con perspectiva de género', 'Repatriadas',
  'Mujeres cuidadoras de hijas e hijos de mujeres privadas de su libertad'];
const GRUPOS_PEG = ['Mujeres o grupo de mujeres', 'Pueblos indígenas', 'Comunidad afromexicana', 'Jóvenes o grupo de jóvenes'];
const ZONAS = [['templada', 'Bosque templado'], ['tropical', 'Bosque tropical caducifolio'], ['semiarida', 'Zona semiárida']];

// Documentos que aplican según el programa y el tipo de persona.
export function useDocumentos(f, sel) {
  const [docs, setDocs] = useState([]), ids = Object.keys(sel).map(Number);
  useEffect(() => {
    if (!ids.length) return setDocs([]);
    api('/publico/requisitos', { metodo: 'POST', cuerpo: { conceptos: ids, tipo: f.tipo, representante: f.representante, certificado: f.certificado, refrendo: f.refrendo, docLegalVigente: f.doc_legal_vigente } }).then(setDocs).catch(() => {});
  }, [ids.join(), f.tipo, f.representante, f.certificado, f.refrendo, f.doc_legal_vigente]);
  return docs;
}
// Arma la lista de conceptos que se envía al servidor.
export const conceptosDe = (sel, datos) => Object.keys(sel).map(Number).map((id) => ({ id, superficie: sel[id], ...(datos[id] && { datos: datos[id] }) }));
// Pasa al formulario lo que ya está guardado, de un pre-registro o de un folio anterior.
export function cargarEn(p, { setF, setSel, setDatos }) {
  setF((x) => ({ ...x, tipo: p.tipo, nombre: p.nombre, curp: p.curp || '', representante: !!p.representante, persona_id: null, predio: p.predio, municipio_id: String(p.municipio_id), localidad: p.localidad || '',
    certificado: !!p.certificado, formato: p.formato || {}, refrendo: !!p.refrendo_folio, refrendo_folio: p.refrendo_folio || '', doc_legal_vigente: !!p.doc_legal_vigente }));
  setSel(Object.fromEntries(p.conceptos.map((k) => [k.id, String(k.superficie)]))); setDatos(Object.fromEntries(p.conceptos.filter((k) => k.datos).map((k) => [k.id, k.datos])));
}

export default function CamposSolicitud({ c, f, setF, sel, setSel, datos, setDatos, enLinea, sugerencias, predios, avisoMunicipio }) {
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const ponF = (campo) => (e) => setF({ ...f, formato: { ...f.formato, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value } });
  const texto = (campo) => ({ value: f.formato[campo] || '', onChange: ponF(campo) }), nucleo = f.tipo === 'nucleo_agrario';
  const elegidos = c.conceptos.filter((k) => k.id in sel), guardabosques = elegidos.some((k) => k.programa === 'PEG');
  useEffect(() => { if (guardabosques && !nucleo) setF((x) => ({ ...x, tipo: 'nucleo_agrario' })); }, [guardabosques, nucleo]);
  return (<>
    <Refrendo {...{ f, setF, setSel, setDatos, enLinea }} />
    <div className="tarjeta">
      <h2><span className="paso">I</span> Persona solicitante</h2>
      <div className="rejilla">
        <Campo etiqueta="Tipo de persona"><select value={f.tipo} onChange={pon('tipo')} disabled={guardabosques}>{c.tipos.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
        <Campo etiqueta="CURP" ayuda="De la persona física o de quien representa."><input value={f.curp} maxLength={18} onChange={(e) => setF({ ...f, curp: e.target.value.toUpperCase(), persona_id: null })} /></Campo>
        <Campo etiqueta="Nombre o denominación" ancho="doble"><input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value, persona_id: null })} required /></Campo>
        {nucleo && <><Campo etiqueta="Presidente(a)"><input {...texto('presidente')} /></Campo><Campo etiqueta="Secretario(a)"><input {...texto('secretario')} /></Campo><Campo etiqueta="Tesorero(a)"><input {...texto('tesorero')} /></Campo></>}
        <Campo etiqueta="Segunda persona beneficiaria"><input {...texto('segunda')} /></Campo>
        <Campo etiqueta="¿Forma parte de alguno de estos grupos?" ancho="doble"><select {...texto('grupo')}><option value="">Ninguno</option>{(guardabosques ? GRUPOS_PEG : GRUPOS).map((g) => <option key={g}>{g}</option>)}</select></Campo>
      </div>
      {sugerencias}
      <label className="marca-linea"><input type="checkbox" checked={f.representante} onChange={pon('representante')} /> Gestiona un representante legal</label>
    </div>
    <div className="tarjeta">
      <h2><span className="paso">II</span> Predio</h2>
      {predios}
      <div className="rejilla">
        <Campo etiqueta="Nombre del predio" ancho="doble"><input value={f.predio} onChange={pon('predio')} required /></Campo>
        <Campo etiqueta="Municipio"><select value={f.municipio_id} onChange={pon('municipio_id')} required><option value="">Elige un municipio</option>{c.municipios.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Localidad"><input value={f.localidad} onChange={pon('localidad')} /></Campo>
      </div>
      {avisoMunicipio}
      <label className="marca-linea"><input type="checkbox" checked={!!f.formato.pmf} onChange={ponF('pmf')} /> Tiene Programa de Manejo Forestal vigente</label>
      <label className="marca-linea"><input type="checkbox" checked={f.certificado} onChange={pon('certificado')} /> Tiene certificado de manejo forestal</label>
      <div className="rejilla">
        {f.certificado && <Campo etiqueta="Tipo de certificado"><input {...texto('certificado_tipo')} /></Campo>}
        <Campo etiqueta={guardabosques ? 'Apoyo de PROBOSQUE con el que ya cuenta' : 'Otro programa que apoya el predio con el mismo propósito'} ancho="doble" ayuda="Déjalo vacío si no hay ninguno."><input {...texto('otro_programa')} /></Campo>
      </div>
    </div>
    <div className="tarjeta">
      <h2><span className="paso">III</span> Programa a solicitar</h2>
      <Programas {...{ conceptos: c.conceptos, fichas: c.fichas, sel, setSel, datos, setDatos }} />
      {guardabosques && <div className="rejilla">
        <Campo etiqueta="Nombre de la persona propuesta"><input {...texto('propuesta_nombre')} required /></Campo>
        <Campo etiqueta="Primer apellido"><input {...texto('propuesta_ap1')} required /></Campo>
        <Campo etiqueta="Segundo apellido"><input {...texto('propuesta_ap2')} /></Campo>
        <Campo etiqueta="CURP de la persona propuesta"><input maxLength={18} {...texto('propuesta_curp')} onChange={(e) => setF({ ...f, formato: { ...f.formato, propuesta_curp: e.target.value.toUpperCase() } })} /></Campo>
        <Campo etiqueta="Identificación"><select {...texto('identificacion')}><option value="">Elige una</option>{['Credencial para votar', 'Pasaporte', 'Cédula profesional', 'Otra'].map((x) => <option key={x}>{x}</option>)}</select></Campo>
        <Campo etiqueta="Número de la identificación"><input {...texto('identificacion_numero')} /></Campo>
        <Campo etiqueta="Nacionalidad"><input {...texto('nacionalidad')} /></Campo>
        <Campo etiqueta="Domicilio de la persona propuesta" ancho="doble"><input {...texto('domicilio')} /></Campo>
        <Campo etiqueta="Vigencia de la asamblea"><input {...texto('vigencia')} placeholder="Hasta agosto de 2027" /></Campo>
        <Campo etiqueta="Superficie forestal a vigilar (ha)"><input type="number" min="0" step="any" {...texto('superficie_vigilar')} /></Campo>
        <label className="marca-linea"><input type="checkbox" checked={f.formato.lee !== false} onChange={(e) => setF({ ...f, formato: { ...f.formato, lee: e.target.checked } })} /> Sabe leer y escribir</label>
      </div>}
      {f.refrendo && elegidos.filter((k) => !k.refrendo).map((k) => <p className="error" key={k.id}>«{k.nombre}» no admite refrendo.</p>)}
    </div>
  </>);
}

// Refrendo: con el folio anterior se llenan los datos que ya están en la base. En línea se pide además la CURP registrada.
function Refrendo({ f, setF, setSel, setDatos, enLinea }) {
  const [curp, setCurp] = useState(''), [error, setError] = useState(''), [ok, setOk] = useState('');
  const buscar = async () => {
    setError(''); setOk('');
    try {
      const p = await (enLinea ? api('/publico/refrendo', { metodo: 'POST', cuerpo: { folio: f.refrendo_folio, curp } }) : api('/refrendo/' + encodeURIComponent(f.refrendo_folio.trim())));
      cargarEn({ ...p, refrendo_folio: p.folio }, { setF, setSel, setDatos }); setOk(`Se cargaron los datos del folio ${p.folio}, de ${p.ejercicio}.`);
    } catch (x) { setError(x.message); }
  };
  return (
    <div className="tarjeta">
      <label className="marca-linea"><input type="checkbox" checked={f.refrendo} onChange={(e) => setF({ ...f, refrendo: e.target.checked })} /> {enLinea ? 'Ya participé en un ejercicio anterior' : 'Es refrendo o mantenimiento de un ejercicio anterior'}</label>
      {f.refrendo && <>
        <div className="fila">
          <Campo etiqueta="Folio anterior" ancho="crece"><input value={f.refrendo_folio} onChange={(e) => setF({ ...f, refrendo_folio: e.target.value.toUpperCase() })} placeholder="PB2501001" required /></Campo>
          {enLinea && <Campo etiqueta="CURP registrada en ese folio" ancho="crece"><input value={curp} maxLength={18} onChange={(e) => setCurp(e.target.value.toUpperCase())} /></Campo>}
          <button type="button" className="btn fantasma al-campo" disabled={!f.refrendo_folio.trim() || (enLinea && !curp.trim())} onClick={buscar}>Buscar</button>
        </div>
        <Error texto={error} />{ok && <p className="aviso ok">{ok}</p>}
        <label className="marca-linea"><input type="checkbox" checked={f.doc_legal_vigente} onChange={(e) => setF({ ...f, doc_legal_vigente: e.target.checked })} /> La documentación legal ya está en PROBOSQUE y tiene tres años o menos</label>
      </>}
    </div>
  );
}

// Se adapta al programa: primero se elige el programa y solo entonces aparecen sus conceptos, lo que pide de dato técnico, cómo paga y cuánto se estima.
function Programas({ conceptos, fichas = {}, sel, setSel, datos, setDatos }) {
  const [abiertos, setAbiertos] = useState(new Set()); const [est, setEst] = useState({});
  const programas = [...new Map(conceptos.map((k) => [k.programa, k.programa_nombre]))];
  const recibe = (p) => conceptos.some((k) => k.programa === p && k.recepcion.abierta);
  const activos = new Set([...abiertos, ...conceptos.filter((k) => k.id in sel).map((k) => k.programa)]);
  const llave = JSON.stringify([sel, datos]);
  useEffect(() => {
    const lista = Object.entries(sel).filter(([, s]) => Number(s) > 0).map(([id, s]) => ({ id: Number(id), superficie: s, datos: datos[id] }));
    if (!lista.length) return setEst({});
    const t = setTimeout(() => api('/publico/estimacion', { metodo: 'POST', cuerpo: { conceptos: lista } }).then((r) => setEst(Object.fromEntries(r.map((x) => [x.id, x])))).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [llave]);
  const alternarPrograma = (p) => {
    const suyos = conceptos.filter((k) => k.programa === p), unico = suyos[0]?.params?.unidad;   // Guardabosques va solo, en su propio formato
    if (activos.has(p)) { const s = { ...sel }; suyos.forEach((k) => delete s[k.id]); setSel(s); setAbiertos(new Set([...abiertos].filter((x) => x !== p))); return; }
    if (unico) { setSel({ [suyos[0].id]: '1' }); setAbiertos(new Set([p])); return; }
    const quitar = conceptos.filter((k) => k.params?.unidad).map((k) => k.id); setSel(Object.fromEntries(Object.entries(sel).filter(([id]) => !quitar.includes(Number(id)))));
    setAbiertos(new Set([...[...abiertos].filter((x) => x !== 'PEG'), p]));
  };
  const alternar = (k) => { const s = { ...sel }; if (k.id in s) delete s[k.id]; else s[k.id] = ''; setSel(s); };
  const dato = (k, campo) => (e) => setDatos({ ...datos, [k.id]: { ...(k.params?.metodo && { zona: 'templada' }), ...datos[k.id], [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value } });
  const tope = (k) => (datos[k.id]?.fsc && k.params?.supMaxFsc) || k.sup_max;
  const fuera = (k) => sel[k.id] !== '' && ((k.sup_min != null && Number(sel[k.id]) < k.sup_min) || (tope(k) != null && Number(sel[k.id]) > tope(k)));
  return (<>
    <div className="programas" role="group" aria-label="Programas">
      {programas.map(([p, nombre]) => <button type="button" key={p} disabled={!recibe(p)} aria-pressed={activos.has(p)} className={activos.has(p) ? 'activo' : ''} onClick={() => alternarPrograma(p)}>{nombre}{!recibe(p) && ' · no recibe'}</button>)}
    </div>
    {programas.filter(([p]) => activos.has(p)).map(([p, nombre]) => (
      <fieldset key={p}><legend>{nombre}</legend>
        {fichas[p] && <p className="ficha">{fichas[p].pagos}</p>}
        {conceptos.filter((k) => k.programa === p && !k.params?.unidad).map((k) => {
          const d = datos[k.id] || {}, e = est[k.id], metodo = k.params?.metodo;
          return (
            <div className={`concepto ${k.id in sel ? 'elegido' : ''}`} key={k.id}>
              <label className="marca-linea"><input type="checkbox" checked={k.id in sel} onChange={() => alternar(k)} /> {k.nombre}</label>
              {k.id in sel && <label className="sup">Superficie <input type="number" min="0.1" step="0.1" required value={sel[k.id]} onChange={(ev) => setSel({ ...sel, [k.id]: ev.target.value })} /> ha</label>}
              {k.id in sel && <div className="propios">
                <p className="nota">De {k.sup_min ?? 'sin mínimo'} a {tope(k) ?? 'sin máximo'} hectáreas{k.monto ? `, ${pesos((d.fsc && k.params?.montoFsc) || k.monto)} por hectárea` : ''}.</p>
                {fuera(k) && <p className="error">La superficie está fuera de los límites del concepto.</p>}
                <div className="rejilla">
                  {k.params?.tipos && <Campo etiqueta="Tipo de plantación"><select value={d.tipo || ''} onChange={dato(k, 'tipo')} required><option value="">Elige</option>{k.params.tipos.map((t) => <option key={t}>{t}</option>)}</select></Campo>}
                  {k.clave?.endsWith('-MANT') && <Campo etiqueta="Año de establecimiento"><input type="number" min="1990" max="2100" value={d.anio ?? ''} onChange={dato(k, 'anio')} /></Campo>}
                  {metodo && <Campo etiqueta="Tipo de vegetación"><select value={d.zona || 'templada'} onChange={dato(k, 'zona')}>{ZONAS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></Campo>}
                  {metodo === 'cobertura' && <Campo etiqueta="Cobertura arbolada (%)" ayuda="Si la conoces."><input type="number" min="0" max="100" value={d.cobertura ?? ''} onChange={dato(k, 'cobertura')} /></Campo>}
                  {metodo === 'densidad' && <Campo etiqueta="Número de árboles en esa superficie" ayuda="Si lo conoces."><input type="number" min="0" value={d.arboles ?? ''} onChange={dato(k, 'arboles')} /></Campo>}
                  {p === 'PSAHEM' && <><Campo etiqueta="Año de convenio con CONAFOR" ayuda="Solo si recibe fondos concurrentes."><input type="number" min="2000" max="2100" value={d.conafor_anio ?? ''} onChange={dato(k, 'conafor_anio')} /></Campo>
                    {d.conafor_anio && <Campo etiqueta="Superficie en ese convenio (ha)"><input type="number" min="0" step="0.1" value={d.conafor_superficie ?? ''} onChange={dato(k, 'conafor_superficie')} /></Campo>}</>}
                </div>
                {k.params?.montoFsc && <label className="marca-linea"><input type="checkbox" checked={!!d.fsc} onChange={dato(k, 'fsc')} /> El predio tiene certificación FSC</label>}
                {e && e.densidad != null && !e.elegible && e.avisos.map((a) => <p className="aviso" key={a}>{a}</p>)}
                {e?.monto != null && <p className="estimado">Apoyo estimado: <b>{pesos(e.monto)}</b>{e.pagos.length > 1 ? ` en ${e.pagos.length} pagos` : e.pagos.length === 1 ? ' en un solo pago' : ''}.</p>}
              </div>}
            </div>);
        })}
      </fieldset>))}
  </>);
}
