import { useEffect, useState } from 'react';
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
import Configuracion from './pages/Configuracion.jsx';
import Administracion from './pages/Administracion.jsx';
import Dictamen from './pages/Dictamen.jsx';
import Asignacion from './pages/Asignacion.jsx';
import Resultados from './pages/Resultados.jsx';
import Tablero from './pages/Tablero.jsx';
import Apoyos from './pages/Apoyos.jsx';
import Verificar from './pages/Verificar.jsx';

// Título de la pestaña según la pantalla, para quien navega con lector de pantalla o con varias pestañas.
const TITULOS = [['/solicitud-en-linea', 'Solicitud en línea'], ['/consulta', 'Consultar folio'], ['/calculadora', 'Calculadora'], ['/entrar', 'Entrar'], ['/resultados', 'Resultados'], ['/dictamen', 'Dictaminación'], ['/asignacion', 'Asignación de apoyos'], ['/tablero', 'Tablero'], ['/apoyos', 'Apoyos aprobados'], ['/verificar', 'Verificar un acuse'], ['/solicitudes/nueva', 'Nueva solicitud'],
  ['/solicitudes', 'Solicitudes'], ['/configuracion', 'Configuración'], ['/administracion', 'Usuarios y bitácora'], ['/', 'Convocatoria']];
const PERFILES = { ventanilla: 'Ventanilla', ejecutora: 'Instancia ejecutora', admin: 'Sistemas', area: 'Área responsable', juridica: 'Unidad Jurídica', finanzas: 'Administración y Finanzas' };
const INICIO = { ventanilla: '/solicitudes', ejecutora: '/tablero', admin: '/administracion', area: '/dictamen', juridica: '/dictamen', finanzas: '/apoyos' };

export default function App() {
  const [s, setS] = useState(sesion.leer());
  const ir = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { document.title = `${TITULOS.find(([r]) => pathname.startsWith(r))[1]} · Apoyos forestales PROBOSQUE`; }, [pathname]);
  const u = s?.usuario;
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
            <NavLink to="/" end>Convocatoria</NavLink>
            {!u && <NavLink to="/solicitud-en-linea">Solicitud en línea</NavLink>}
            <NavLink to="/consulta">Consultar folio</NavLink>
            <NavLink to="/resultados">Resultados</NavLink>
            {!u && <NavLink to="/verificar">Verificar acuse</NavLink>}
            <NavLink to="/calculadora">Calculadora</NavLink>
            {u && <span className="sep" aria-hidden="true" />}
            {u?.perfil === 'ejecutora' && <NavLink to="/tablero">Tablero</NavLink>}
            {u && ['ventanilla', 'ejecutora'].includes(u.perfil) && <NavLink to="/solicitudes" end>Solicitudes</NavLink>}
            {u && ['area', 'juridica', 'ejecutora'].includes(u.perfil) && <NavLink to="/dictamen">Dictaminación</NavLink>}
            {u?.perfil === 'ejecutora' && <NavLink to="/asignacion">Asignación</NavLink>}
            {u && ['ventanilla', 'area', 'finanzas', 'ejecutora'].includes(u.perfil) && <NavLink to="/apoyos">Apoyos</NavLink>}
            {u && ['ejecutora', 'admin'].includes(u.perfil) && <NavLink to="/configuracion">Configuración</NavLink>}
            {u && ['ejecutora', 'admin'].includes(u.perfil) && <NavLink to="/administracion">{u.perfil === 'admin' ? 'Usuarios y bitácora' : 'Bitácora'}</NavLink>}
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
          <Route path="/solicitud-en-linea" element={<Preregistro />} />
          <Route path="/consulta" element={<Consulta />} />
          <Route path="/calculadora" element={<Calculadora />} />
          <Route path="/resultados" element={<Resultados />} />
          <Route path="/verificar" element={<Verificar />} />
          <Route path="/verificar/:codigo" element={<Verificar />} />
          <Route path="/apoyos" element={<Privada perfiles={['ventanilla', 'area', 'finanzas', 'ejecutora']}><Apoyos usuario={u} /></Privada>} />
          <Route path="/dictamen" element={<Privada perfiles={['area', 'juridica', 'ejecutora']}><Dictamen usuario={u} /></Privada>} />
          <Route path="/asignacion" element={<Privada perfiles={['ejecutora']}><Asignacion /></Privada>} />
          <Route path="/tablero" element={<Privada perfiles={['ejecutora', 'admin']}><Tablero /></Privada>} />
          <Route path="/entrar" element={<Entrar alEntrar={entrar} />} />
          <Route path="/solicitudes" element={<Privada perfiles={['ventanilla', 'ejecutora']}><Bandeja usuario={u} /></Privada>} />
          <Route path="/solicitudes/nueva" element={<Privada perfiles={['ventanilla']}><Nueva usuario={u} /></Privada>} />
          <Route path="/solicitudes/:id" element={<Privada perfiles={['ventanilla', 'ejecutora']}><Solicitud usuario={u} /></Privada>} />
          <Route path="/configuracion" element={<Privada perfiles={['ejecutora', 'admin']}><Configuracion /></Privada>} />
          <Route path="/administracion" element={<Privada perfiles={['ejecutora', 'admin']}><Administracion usuario={u} /></Privada>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
