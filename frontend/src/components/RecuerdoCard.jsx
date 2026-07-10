import React from 'react';
import '../css/recuerdos.css'; // 👈 Importa estilos

const RecuerdoCard = ({ recuerdo, onEdit, onDelete }) => {
  return (
    <div className="recuerdo-card">
      <h3>{recuerdo.titulo}</h3>
      <p>{recuerdo.estado === 'borrador' ? 'Borrador' : 'Publicado'}</p>
      <p>{new Date(recuerdo.fecha_creacion).toLocaleDateString()}</p>
      <div className="acciones-container">
        <button className="btn-edit" onClick={() => onEdit(recuerdo)}>Editar</button>
        <button className="btn-delete" onClick={() => {
          if (window.confirm('¿Seguro que quieres eliminar este recuerdo?')) {
            onDelete(recuerdo.id);
          }
        }}>Eliminar</button>
      </div>
    </div>
  );
};

export default RecuerdoCard;
