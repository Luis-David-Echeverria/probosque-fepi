import { useState } from 'react';
import { api } from '../api.js';
import { Campo, Error } from './comunes.jsx';

// Cuenta de la persona solicitante: se crea con un folio propio y la clave del pre-registro o la CURP.
export default function CrearCuenta({ alEntrar }) {
  const [f, setF] = useState({ folio: '', clave: '', usuario: '', contrasena: '' }), [error, setError] = useState('');
  const pon = (campo, mayus) => (e) => setF({ ...f, [campo]: mayus ? e.target.value.toUpperCase() : e.target.value });
  const enviar = async (e) => { e.preventDefault(); setError(''); try { alEntrar(await api('/publico/cuenta', { metodo: 'POST', cuerpo: f })); } catch (x) { setError(x.message); } };
  return (
    <section className="angosto">
      <h1>Crear mi cuenta</h1>
      <form className="tarjeta" onSubmit={enviar}>
        <Campo etiqueta="Folio de tu solicitud"><input autoFocus value={f.folio} onChange={pon('folio', true)} placeholder="PB2601001" required /></Campo>
        <Campo etiqueta="Tu clave de pre-registro o CURP"><input value={f.clave} maxLength={18} onChange={pon('clave', true)} required /></Campo>
        <Campo etiqueta="Usuario"><input autoComplete="username" value={f.usuario} onChange={pon('usuario')} required /></Campo>
        <Campo etiqueta="Contraseña" ayuda="Al menos 8 caracteres."><input type="password" autoComplete="new-password" minLength={8} value={f.contrasena} onChange={pon('contrasena')} required /></Campo>
        <Error texto={error} />
        <button className="btn">Crear cuenta</button>
      </form>
    </section>
  );
}
