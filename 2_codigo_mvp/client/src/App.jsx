import { Suspense, lazy, useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api, sesion } from './api.js';
import Inicio from './pages/Inicio.jsx';
import Consulta from './pages/Consulta.jsx';
import Calculadora from './pages/Calculadora.jsx';
import Preregistro from './pages/Preregistro.jsx';
import Entrar from './pages/Entrar.jsx';
import Bandeja from './pages/Bandeja.jsx';
import Nueva from './pages/Nueva.jsx';
import Solicitud from './pages/Solicitud.jsx';
import Configuracion, { EditarConvocatoria } from './pages/Configuracion.jsx';
import Convocatoria, { ProgramaPublico } from './pages/Convocatoria.jsx';
import Administracion from './pages/Administracion.jsx';
import Dictamen from './pages/Dictamen.jsx';
import Comite, { Acta } from './pages/Comite.jsx';
import Padron from './pages/Padron.jsx';
import Informe from './pages/Informe.jsx';
import { FormatoSolicitud } from './pages/Formato.jsx';
import Resultados from './pages/Resultados.jsx';
import Tablero from './pages/Tablero.jsx';
import Apoyos from './pages/Apoyos.jsx';
import Verificar from './pages/Verificar.jsx';
import Visitas from './pages/Visitas.jsx';
import CrearCuenta from './pages/CrearCuenta.jsx';
import Nomina from './pages/Nomina.jsx';
import MiCuenta from './pages/MiCuenta.jsx';
const MasaForestal = lazy(() => import('./pages/MasaForestal.jsx'));   // trae el mapa y los límites municipales: se carga solo al abrirla

// Título de la pestaña según la pantalla, para quien navega con lector de pantalla o con varias pestañas.
const TITULOS = [['/solicitud-en-linea', 'Solicitud en línea'], ['/consulta', 'Consultar folio'], ['/calculadora', 'Calculadora'], ['/masa-forestal', 'Masa forestal'], ['/entrar', 'Entrar'], ['/resultados', 'Resultados'], ['/dictamen', 'Dictaminación'], ['/comite', 'Comité'], ['/padron', 'Padrón'], ['/informe', 'Informe anual'], ['/tablero', 'Tablero'], ['/apoyos', 'Apoyos aprobados'], ['/visitas', 'Visitas en campo'], ['/nomina', 'Nómina de pagos'], ['/mi-cuenta', 'Mi cuenta'], ['/cuenta/crear', 'Crear mi cuenta'], ['/verificar', 'Verificar un acuse'], ['/solicitudes/nueva', 'Nueva solicitud'],
  ['/solicitudes', 'Solicitudes'], ['/configuracion', 'Convocatorias'], ['/administracion', 'Usuarios y bitácora'], ['/programas', 'Programa'], ['/convocatorias', 'Convocatoria'], ['/', 'Programas']];
const PERFILES = { solicitante: 'Solicitante', tecnico: 'Técnico de campo', ventanilla: 'Ventanilla', ejecutora: 'Instancia ejecutora', admin: 'Sistemas', area: 'Área responsable', juridica: 'Unidad Jurídica', finanzas: 'Administración y Finanzas' };
const INICIO = { solicitante: '/mi-cuenta', tecnico: '/visitas', ventanilla: '/solicitudes', ejecutora: '/tablero', admin: '/administracion', area: '/dictamen', juridica: '/dictamen', finanzas: '/apoyos' };

export default function App() {
  const [s, setS] = useState(sesion.leer());
  const ir = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { document.title = `${TITULOS.find(([r]) => pathname.startsWith(r))[1]} · Apoyos forestales PROBOSQUE`; }, [pathname]);
  const u = s?.usuario, es = (...perfiles) => !!u && perfiles.includes(u.perfil);
  const entrar = (datos) => { sesion.guardar(datos); setS(datos); ir(INICIO[datos.usuario.perfil]); };
  const salir = async () => { await api('/logout', { metodo: 'POST' }).catch(() => {}); sesion.borrar(); setS(null); ir('/'); };
  const Privada = ({ perfiles, children }) => !u ? <Navigate to="/entrar" replace /> : perfiles && !perfiles.includes(u.perfil) ? <Navigate to={INICIO[u.perfil]} replace /> : children;

  return (
    <>
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <header className="barra no-imprimir">
        <div className="barra-in">
          <NavLink to="/" className="marca"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 6.5 9h3L5 15.5h3.5L4 21h6.5v2h3v-2H20l-4.5-5.5H19L14.5 9h3z" fill="#1f5c3f" /></svg>Apoyos forestales</NavLink>
          <nav>
            <NavLink to="/" end>Programas</NavLink>
            {!u && <NavLink to="/solicitud-en-linea">Solicitud en línea</NavLink>}
            {!u && <NavLink to="/consulta">Consultar folio</NavLink>}
            <NavLink to="/resultados">Resultados</NavLink>
            <NavLink to="/masa-forestal">Masa forestal</NavLink>
            {!u && <NavLink to="/verificar">Verificar acuse</NavLink>}
            {u && <span className="sep" aria-hidden="true" />}
            {es('ejecutora') && <NavLink to="/tablero">Tablero</NavLink>}
            {es('ejecutora', 'admin') && <NavLink to="/configuracion">Convocatorias</NavLink>}
            {es('solicitante') && <NavLink to="/mi-cuenta">Mi cuenta</NavLink>}
            {es('tecnico') && <NavLink to="/visitas">Visitas</NavLink>}
            {es('ventanilla', 'ejecutora') && <NavLink to="/solicitudes" end>Solicitudes</NavLink>}
            {es('area', 'juridica', 'ejecutora') && <NavLink to="/dictamen">Dictaminación</NavLink>}
            {es('area') && <NavLink to="/calculadora">Calculadora</NavLink>}
            {es('area', 'ejecutora') && <NavLink to="/comite">Comité</NavLink>}
            {es('ventanilla', 'area', 'finanzas', 'ejecutora') && <NavLink to="/apoyos">Apoyos</NavLink>}
            {es('finanzas', 'ejecutora') && <NavLink to="/nomina">Nómina</NavLink>}
            {es('area', 'juridica', 'ejecutora') && <NavLink to="/padron">Padrón</NavLink>}
            {es('ejecutora') && <NavLink to="/informe">Informe</NavLink>}
            {es('ejecutora', 'admin') && <NavLink to="/administracion">{u.perfil === 'admin' ? 'Usuarios y bitácora' : 'Bitácora'}</NavLink>}
          </nav>
          <div className="quien">
            {u ? <><span className="avatar" aria-hidden="true">{u.nombre[0]}</span><span className="nombre"><b>{u.nombre}</b><small>{PERFILES[u.perfil]}</small></span><button className="btn fantasma chico" onClick={salir}>Salir</button></>
               : <NavLink to="/entrar" className="btn chico">Entrar</NavLink>}
          </div>
        </div>
      </header>
      <main id="contenido">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/programas/:clave" element={<ProgramaPublico />} />
          <Route path="/convocatorias/:id" element={<Convocatoria />} />
          <Route path="/solicitud-en-linea" element={<Preregistro />} />
          <Route path="/consulta" element={<Consulta />} />
          <Route path="/calculadora" element={<Privada perfiles={['area']}><Calculadora /></Privada>} />
          <Route path="/resultados" element={<Resultados />} />
          <Route path="/masa-forestal" element={<Suspense fallback={null}><MasaForestal /></Suspense>} />
          <Route path="/verificar" element={<Verificar />} />
          <Route path="/verificar/:codigo" element={<Verificar />} />
          <Route path="/apoyos" element={<Privada perfiles={['ventanilla', 'area', 'finanzas', 'ejecutora']}><Apoyos usuario={u} /></Privada>} />
          <Route path="/dictamen" element={<Privada perfiles={['area', 'juridica', 'ejecutora']}><Dictamen usuario={u} /></Privada>} />
          <Route path="/comite" element={<Privada perfiles={['area', 'ejecutora']}><Comite usuario={u} /></Privada>} />
          <Route path="/comite/sesiones/:id" element={<Privada perfiles={['area', 'ejecutora']}><Acta usuario={u} /></Privada>} />
          <Route path="/padron" element={<Privada perfiles={['area', 'juridica', 'ejecutora']}><Padron /></Privada>} />
          <Route path="/informe" element={<Privada perfiles={['ejecutora']}><Informe /></Privada>} />
          <Route path="/tablero" element={<Privada perfiles={['ejecutora', 'admin']}><Tablero /></Privada>} />
          <Route path="/entrar" element={<Entrar alEntrar={entrar} />} />
          <Route path="/solicitudes" element={<Privada perfiles={['ventanilla', 'ejecutora']}><Bandeja usuario={u} /></Privada>} />
          <Route path="/solicitudes/nueva" element={<Privada perfiles={['ventanilla']}><Nueva usuario={u} /></Privada>} />
          <Route path="/solicitudes/:id/editar" element={<Privada perfiles={['ventanilla']}><Nueva usuario={u} /></Privada>} />
          <Route path="/solicitudes/:id/formato" element={<Privada perfiles={['ventanilla', 'ejecutora', 'area', 'juridica']}><FormatoSolicitud /></Privada>} />
          <Route path="/solicitudes/:id" element={<Privada perfiles={['ventanilla', 'tecnico', 'ejecutora', 'area', 'juridica']}><Solicitud usuario={u} /></Privada>} />
          <Route path="/cuenta/crear" element={<CrearCuenta alEntrar={entrar} />} />
          <Route path="/mi-cuenta" element={<Privada perfiles={['solicitante']}><MiCuenta /></Privada>} />
          <Route path="/nomina" element={<Privada perfiles={['finanzas', 'ejecutora']}><Nomina usuario={u} /></Privada>} />
          <Route path="/visitas" element={<Privada perfiles={['tecnico']}><Visitas /></Privada>} />
          <Route path="/configuracion" element={<Privada perfiles={['ejecutora', 'admin']}><Configuracion /></Privada>} />
          <Route path="/configuracion/:id" element={<Privada perfiles={['ejecutora', 'admin']}><EditarConvocatoria /></Privada>} />
          <Route path="/administracion" element={<Privada perfiles={['ejecutora', 'admin']}><Administracion usuario={u} /></Privada>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
