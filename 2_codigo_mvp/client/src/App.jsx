import { useState } from 'react';
import { Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom';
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

const PERFILES = { ventanilla: 'Ventanilla', ejecutora: 'Instancia ejecutora', admin: 'Sistemas' };

export default function App() {
  const [s, setS] = useState(sesion.leer());
  const ir = useNavigate();
  const u = s?.usuario;
  const entrar = (datos) => { sesion.guardar(datos); setS(datos); ir(datos.usuario.perfil === 'admin' ? '/administracion' : '/solicitudes'); };
  const salir = async () => { await api('/logout', { metodo: 'POST' }).catch(() => {}); sesion.borrar(); setS(null); ir('/'); };
  const Privada = ({ perfiles, children }) => !u ? <Navigate to="/entrar" replace /> : perfiles && !perfiles.includes(u.perfil) ? <Navigate to="/solicitudes" replace /> : children;

  return (
    <>
      <header className="barra no-imprimir">
        <div className="barra-in">
          <NavLink to="/" className="marca"><span className="hoja" aria-hidden="true" />Apoyos forestales</NavLink>
          <nav>
            <NavLink to="/" end>Convocatoria</NavLink>
            {!u && <NavLink to="/solicitud-en-linea">Solicitud en línea</NavLink>}
            <NavLink to="/consulta">Consultar folio</NavLink>
            <NavLink to="/calculadora">Calculadora</NavLink>
            {u && <span className="sep" aria-hidden="true" />}
            {u && u.perfil !== 'admin' && <NavLink to="/solicitudes" end>Solicitudes</NavLink>}
            {u && u.perfil !== 'ventanilla' && <NavLink to="/configuracion">Configuración</NavLink>}
            {u && u.perfil !== 'ventanilla' && <NavLink to="/administracion">{u.perfil === 'admin' ? 'Usuarios y bitácora' : 'Bitácora'}</NavLink>}
          </nav>
          <div className="quien">
            {u ? <><span className="avatar" aria-hidden="true">{u.nombre[0]}</span><span className="nombre"><b>{u.nombre}</b><small>{PERFILES[u.perfil]}</small></span><button className="btn fantasma chico" onClick={salir}>Salir</button></>
               : <NavLink to="/entrar" className="btn chico">Entrar</NavLink>}
          </div>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/solicitud-en-linea" element={<Preregistro />} />
          <Route path="/consulta" element={<Consulta />} />
          <Route path="/calculadora" element={<Calculadora />} />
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
