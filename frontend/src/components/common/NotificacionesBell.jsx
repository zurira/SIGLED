// ============================================================
// NotificacionesBell — campana con punto rojo si hay no leídas
// Click navega a /notificaciones (sin dropdown)
// ============================================================
import React from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNotificaciones } from '../../context/NotificacionesContext';
import './NotificacionesBell.css';

const NotificacionesBell = () => {
  const navigate = useNavigate();
  const { noLeidas } = useNotificaciones();

  return (
    <button
      className="nbell-btn"
      onClick={() => navigate('/notificaciones')}
      aria-label={`Notificaciones${noLeidas > 0 ? ` (${noLeidas} sin leer)` : ''}`}
    >
      <Bell size={20} />
      {noLeidas > 0 && <span className="nbell-dot" aria-hidden="true" />}
    </button>
  );
};

export default NotificacionesBell;
