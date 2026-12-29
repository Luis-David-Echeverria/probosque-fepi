import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Campo, Error, Persona, nombreCompleto } from './comunes.jsx';
const PERFILES = { ventanilla: 'Ventanilla', tecnico: 'Técnico de campo', ejecutora: 'Instancia ejecutora', area: 'Área responsable del programa', juridica: 'Unidad Jurídica', finanzas: 'Administración y Finanzas', admin: 'Sistemas' };
export default function Administracion({ usuario }) {
  const [usuarios, setUsuarios] = useState([]); const [bit, setBit] = useState([]); const [dels, setDels] = useState([]); const [error, setError] = useState('');
  const [f, setF] = useState({ usuario: '', persona: {}, clave: '', perfil: 'ventanilla', delegacion: '01' });
  const admin = usuario.perfil === 'admin';
  const cargar = () => { if (admin) api('/usuarios').then(setUsuarios).catch((x) => setError(x.message)); api('/bitacora').then(setBit).catch((x) => setError(x.message)); };
  useEffect(() => { cargar(); api('/catalogos').then((c) => setDels(c.delegaciones)).catch(() => {}); }, []);
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.value });
  const crear = async (e) => { e.preventDefault(); setError(''); try { await api('/usuarios', { metodo: 'POST', cuerpo: { ...f, nombre: nombreCompleto(f.persona) } }); setF({ ...f, usuario: '', persona: {}, clave: '' }); cargar(); } catch (x) { setError(x.message); } };
  const nombreDel = (c) => dels.find((d) => d.clave === c)?.nombre || '—';
  return (
    <section>
      <h1>{admin ? 'Usuarios y bitácora' : 'Bitácora'}</h1>
      <Error texto={error} />
      {admin && <div className="tarjeta">
        <h2>Usuarios</h2>
        <table className="tabla"><thead><tr><th>Usuario</th><th>Nombre</th><th>Perfil</th><th>Delegación</th></tr></thead>
          <tbody>{usuarios.map((u) => <tr key={u.id}><td className="mono">{u.usuario}</td><td>{u.nombre}</td><td>{PERFILES[u.perfil] || 'Solicitante'}</td><td>{u.delegacion ? nombreDel(u.delegacion) : 'Todas'}</td></tr>)}</tbody></table>
        <form onSubmit={crear}>
          <Persona etiqueta="Nuevo usuario" valor={f.persona} alCambiar={(persona) => setF({ ...f, persona })} obligatorio />
          <div className="rejilla">
          <Campo etiqueta="Usuario"><input value={f.usuario} onChange={pon('usuario')} required /></Campo>
          <Campo etiqueta="Contraseña" ayuda="Mínimo 8 caracteres."><input type="password" autoComplete="new-password" value={f.clave} onChange={pon('clave')} required /></Campo>
          <Campo etiqueta="Perfil"><select value={f.perfil} onChange={pon('perfil')}>{Object.entries(PERFILES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
          {['ventanilla', 'tecnico'].includes(f.perfil) && <Campo etiqueta="Delegación"><select value={f.delegacion} onChange={pon('delegacion')}>{dels.map((d) => <option key={d.clave} value={d.clave}>{d.nombre}</option>)}</select></Campo>}
          </div>
          <div className="fila fin"><button className="btn">Crear usuario</button></div>
        </form>
      </div>}
      <div className="tarjeta sin-relleno">
        <table className="tabla"><thead><tr><th>Fecha y hora</th><th>Usuario</th><th>Acción</th><th>Sobre</th><th>Detalle</th></tr></thead>
          <tbody>{bit.map((b) => <tr key={b.id}><td>{new Date(b.fecha).toLocaleString('es-MX')}</td><td>{b.usuario}</td><td>{b.accion}</td><td>{b.entidad} <span className="mono">{b.entidad_id}</span></td><td className="gris">{b.detalle}</td></tr>)}</tbody></table>
        {bit.length === 0 && <p className="nota relleno">Todavía no hay movimientos.</p>}
      </div>
    </section>
  );
}
