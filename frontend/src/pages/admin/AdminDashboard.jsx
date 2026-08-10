// ============================================================
// AdminDashboard — Panel de métricas del administrador de empresa
// Usa los mismos estilos base del Dashboard del titular
// Solo conteos — nunca documentos privados
// ============================================================
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, FileText, ShieldAlert, Clock,
  CheckCircle2, XCircle, RefreshCw, Bell, User,
  AlertTriangle, Menu,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getMetricas, getLiberacionesActivas } from '../../services/admin.service';
import Sidebar from '../../components/navigation/Sidebar';
import NotificacionesBell from '../../components/common/NotificacionesBell';
import '../../css/DashboardPage.css';
import '../../css/AdminPanel.css';

// ─── Tarjeta de métrica individual ────────────────────────────
const MetricaCard = ({ icono: Icono, titulo, valor, subtitulo, color = '#0052cc', onClick }) => (
  <div className={`stat-card${onClick ? ' admin-card-clickable' : ''}`} onClick={onClick}>
    <div className="stat-header">
      <span className="stat-header-icon" style={{ color }}>
        <Icono size={16} />
      </span>
      <span className="stat-header-label">{titulo}</span>
    </div>
    <span className="stat-value" style={{ color }}>{valor ?? '—'}</span>
    {subtitulo && <span className="stat-description">{subtitulo}</span>}
  </div>
);

// ─── Componente ───────────────────────────────────────────────
const AdminDashboard = () => {
  const { usuario, logoutUser } = useAuth() || {};
  const { showToast }           = useToast();
  const navigate                = useNavigate();

  const [metricas,      setMetricas]      = useState(null);
  const [liberaciones,  setLiberaciones]  = useState([]);
  const [cargando,      setCargando]      = useState(true);
  const [sidebarOpen,   setSidebarOpen]   = useState(false);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [m, l] = await Promise.all([
        getMetricas(),
        getLiberacionesActivas(),
      ]);
      setMetricas(m);
      setLiberaciones(l.liberaciones || []);
    } catch (err) {
      showToast('error', 'No se pudieron cargar las métricas.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  const handleLogout = async () => { await logoutUser(); navigate('/login'); };

  const primerNombre = usuario?.nombre_completo?.split(' ')[0] || 'Admin';

  return (
    <div className="dashboard-layout">
      <Sidebar onLogout={handleLogout} esAdmin isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <Menu size={22} />
            </button>
            <h1 className="topbar-title">Panel de Administración</h1>
          </div>
          <div className="topbar-actions">
            <NotificacionesBell />
            <div className="topbar-avatar" onClick={() => navigate('/admin/perfil')}
              title="Ver Perfil" style={{ cursor: 'pointer' }}>
              <User size={20} />
            </div>
          </div>
        </header>

        <div className="dashboard-body">

          {/* Bienvenida */}
          <div className="welcome-card fade-in">
            <h2 className="welcome-title">Bienvenido, {primerNombre}</h2>
            <p className="welcome-subtitle">
              Panel de supervisión — los datos son estadísticos, sin acceso a contenido privado.
            </p>
          </div>

          {cargando ? (
            <div style={{ display:'flex', alignItems:'center', gap:'10px',
              padding:'40px', color:'#94a3b8' }}>
              <RefreshCw size={20} className="animate-spin" />
              <span>Cargando métricas...</span>
            </div>
          ) : (
            <>
              {/* ── Métricas de usuarios ── */}
              <section className="admin-section fade-in">
                <h3 className="admin-section-title">Usuarios</h3>
                <div className="stats-grid">
                  <MetricaCard
                    icono={Users} titulo="Total titulares"
                    valor={metricas?.usuarios?.total}
                    subtitulo="Registrados en la instancia"
                    onClick={() => navigate('/admin/usuarios')}
                  />
                  <MetricaCard
                    icono={CheckCircle2} titulo="Activos"
                    valor={metricas?.usuarios?.activos}
                    subtitulo="Cuentas verificadas y activas"
                    color="#16a34a"
                  />
                  <MetricaCard
                    icono={Clock} titulo="Pendientes"
                    valor={metricas?.usuarios?.pendientes}
                    subtitulo="Esperando verificación"
                    color="#f59e0b"
                  />
                  <MetricaCard
                    icono={XCircle} titulo="Inactivos"
                    valor={metricas?.usuarios?.inactivos}
                    subtitulo="Bloqueados o inactivos"
                    color="#ef4444"
                  />
                </div>
              </section>

              {/* ── Métricas de documentos ── */}
              <section className="admin-section fade-in">
                <h3 className="admin-section-title">Documentos</h3>
                <div className="stats-grid">
                  <MetricaCard
                    icono={FileText} titulo="Total documentos"
                    valor={metricas?.documentos?.total}
                    subtitulo="En toda la instancia"
                  />
                  <MetricaCard
                    icono={CheckCircle2} titulo="Publicados"
                    valor={metricas?.documentos?.publicados}
                    subtitulo="Visibles para la Matriz"
                    color="#16a34a"
                  />
                  <MetricaCard
                    icono={Clock} titulo="Borradores"
                    valor={metricas?.documentos?.borradores}
                    subtitulo="Pendientes de publicar"
                    color="#f59e0b"
                  />
                  <MetricaCard
                    icono={AlertTriangle} titulo="Próximos a vencer"
                    valor={metricas?.docs_proximos_vencer}
                    subtitulo="Vencen en los próximos 30 días"
                    color="#ef4444"
                  />
                </div>
              </section>

              {/* ── Solicitudes de liberación activas ── */}
              {liberaciones.length > 0 && (
                <section className="admin-section fade-in">
                  <h3 className="admin-section-title">
                    Solicitudes de liberación activas
                    <span className="admin-badge">{liberaciones.length}</span>
                  </h3>
                  <div className="admin-tabla-wrapper">
                    <table className="admin-tabla">
                      <thead>
                        <tr>
                          <th>Titular</th>
                          <th>Estado</th>
                          <th>Votos confirmación</th>
                          <th>Votos rechazo</th>
                          <th>Iniciada</th>
                        </tr>
                      </thead>
                      <tbody>
                        {liberaciones.map(lib => (
                          <tr key={lib.id}>
                            <td>{lib.titular_nombre || '—'}</td>
                            <td>
                              <span className={`admin-estado-badge admin-estado-${lib.estado.toLowerCase()}`}>
                                {lib.estado.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td>{lib.votos_confirmacion}</td>
                            <td>{lib.votos_rechazo}</td>
                            <td>
                              {new Date(lib.creado_en).toLocaleDateString('es-MX', {
                                day: '2-digit', month: 'short', year: 'numeric',
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Sin liberaciones */}
              {liberaciones.length === 0 && (
                <section className="admin-section fade-in">
                  <h3 className="admin-section-title">Solicitudes de liberación</h3>
                  <div className="admin-empty">
                    <ShieldAlert size={28} />
                    <p>No hay solicitudes de liberación activas.</p>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
