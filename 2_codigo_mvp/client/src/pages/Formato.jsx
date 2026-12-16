import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Error } from './comunes.jsx';

// Formato oficial de la solicitud, completo y listo para imprimir y firmar. Reproduce el FO-PB-501A, versión 15 (FORM-001 a FORM-020): lleva todas sus secciones
// y solo llena las que corresponden a lo que se solicitó. Guardabosques tiene su propio formato, versión 1 de noviembre de 2025 (FORM-021).
// s: { folio, fecha, refrendo, tipo, nombre, formato, predio, municipio, localidad, certificado, conceptos: [{clave, programa, superficie, datos}], entregados: Set, recibio }
const X = ({ si }) => <b className="marca-x">( {si ? 'X' : ' '} )</b>;
const V = ({ children, ancho }) => <span className={`renglon ${ancho || ''}`}>{children ?? ' '}</span>;
const Ha = ({ v }) => <><V>{v ? v : null}</V> (ha)</>;
const corta = (s) => (s ? s.split('-').reverse().join('/') : '');

const DOCUMENTOS = [
  'Identificación oficial vigente con fotografía. (En caso de que la identificación no cuente con domicilio, presentar comprobante de domicilio, con vigencia no mayor a tres meses).', 'Clave Única de Registro de Población (CURP) actualizada.',
  'FO-PB-502 “Registro de Información de la persona solicitante y/o beneficiaria”.', 'Documento con el que acredita la legal propiedad o posesión del terreno.',
  'Para Ejidos y Comunidades: Acta de asamblea de incorporación a los Programas de PROBOSQUE, inscrita o presentada para su trámite ante el RAN.',
  'Para Ejidos y Comunidades: Acta de asamblea de elección vigente de los órganos de representación, inscrita o presentada para su trámite ante el RAN, o en su caso, credenciales vigentes expedidas por el RAN.',
  'Para Personas Jurídicas Colectivas: Documento que acredite la legal constitución protocolizado ante Notario Público, mismo que contendrá facultades de administración.',
  'Para Representante Legal: Documento vigente que acredite dicha representación, en su caso con facultades de administración y/o dominio.',
  'Proyecto Técnico de Restauración Forestal Integral físico o digital (RHF-Restauración Forestal Integral).',
  'Si cuenta con el registro de plantación, o se encuentra en trámite (Registro o Bitácora) (Capturando Carbono y Mantenimiento de Plantaciones Navideñas).', 'Certificado del Manejo Forestal (PSAHEM).',
];
const PFC = [['Maderable', 'Maderable'], ['Navideño', 'Navideño'], ['Agave', 'Agave'], ['Celulósico', 'Celulósico'], ['Dendroenergéticos', 'Dendroenergéticos'], ['Follaje', 'Follaje'], ['Biocombustible', 'Biocombustible'], ['Agroforestal', 'Agroforestal'], ['Otros', 'Otros']];
const GRUPOS = [['Grupos de mujeres y/o grupo de pueblos indígenas', 'Mujeres o pueblos indígenas'], ['Comunidad y/o grupo de personas que se autoreconocen como afromexicanas', 'Personas afromexicanas'],
  ['Personas con enfermedades crónico degenerativas', 'Personas con enfermedades crónico degenerativas'], ['Víctimas u ofendidas en delitos investigados o juzgados con perspectiva de género', 'Víctimas u ofendidas en delitos con perspectiva de género'],
  ['Repatriadas', 'Repatriadas'], ['Mujeres cuidadoras de hijas e hijos menores de edad, de mujeres privadas de su libertad por resolución judicial', 'Mujeres cuidadoras de hijas e hijos de mujeres privadas de su libertad']];

export default function Formato({ s }) {
  return s.conceptos.some((k) => k.programa === 'PEG') ? <Guardabosques s={s} /> : <Unica s={s} />;
}

function Unica({ s }) {
  const f = s.formato || {}, de = (clave) => s.conceptos.find((k) => k.clave === clave), suma = (p) => s.conceptos.filter((k) => k.programa === p).reduce((t, k) => t + Number(k.superficie || 0), 0) || null;
  const psa = s.conceptos.filter((k) => k.programa === 'PSAHEM'), conafor = psa.find((k) => k.datos?.conafor_anio)?.datos, pfc = de('PFC'), mant = de('PFC-MANT'), nav = de('NAV-MANT'), cc = de('CC'), nucleo = s.tipo === 'nucleo_agrario';
  const otro = f.otro_programa, supMant = (anio) => (mant && Number(mant.datos?.anio) === anio ? mant.superficie : null);
  return (
    <article className="formato">
      <header className="cabeza"><div><b>Secretaría del Campo</b><br />Protectora de Bosques del Estado de México</div><h1>Solicitud Única <small>(FO-PB-501-A)</small></h1></header>
      <table><tbody><tr><th>Fecha de recepción (dd/mm/aaaa)</th><td>{corta(s.fecha)}</td><th>Folio del programa ({s.ejercicio})</th><td className="mono">{s.folio}</td><th>Folios de refrendo / mantenimiento</th><td className="mono">{s.refrendo}</td></tr></tbody></table>

      <h2>I. Datos generales de la persona solicitante</h2>
      <table><tbody>
        <tr><th>I.1. Tipo de persona solicitante</th><td colSpan={3}>Propietario <X si={s.tipo === 'propietario'} /> Poseedor <X si={s.tipo === 'poseedor'} /> Núcleo agrario <X si={nucleo} /> Sociedad <X si={s.tipo === 'sociedad'} /> Otro: <V /></td></tr>
        <tr><th>I.2. Denominación o razón social</th><td colSpan={3}>{['nucleo_agrario', 'sociedad'].includes(s.tipo) ? s.nombre : ''}</td></tr>
        <tr><th>I.3. Persona solicitante / Presidente(a)</th><td>{nucleo ? f.presidente : s.tipo === 'sociedad' ? '' : s.nombre}</td><th>Secretario(a)</th><td>{f.secretario}</td></tr>
        <tr><th>Tesorero(a)</th><td>{f.tesorero}</td><th>Segunda persona beneficiaria</th><td>{f.segunda}</td></tr>
        <tr><th>I.4. ¿La persona solicitante forma parte de uno de estos grupos?</th><td colSpan={3} className="chica">{GRUPOS.map(([t, v]) => <span key={v}>{t} <X si={f.grupos?.includes(v)} />. </span>)}Ninguno <X si={!f.grupos?.length} /></td></tr>
      </tbody></table>

      <h2>II. Datos generales del predio</h2>
      <table><tbody>
        <tr><th>Nombre del predio (con base en la documentación legal)</th><td colSpan={3}>{s.predio}</td></tr>
        <tr><th>Municipio</th><td>{s.municipio}</td><th>Población o localidad</th><td>{s.localidad}</td></tr>
        <tr><th>Predio con PMF vigente</th><td>Sí <X si={f.pmf} /> No <X si={!f.pmf} /></td><th>Certificado</th><td>Sí <X si={s.certificado} /> No <X si={!s.certificado} /> Tipo: <V>{f.certificado_tipo}</V></td></tr>
      </tbody></table>

      <h2>III. Programa a solicitar</h2>
      <table className="programas-f"><tbody>
        <tr><th>a) Pago por Servicios Ambientales Hidrológicos del Estado de México (PSAHEM)</th><td>Superficie a incorporar a la convocatoria estatal: <Ha v={suma('PSAHEM')} /><br />
          Si es beneficiario de fondos concurrentes de PSA-CONAFOR indicar año de convenio: <V>{conafor?.conafor_anio}</V> y superficie: <Ha v={conafor?.conafor_superficie} /><br />Observaciones: <V ancho="largo" /></td></tr>
        <tr><th>b) Restauración Hidrológico-Forestal (RHF)</th><td>Superficie total a incorporar al programa: <Ha /><br />Restauración Forestal Integral, modalidad uno: <Ha /> Modalidad dos: <Ha /><br />
          Bosques de Agua: <Ha /> Preservación de Reforestaciones Establecidas: 2023 <Ha /> 2024 <Ha /> 2025 <Ha /></td></tr>
        <tr><th>c) Plantaciones Sustentables</th><td>Superficie total a incorporar al programa: <Ha v={suma('PLAN')} /><br />
          1. Plantación Forestal Comercial Maderable y No Maderable: <Ha v={pfc?.superficie} /><br />{PFC.map(([t, v]) => <span key={v}>{t}: <Ha v={pfc?.datos?.tipo === v ? pfc.superficie : null} /> </span>)}<br />
          2. Mantenimiento de Plantaciones Forestales Comerciales en sus conceptos de apoyo: <Ha v={mant && ![2023, 2024, 2025].includes(Number(mant.datos?.anio)) ? mant.superficie : null} /> 2023 <Ha v={supMant(2023)} /> 2024 <Ha v={supMant(2024)} /> 2025 <Ha v={supMant(2025)} /><br />
          3. Mantenimiento de Plantaciones Navideñas. Año de establecimiento: <V>{nav?.datos?.anio}</V> Superficie solicitada: <Ha v={nav?.superficie} /><br />
          El predio se encuentra beneficiado por otro programa federal, estatal o municipal, con el mismo propósito: Sí <X si={!!otro} /> Dónde: <V>{otro}</V> No <X si={!otro} /></td></tr>
        <tr><th>d) Capturando Carbono</th><td>Superficie total a incorporar al programa: <Ha v={cc?.superficie} /><br />Plantación Forestal Comercial: Maderable <Ha v={cc?.datos?.tipo === 'Plantación maderable' ? cc.superficie : null} /> Navideña <Ha v={cc?.datos?.tipo === 'Plantación navideña' ? cc.superficie : null} /> Reforestación <Ha v={cc?.datos?.tipo === 'Reforestación' ? cc.superficie : null} /></td></tr>
      </tbody></table>
      <p className="chica">*Cancelar los espacios no utilizados.</p>

      <h2 className="corte">Comprobante de recepción de solicitud y documentos para participar en los programas de PROBOSQUE conforme a Reglas de Operación y Convocatoria vigentes</h2>
      <table><tbody>
        <tr><th>Nombre del predio</th><td>{s.predio}</td><th rowSpan={2}>Recibió</th><td rowSpan={2}>{s.recibio || ''}<br /><small>Nombre, firma, fecha y sello de recepción</small></td></tr>
        <tr><th>Municipio</th><td>{s.municipio}</td></tr>
        <tr><th>Folio del programa</th><td className="mono">{s.folio}</td><th>Lugar de reunión y fecha para visita técnica de campo</th><td /></tr>
      </tbody></table>

      <h2 className="salto">IV. Documentación presentada con base en la Convocatoria y Reglas de Operación vigentes</h2>
      <table><tbody>{DOCUMENTOS.map((d, i) => <tr key={i}><td>{i + 1}. {d}</td><td className="equis">{s.entregados.has(i + 1) ? 'X' : ''}</td></tr>)}</tbody></table>
      <p className="chica">Nota: los requisitos del número 1 al 8 aplican para todos los programas. En el caso de solicitar únicamente refrendos, y si la documentación legal obra en los archivos de PROBOSQUE y no excede 3 años, solo se presenta la solicitud única, la CURP actualizada y, en su caso, la documentación legal actualizada, mencionando el folio del expediente donde se ubica.</p>
      <p><b>Declaratoria de no litigio ni condicionante.</b> Bajo protesta de decir verdad, manifiesto que el predio descrito en esta solicitud, no presenta problemas de litigio de cualquier índole, ni gravamen, así mismo manifiesto que la documentación que se presenta no es apócrifa o falsa, ni se cuenta con problemas de representación, ni conflictos sociales, además de no tener como condicionante por parte de las autoridades en materia forestal, la restauración de la superficie que se propone, derivado de autorizaciones de aprovechamiento forestal, de cambio de uso del suelo o de cualquier otro tipo, así como pago por servicios ambientales por concepto de captura de carbono de otras dependencias gubernamentales o no gubernamentales.</p>
      <p>Observaciones a los documentos presentados por la persona solicitante: <V ancho="largo">{f.observaciones}</V></p>
      <p className="chica">De este anexo se otorga a la persona solicitante comprobante de la recepción de la solicitud con firma y sello de la Delegación. La Protectora de Bosques del Estado de México (PROBOSQUE) no cubrirá los costos por las gestiones para la integración y registro de la solicitud. La recepción de las solicitudes y su documentación anexa, no implicará compromiso alguno para el otorgamiento de los apoyos, toda vez que serán objeto de posterior validación y aprobación en campo y gabinete, conforme a los criterios técnicos y jurídicos establecidos.</p>
      <div className="firmas-f">{(nucleo ? [f.presidente, f.secretario, f.tesorero] : [s.nombre, '', '']).map((n, i) => <div key={i}>{n || ' '}<br /><small>Nombre, cargo y firma</small></div>)}</div>
      <div className="firmas-f"><div>&nbsp;<br /><small>Sello de ejido o comunidad</small></div><div>{s.recibio || ' '}<br /><small>Nombre y firma de quien recibe la solicitud</small></div><div>&nbsp;<br /><small>Sello de la Delegación Regional Forestal</small></div></div>
      <footer><b>El trámite es gratuito.</b> Este programa es público, ajeno a cualquier partido político. Queda prohibido su uso para fines distintos al desarrollo social. Versión: 15 · Revisión: 29 de enero de 2026.</footer>
    </article>
  );
}

const DOCS_PERSONA = [
  'Identificación oficial vigente con fotografía. (En caso de que la identificación no cuente con domicilio, presentar comprobante de domicilio, con vigencia no mayor a tres meses).', 'Clave Única de Registro de Población (CURP) actualizada.',
  'Copia del acta de nacimiento certificada.', 'Credencial del RAN (representantes) o certificado parcelario (expedido a nombre de la persona propuesta como Guardabosque) o constancia de pertenecer a un núcleo agrario, comunidad o pueblo originario (emitida por la mesa directiva).',
  'Informe de no antecedentes penales, expedido por la FGJEM que no exceda una vigencia de 90 días naturales.', 'Certificado médico que no exceda de 90 días naturales.', 'Comprobante de domicilio que no exceda de 90 días naturales.',
  'Contrato de Adhesión para realizar la función de Guardabosque.', 'Fotografía tamaño infantil reciente (digital en formato jpg, tamaño 160*200 pixeles).',
];
const DOCS_NUCLEO = [
  'Documento con el que acredita la legal propiedad o posesión del terreno.', 'Acta de asamblea de elección de órganos de representación inscrita ante el RAN.', 'Acta de asamblea en la que se designe la persona propuesta para fungir como Guardabosque.',
  'Escrito libre bajo protesta de decir verdad de la no existencia de conflictos internos en el núcleo agrario, comunidad y pueblo originario.', 'Carta firmada por los integrantes del comisariado donde manifiestan que no cuentan con sanciones administrativas o adeudo con PROBOSQUE.',
  'Carta compromiso de protección de afluentes.',
];
// Sexo y edad salen de la CURP: la letra 11 y la fecha de nacimiento; la 17 es una letra en las personas nacidas desde 2000.
function deCurp(curp = '', fecha) {
  if (!/^[A-Z]{4}\d{6}[HM]/.test(curp)) return {};
  const [a, m, d] = [4, 6, 8].map((i) => Number(curp.slice(i, i + 2))), anio = (/[A-Z]/.test(curp[16] || '') ? 2000 : 1900) + a, [x, y, z] = (fecha || new Date().toISOString().slice(0, 10)).split('-').map(Number);
  return { sexo: curp[10], edad: x - anio - (y < m || (y === m && z < d) ? 1 : 0) };
}
const Documentos = ({ lista, desde, s }) => (
  <table><thead><tr><th>Documentación presentada con base en la Convocatoria y Reglas de Operación vigentes</th><th className="equis">Sí</th><th className="equis">No</th></tr></thead>
    <tbody>{lista.map((d, i) => { const si = s.entregados.has(100 + desde + i); return <tr key={i}><td>{desde + i}. {d}</td><td className="equis">{si ? 'X' : ''}</td><td className="equis">{s.recibio && !si ? 'X' : ''}</td></tr>; })}</tbody></table>
);

function Guardabosques({ s }) {
  const f = s.formato || {}, { sexo, edad } = deCurp(f.propuesta_curp, s.fecha), firma = (nombre, cargo) => <div key={cargo}>{nombre || ' '}<br /><small>Nombre, cargo y firma{cargo && <><br />{cargo}</>}</small></div>;
  return (
    <article className="formato">
      <header className="cabeza"><div><b>Secretaría del Campo</b><br />Protectora de Bosques del Estado de México</div><h1>Solicitud Única <small>(Programa Estatal de Guardabosques)</small></h1></header>
      <table><tbody><tr><th>Fecha de recepción (dd/mm/aaaa)</th><td>{corta(s.fecha)}</td><th>Delegación Regional Forestal</th><td>{s.delegacion_nombre}</td><th>Folio del programa ({s.ejercicio})</th><td className="mono">{s.folio}</td></tr></tbody></table>

      <h2>Datos generales de la persona propuesta como Guardabosque designada por las autoridades de núcleos agrarios, comunidades y pueblos originarios</h2>
      <table><thead><tr><th>Nombre</th><th>Primer apellido</th><th>Segundo apellido</th></tr></thead><tbody><tr><td>{f.propuesta_nombre || f.propuesta}</td><td>{f.propuesta_ap1}</td><td>{f.propuesta_ap2}</td></tr></tbody></table>
      <table><tbody>
        <tr><th>Identificación</th><td>{f.identificacion}</td><th>Número de la identificación</th><td>{f.identificacion_numero}</td></tr>
        <tr><th>CURP</th><td className="mono">{f.propuesta_curp}</td><th>Nacionalidad</th><td>{f.nacionalidad}</td></tr>
        <tr><th>Sexo y edad</th><td>H <X si={sexo === 'H'} /> M <X si={sexo === 'M'} /> Edad: <V>{edad}</V></td><th>Sabe leer y escribir</th><td>Sí <X si={f.lee !== false} /> No <X si={f.lee === false} /></td></tr>
        <tr><th>Domicilio</th><td colSpan={3}>{f.domicilio}</td></tr>
        <tr><th>¿La persona solicitante forma parte de uno de estos grupos?</th><td colSpan={3}>{['Mujeres o grupo de mujeres', 'Pueblos indígenas', 'Comunidad afromexicana', 'Jóvenes o grupo de jóvenes'].map((g) => <span key={g}>{g} <X si={f.grupos?.includes(g)} /> </span>)}Ninguno <X si={!f.grupos?.length} /></td></tr>
      </tbody></table>
      <Documentos lista={DOCS_PERSONA} desde={1} s={s} />

      <h2>Datos generales del núcleo agrario, comunidad o pueblo originario</h2>
      <table><tbody>
        <tr><th>Nombre del núcleo agrario</th><td>{s.nombre}</td><th>Nombre del predio (con base en la documentación legal)</th><td>{s.predio}</td></tr>
        <tr><th>Municipio</th><td>{s.municipio}</td><th>Población o localidad</th><td>{s.localidad}</td></tr>
        <tr><th>Predio con PMF vigente</th><td>Sí <X si={f.pmf} /> No <X si={!f.pmf} /> Certificado <X si={s.certificado} /></td><th>Vigencia de la asamblea solicitante</th><td>{f.vigencia}</td></tr>
        <tr><th>Cuenta con apoyo otorgado por PROBOSQUE</th><td colSpan={3}>Sí <X si={!!f.otro_programa} /> No <X si={!f.otro_programa} /> Cuál: <V ancho="largo">{f.otro_programa}</V></td></tr>
      </tbody></table>
      <Documentos lista={DOCS_NUCLEO} desde={10} s={s} />

      <h2>Programa a solicitar</h2>
      <table><tbody><tr><td>a) Programa Estatal de Guardabosques. Superficie forestal a vigilar: <Ha v={f.superficie_vigilar} /></td></tr></tbody></table>
      <p className="chica">Si se determina que para alguna solicitud es necesario que se presente nuevamente la documentación o se requiere de información o documentos complementarios durante el ejercicio fiscal correspondiente, se le notificará a la persona solicitante a través de la Delegación Regional Forestal correspondiente, dicha determinación.</p>
      <p><b>Declaratoria de no litigio ni condicionante.</b> Bajo protesta de decir verdad, manifiesto que el predio descrito en esta solicitud, no presenta problemas de litigio de cualquier índole, ni gravamen, así mismo manifiesto que la documentación que se presenta no es apócrifa o falsa, ni se cuenta con problemas de representación, ni conflictos sociales.</p>
      <p>Observaciones a los documentos presentados por la persona solicitante: <V ancho="largo">{f.observaciones}</V></p>
      <p className="chica">De este anexo se otorga a la persona solicitante comprobante de la recepción de la solicitud con firma y sello de la Delegación. Si la solicitud única no es aprobada la Protectora de Bosques del Estado de México (PROBOSQUE) no cubrirá los costos por las gestiones para la integración y registro de la solicitud; en el caso de ser aprobado el apoyo solicitado, se podrán considerar parte de los recursos de dicho pago, para recuperar los costos por la gestión de la solicitud. La recepción de las solicitudes y su documentación anexa, no implicará compromiso alguno para el otorgamiento de los apoyos del Programa, toda vez que serán objeto de posterior validación y aprobación, conforme a los criterios técnicos y jurídicos establecidos.</p>
      <div className="firmas-f">{firma(f.presidente, 'Presidente')}{firma(f.secretario, 'Secretario')}{firma(f.tesorero, 'Tesorero')}</div>
      <div className="firmas-f">{firma(f.propuesta || [f.propuesta_nombre, f.propuesta_ap1, f.propuesta_ap2].filter(Boolean).join(' '), 'Persona propuesta como Guardabosque')}{firma(s.recibio, 'De quien recibe la solicitud')}{firma('', 'Titular de la Delegación Regional Forestal')}</div>

      <h2 className="corte">Comprobante de recepción de solicitud y documentos para participar en el Programa Estatal de Guardabosques, conforme a Reglas de Operación y Convocatoria vigentes</h2>
      <table><tbody>
        <tr><th>Nombre del núcleo agrario, comunidad o pueblo originario</th><td>{s.nombre}</td><th rowSpan={3}>Recibió</th><td rowSpan={3}>{s.recibio || ''}<br /><small>Nombre, firma, fecha y sello de recepción</small></td></tr>
        <tr><th>Municipio</th><td>{s.municipio}</td></tr><tr><th>Folio del programa</th><td className="mono">{s.folio}</td></tr>
        <tr><th>Observaciones</th><td colSpan={3} /></tr>
      </tbody></table>
      <footer><b>El trámite es gratuito.</b> Este programa es público, ajeno a cualquier partido político. Queda prohibido su uso para fines distintos al desarrollo social. Versión: 1 · Revisión: noviembre de 2025.</footer>
    </article>
  );
}

// El formato de una solicitud ya recibida.
export function FormatoSolicitud() {
  const { id } = useParams(), [s, setS] = useState(null), [error, setError] = useState('');
  useEffect(() => { api(`/solicitudes/${id}`).then(setS).catch((x) => setError(x.message)); }, [id]);
  if (!s) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const recepcion = s.acuses.find((a) => a.tipo === 'recepcion');
  return (<>
    <div className="fila entre no-imprimir"><Link to={`/solicitudes/${id}`}>← {s.folio}</Link><button className="btn" onClick={() => window.print()}>Imprimir</button></div>
    <Formato s={{ ...s, nombre: s.persona, fecha: s.fecha_recepcion, refrendo: s.refrendo_folio, recibio: recepcion && `${recepcion.emisor} · ${recepcion.codigo}`, entregados: new Set(s.documentos.filter((d) => d.entregado).map((d) => d.numero)) }} />
  </>);
}
