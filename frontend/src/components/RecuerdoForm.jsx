import React, { useState } from 'react';
import '../css/recuerdos.css';

const RecuerdoForm = ({ onSubmit, recuerdo }) => {
  const [titulo, setTitulo] = useState(recuerdo?.titulo || '');
  const [mensaje, setMensaje] = useState(recuerdo?.mensaje_cifrado || '');
  const [enlace, setEnlace] = useState(recuerdo?.enlace_privado || '');
  const [estado, setEstado] = useState(recuerdo?.estado || 'borrador');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ titulo, mensaje_cifrado: mensaje, enlace_privado: enlace, estado });
  };

  return (
    <form onSubmit={handleSubmit} className="recuerdo-form">
      <input value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Título" required />
      <textarea value={mensaje} onChange={e => setMensaje(e.target.value)} placeholder="Mensaje" required />
      <input value={enlace} onChange={e => setEnlace(e.target.value)} placeholder="Enlace privado (opcional)" />
      <select value={estado} onChange={e => setEstado(e.target.value)}>
        <option value="borrador">Borrador</option>
        <option value="publicado">Publicado</option>
      </select>
      <button type="submit">Guardar</button>
    </form>
  );
};

export default RecuerdoForm;
