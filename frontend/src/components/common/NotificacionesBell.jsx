// ============================================================
// NotificacionesBell — campana con punto rojo si hay no leídas
// Click navega a /notificaciones (sin dropdown)
// ============================================================
import React from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNotificaciones } from '../../context/NotificacionesContext';
import { useAuth } from '../../context/AuthContext';
import './NotificacionesBell.css';

const NotificacionesBell = () => {
  const navigate = useNavigate();
  const { noLeidas } = useNotificaciones();
  const { usuario } = useAuth() || {};

  const esAdmin = usuario?.rol_id === 3 || usuario?.rolId === 3;
  const rutaDestino = esAdmin ? '/admin/notificaciones' : '/notificaciones';

  return (
    <button
      className="nbell-btn"
      onClick={() => navigate(rutaDestino)}
      aria-label={`Notificaciones${noLeidas > 0 ? ` (${noLeidas} sin leer)` : ''}`}
    >
      <Bell size={20} />
      {noLeidas > 0 && <span className="nbell-dot" aria-hidden="true" />}
    </button>
  );
};

export default NotificacionesBell;
