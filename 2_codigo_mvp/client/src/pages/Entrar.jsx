import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Campo, Error } from './comunes.jsx';
export default function Entrar({ alEntrar }) {
  const [f, setF] = useState({ usuario: '', clave: '' }); const [error, setError] = useState('');
  const enviar = async (e) => { e.preventDefault(); setError(''); try { alEntrar(await api('/login', { metodo: 'POST', cuerpo: f })); } catch (x) { setError(x.message); } };
  return (
    <section className="angosto">
      <h1>Entrar</h1>
      <form className="tarjeta" onSubmit={enviar}>
        <Campo etiqueta="Usuario"><input autoFocus autoComplete="username" value={f.usuario} onChange={(e) => setF({ ...f, usuario: e.target.value })} /></Campo>
        <Campo etiqueta="Contraseña"><input type="password" autoComplete="current-password" value={f.clave} onChange={(e) => setF({ ...f, clave: e.target.value })} /></Campo>
        <Error texto={error} />
        <button className="btn">Entrar</button>
      </form>
      <p><Link to="/cuenta/crear">Crear mi cuenta de solicitante</Link></p>
    </section>
  );
}
