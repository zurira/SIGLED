import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, Clock, AlertTriangle, Shield,
  Users, BarChart2, Info, User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotificaciones } from '../context/NotificacionesContext';
import Sidebar from '../components/navigation/Sidebar';
import NotificacionesBell from '../components/common/NotificacionesBell';
import '../css/NotificacionesPage.css';

const TIPO_CONFIG = {
  CICLO_VIDA_VENCIMIENTO: { Icono: Clock,         color: '#3b82f6' },
  ERROR_ARCHIVO:          { Icono: AlertTriangle,  color: '#3b82f6' },
  EVENTO_SISTEMA:         { Icono: Info,           color: '#3b82f6' },
  LIBERACION:             { Icono: Shield,         color: '#3b82f6' },
  ACCESO_FALLIDO:         { Icono: Shield,         color: '#3b82f6' },
  RECORDATORIO_CONTACTO:  { Icono: Users,          color: '#3b82f6' },
  RESUMEN_MENSUAL:        { Icono: BarChart2,       color: '#3b82f6' },
  SISTEMA:                { Icono: Info,           color: '#3b82f6' },
};

function tiempoRelativo(fechaStr) {
  const diff  = Date.now() - new Date(fechaStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const horas = Math.floor(mins / 60);
  const dias  = Math.floor(horas / 24);
  if (mins < 1)   return 'Ahora';
  if (mins < 60)  return `Hace ${mins} minutos`;
  if (horas < 24) return `Hace ${horas} hora${horas !== 1 ? 's' : ''}`;
  return `Hace ${dias} día${dias !== 1 ? 's' : ''}`;
}

const NotificacionesPage = () => {
  const { logoutUser }   = useAuth() || {};
  const navigate         = useNavigate();
  const { notificaciones, marcarLeida } = useNotificaciones();

  const handleLogout = async () => { await logoutUser(); navigate('/login'); };

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} />

      <div className="documentos-main-content">

        {/* Header */}
        <header className="doc-header">
          <h1>Notificaciones</h1>
          <div className="header-actions">
            <NotificacionesBell />
            <div
              className="topbar-avatar"
              onClick={() => navigate('/perfil')}
              title="Ver perfil"
              style={{ cursor: 'pointer' }}
            >
              <User size={20} />
            </div>
          </div>
        </header>

        {/* Contenido */}
        <main className="doc-main-panel">

          {notificaciones.length === 0 ? (
            <div className="notif-vacio">
              <Bell size={36} />
              <p>Sin notificaciones</p>
            </div>
          ) : (
            <div className="notif-lista">
              {notificaciones.map(n => {
                const cfg = TIPO_CONFIG[n.tipo] ?? TIPO_CONFIG.SISTEMA;
                const { Icono } = cfg;
                return (
                  <div
                    key={n.id}
                    className="notif-card"
                    onClick={() => !n.leida && marcarLeida(n.id)}
                  >
                    {/* Ícono izquierdo */}
                    <div className="notif-card-icono">
                      <Icono size={20} />
                    </div>

                    {/* Texto */}
                    <div className="notif-card-body">
                      <p className="notif-card-titulo">{n.titulo}</p>
                      <p className="notif-card-mensaje">{n.mensaje}</p>
                      <p className="notif-card-tiempo">{tiempoRelativo(n.fecha_emision)}</p>
                    </div>

                    {/* Punto azul si no leída */}
                    {!n.leida && <span className="notif-card-punto" />}
                  </div>
                );
              })}
            </div>
          )}

        </main>
      </div>
    </div>
  );
};

export default NotificacionesPage;
