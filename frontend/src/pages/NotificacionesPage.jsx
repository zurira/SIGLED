import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, Clock, AlertTriangle, Shield,
  Users, BarChart2, Info, User, XCircle, Menu,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotificaciones } from '../context/NotificacionesContext';
import { cancelarLiberacion, getTokenCancelacion } from '../services/liberacion.service';
import Sidebar from '../components/navigation/Sidebar';
import NotificacionesBell from '../components/common/NotificacionesBell';
import '../css/NotificacionesPage.css';

// Ícono y color por tipo
const TIPO_CONFIG = {
  CICLO_VIDA_VENCIMIENTO: { Icono: Clock,        color: '#f59e0b' },
  ERROR_ARCHIVO:          { Icono: AlertTriangle, color: '#ef4444' },
  EVENTO_SISTEMA:         { Icono: Info,          color: '#64748b' },
  LIBERACION:             { Icono: Shield,        color: '#ef4444' }, // rojo — urgente
  ACCESO_FALLIDO:         { Icono: Shield,        color: '#ef4444' },
  RECORDATORIO_CONTACTO:  { Icono: Users,         color: '#3b82f6' },
  RESUMEN_MENSUAL:        { Icono: BarChart2,     color: '#8b5cf6' },
  SISTEMA:                { Icono: Info,          color: '#64748b' },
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

// Mensaje limpio sin nombres de archivo crudos
function limpiarMensaje(mensaje) {
  if (!mensaje) return '';
  // Quitar token interno
  let m = mensaje.replace(/\s*Token:\s*[A-Za-z0-9._-]+/, '').trim();
  // Reemplazar nombres de archivo entre comillas (legados en BD) por texto descriptivo
  // Ej: "INE_TUTOR (1).pdf" vence → Identificación Oficial (INE) vence
  m = m.replace(/"([^"]+\.(pdf|jpg|jpeg|png|docx|doc|xml|key|cer))"(\s)/gi, (match, filename, ext, space) => {
    const nombre = nombreDescriptivoFrontend(filename);
    return `${nombre}${space}`;
  });
  return m;
}

// Convierte nombres de archivo / títulos técnicos a texto descriptivo
// (versión frontend — misma lógica que el backend)
function nombreDescriptivoFrontend(titulo) {
  if (!titulo) return 'Documento';
  const t = titulo.toLowerCase().trim();
  if (t.includes('ine') || t.includes('credencial') || t.includes('elector')) return 'Identificación Oficial (INE)';
  if (t.includes('pasaporte'))      return 'Pasaporte';
  if (t.includes('curp'))           return 'CURP';
  if (t.includes('acta'))           return 'Acta de Nacimiento';
  if (t.includes('cedula') || t.includes('cédula')) return 'Cédula Profesional';
  if (t.includes('visa'))           return 'Visa';
  if (t.includes('cartilla'))       return 'Cartilla Militar';
  if (t.includes('e.firma') || t.includes('efirma') || t.includes('e firma')) return 'e.firma';
  if (t.includes('fiscal') || t.includes('rfc'))    return 'Perfil Fiscal';
  if (t.includes('cuenta') || t.includes('banco') || t.includes('clabe')) return 'Cuenta Bancaria';
  if (t.includes('tarjeta'))        return 'Tarjeta Bancaria';
  if (t.includes('inversion') || t.includes('inversión')) return 'Inversión';
  if (t.includes('inmueble') || t.includes('casa') || t.includes('terreno')) return 'Bien Inmueble';
  if (t.includes('vehiculo') || t.includes('vehículo') || t.includes('auto')) return 'Vehículo';
  if (t.includes('correo') || t.includes('email')) return 'Correo Electrónico';
  if (t.includes('red social'))     return 'Red Social';
  // Quitar extensión si tiene
  return titulo.replace(/\.(pdf|jpg|jpeg|png|docx|doc|xml|key|cer)$/i, '').trim() || 'Documento';
}

const NotificacionesPage = () => {
  const { logoutUser }   = useAuth() || {};
  const navigate         = useNavigate();
  const { notificaciones, marcarLeida } = useNotificaciones();
  const [cancelando, setCancelando] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => { await logoutUser(); navigate('/login'); };

  const handleCancelarLiberacion = async (notifId) => {
    if (!window.confirm('¿Confirmas que quieres cancelar el proceso de liberación de tu legado?')) return;
    setCancelando(notifId);
    try {
      // Obtener token de cancelación desde el backend (no del mensaje)
      const token = await getTokenCancelacion();
      await cancelarLiberacion(token);
      await marcarLeida(notifId);
      alert('Proceso de liberación cancelado correctamente. Tu legado está protegido.');
    } catch (err) {
      const msg = err.response?.data?.error || 'Error al cancelar.';
      alert(msg);
    } finally {
      setCancelando(null);
    }
  };

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="documentos-main-content">

        {/* Header */}
        <header className="doc-header">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <Menu size={22} />
            </button>
            <h1>Notificaciones</h1>
          </div>
          <div className="header-actions">
            <NotificacionesBell />
            <div className="topbar-avatar" onClick={() => navigate('/perfil')}
              title="Ver perfil" style={{ cursor: 'pointer' }}>
              <User size={20} />
            </div>
          </div>
        </header>

        <main className="doc-main-panel">

          {notificaciones.length === 0 ? (
            <div className="notif-vacio">
              <Bell size={36} className="notif-vacio-icono" />
              <p>Sin notificaciones</p>
            </div>
          ) : (
            <div className="notif-lista">
              {notificaciones.map(n => {
                const cfg   = TIPO_CONFIG[n.tipo] ?? TIPO_CONFIG.SISTEMA;
                const { Icono, color } = cfg;

                // Notificación urgente de liberación — muestra botón de cancelar
                const esUrgente = n.referencia_tipo === 'LIBERACION_CANCELAR';

                return (
                  <div
                    key={n.id}
                    className={`notif-card${esUrgente ? ' notif-card--urgente' : ''}`}
                    onClick={() => !n.leida && !esUrgente && marcarLeida(n.id)}
                  >
                    {/* Ícono */}
                    <div className="notif-card-icono" style={{ color, background: `${color}15` }}>
                      <Icono size={20} />
                    </div>

                    {/* Contenido */}
                    <div className="notif-card-body">
                      <p className="notif-card-titulo">{n.titulo}</p>
                      <p className="notif-card-mensaje">
                        {limpiarMensaje(n.mensaje)}
                      </p>
                      <p className="notif-card-tiempo">{tiempoRelativo(n.fecha_emision)}</p>

                      {/* Botón cancelar liberación — solo en notifs LIBERACION_CANCELAR */}
                      {esUrgente && (
                        <button
                          className="notif-btn-cancelar-liberacion"
                          disabled={cancelando === n.id}
                          onClick={e => {
                            e.stopPropagation();
                            handleCancelarLiberacion(n.id);
                          }}
                        >
                          <XCircle size={14} />
                          {cancelando === n.id ? 'Cancelando...' : 'Cancelar proceso de liberación'}
                        </button>
                      )}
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
