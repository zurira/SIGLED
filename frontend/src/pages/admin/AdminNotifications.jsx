import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, RefreshCw, CheckCircle2, User, Check, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getAdminNotifications, markNotificationRead, markAllNotificationsRead } from '../../services/admin.service';
import Sidebar from '../../components/navigation/Sidebar';
import NotificacionesBell from '../../components/common/NotificacionesBell';
import '../../css/AdminPanel.css';
import '../../css/NotificacionesPage.css';

const AdminNotifications = () => {
  const { logoutUser } = useAuth() || {};
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [notificaciones, setNotificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);

  const cargarNotificaciones = async () => {
    try {
      setCargando(true);
      const datos = await getAdminNotifications(false);
      setNotificaciones(datos.notificaciones || []);
    } catch (err) {
      showToast('error', 'Error al cargar notificaciones');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarNotificaciones();
  }, []);

  const handleMarcarLeida = async (id) => {
    try {
      await markNotificationRead(id);
      setNotificaciones(notificaciones.map(n => 
        n.id === id ? { ...n, leida: 1 } : n
      ));
    } catch (err) {
      showToast('error', 'Error al marcar como leida');
    }
  };

  const handleMarcarTodas = async () => {
    try {
      await markAllNotificationsRead();
      setNotificaciones(notificaciones.map(n => ({ ...n, leida: 1 })));
      showToast('success', 'Todas las notificaciones marcadas como leidas');
    } catch (err) {
      showToast('error', 'Error al marcar todas');
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const noLeidas = notificaciones.filter(n => !n.leida).length;

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} esAdmin isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="documentos-main-content">
        <header className="doc-header">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <Menu size={22} />
            </button>
            <h1>Notificaciones del Sistema</h1>
          </div>
          <div className="header-actions">
            <NotificacionesBell />
            <div className="topbar-avatar" onClick={() => navigate('/admin/perfil')}
              title="Ver Perfil" style={{ cursor: 'pointer' }}>
              <User size={20} />
            </div>
          </div>
        </header>

        <main className="doc-main-panel">
          <div className="doc-card" style={{ padding: '2rem' }}>
            <div className="doc-toolbar" style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#1e293b' }}>
                  Bandeja de entrada
                </h2>
                <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                  {noLeidas} notificaciones sin leer
                </p>
              </div>
              {noLeidas > 0 && (
                <button 
                  className="admin-btn-secondary" 
                  onClick={handleMarcarTodas}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Check size={16} /> Marcar todas como leidas
                </button>
              )}
            </div>

            {cargando ? (
              <div className="table-loading" style={{ padding: '3rem 0' }}>
                <RefreshCw className="animate-spin" size={24} /> 
                <span style={{ marginLeft: '10px' }}>Cargando notificaciones...</span>
              </div>
            ) : notificaciones.length === 0 ? (
              <div className="admin-empty" style={{ padding: '4rem 0' }}>
                <Bell size={40} style={{ color: '#94a3b8', marginBottom: '1rem' }} />
                <h3 style={{ color: '#1e293b', fontSize: '1.1rem', marginBottom: '0.5rem' }}>No tienes notificaciones</h3>
                <p style={{ color: '#64748b' }}>Te avisaremos cuando haya novedades en el sistema.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {notificaciones.map(noti => (
                  <div 
                    key={noti.id} 
                    style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'flex-start',
                      padding: '1.25rem', 
                      borderRadius: '0.75rem',
                      backgroundColor: noti.leida ? '#f8fafc' : '#f0f9ff',
                      border: `1px solid ${noti.leida ? '#e2e8f0' : '#bae6fd'}`,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <div style={{ 
                        marginTop: '0.25rem',
                        color: noti.leida ? '#94a3b8' : '#0284c7' 
                      }}>
                        <Bell size={20} />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: noti.leida ? '500' : '600', color: '#0f172a' }}>
                            {noti.titulo}
                          </h4>
                          {noti.tipo && (
                            <span style={{ 
                              fontSize: '0.7rem', 
                              padding: '2px 8px', 
                              borderRadius: '999px',
                              backgroundColor: '#e2e8f0',
                              color: '#475569',
                              fontWeight: '600'
                            }}>
                              {noti.tipo.replace(/_/g, ' ')}
                            </span>
                          )}
                        </div>
                        <p style={{ margin: 0, color: '#475569', fontSize: '0.925rem', lineHeight: '1.5' }}>
                          {noti.mensaje}
                        </p>
                        <span style={{ display: 'block', marginTop: '0.5rem', fontSize: '0.75rem', color: '#64748b' }}>
                          {new Date(noti.fecha_emision).toLocaleString('es-MX', {
                            day: '2-digit', month: 'short', year: 'numeric',
                            hour: '2-digit', minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>
                    
                    {!noti.leida && (
                      <button 
                        onClick={() => handleMarcarLeida(noti.id)}
                        title="Marcar como leida"
                        style={{ 
                          background: 'none', 
                          border: 'none', 
                          color: '#0ea5e9', 
                          cursor: 'pointer',
                          padding: '0.25rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '999px'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e0f2fe'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <CheckCircle2 size={22} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminNotifications;
