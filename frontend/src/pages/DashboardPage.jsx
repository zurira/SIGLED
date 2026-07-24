import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNotificaciones } from '../context/NotificacionesContext';
import { getPerfil } from '../services/perfil.service';
import Sidebar from '../components/navigation/Sidebar';
import NotificacionesBell from '../components/common/NotificacionesBell';
import {
  User, CheckCircle2, Smile, FileStack,
  ShieldCheck, ListTodo, AlertTriangle, RefreshCw,
  Clock, AlertCircle,
} from 'lucide-react';
import '../css/DashboardPage.css';

// ── Círculo de progreso ──────────────────────────────────────
const ProgressCircle = ({ percentage }) => {
  const radius       = 22;
  const circumference = 2 * Math.PI * radius;
  const offset        = circumference - (percentage / 100) * circumference;
  return (
    <div className="progress-circle-container" style={{ position: 'relative' }}>
      <svg className="progress-circle-svg" viewBox="0 0 56 56">
        <circle className="progress-circle-bg"   cx="28" cy="28" r={radius} />
        <circle className="progress-circle-fill" cx="28" cy="28" r={radius}
          strokeDasharray={circumference} strokeDashoffset={offset} />
      </svg>
      <span style={{ position:'absolute', top:'50%', left:'50%',
                     transform:'translate(-50%,-50%)', fontSize:'13px',
                     fontWeight:700, color:'#2563eb' }}>
        {percentage}%
      </span>
    </div>
  );
};

// ── Tipos de notif que se muestran como banners críticos ─────
const TIPOS_CRITICOS = ['ERROR_ARCHIVO', 'ACCESO_FALLIDO', 'LIBERACION', 'EVENTO_SISTEMA'];
const TIPOS_VENCIMIENTO = ['CICLO_VIDA_VENCIMIENTO'];

const DashboardPage = () => {
  const { usuario, logoutUser } = useAuth() || {};
  const { showToast }           = useToast();
  const navigate                = useNavigate();
  const { notificaciones }      = useNotificaciones();

  const [perfilData,        setPerfilData]        = useState(null);
  const [porcentajePerfil,  setPorcentajePerfil]  = useState(0);
  const [loading,           setLoading]           = useState(true);

  useEffect(() => {
    const fetchPerfil = async () => {
      try {
        setLoading(true);
        const data = await getPerfil();
        setPerfilData(data.perfil);
        setPorcentajePerfil(typeof data.porcentaje_completitud === 'number'
          ? data.porcentaje_completitud : 0);
      } catch (err) {
        console.error('Error al cargar perfil:', err);
        showToast('error', 'No se pudo cargar la información de tu perfil.');
      } finally {
        setLoading(false);
      }
    };
    fetchPerfil();
  }, []);

  const handleLogout = async () => {
    await logoutUser();
    showToast('success', 'Sesión cerrada de forma segura.');
    navigate('/login');
  };

  const primerNombre = usuario?.nombre_completo
    ? usuario.nombre_completo.split(' ')[0] : 'Usuario';

  const camposPerfil = [
    { nombre: 'Fecha de nacimiento', completo: !!usuario?.fecha_nacimiento },
    { nombre: 'Ciudad de nacimiento', completo: !!perfilData?.ciudad_nacimiento },
    { nombre: 'Nacionalidad',         completo: !!perfilData?.nacionalidad },
    { nombre: 'Estado civil',         completo: !!perfilData?.estado_civil },
    { nombre: 'Domicilio',            completo: !!perfilData?.direccion },
    { nombre: 'Nombre de los padres', completo: !!perfilData?.nombre_padres },
  ];

  const porcentaje = porcentajePerfil ||
    Math.round(camposPerfil.filter(c => c.completo).length / camposPerfil.length * 100);

  // Notificaciones críticas no leídas → banner rojo
  const criticas = notificaciones.filter(
    n => !n.leida && TIPOS_CRITICOS.includes(n.tipo)
  ).slice(0, 2);

  // Vencimientos no leídos → banner amarillo
  const vencimientos = notificaciones.filter(
    n => !n.leida && TIPOS_VENCIMIENTO.includes(n.tipo)
  ).slice(0, 2);

  return (
    <div className="dashboard-layout">
      <Sidebar onLogout={handleLogout} />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <h1 className="topbar-title">Dashboard</h1>
          <div className="topbar-actions">
            <NotificacionesBell />
            <div className="topbar-avatar"
              onClick={() => navigate('/perfil')}
              title="Ver Perfil"
              style={{ cursor: 'pointer' }}>
              <User size={20} />
            </div>
          </div>
        </header>

        <div className="dashboard-body">

          {/* ── Banners de alertas críticas ── */}
          {criticas.length > 0 && (
            <div className="dash-alertas fade-in">
              {criticas.map(n => (
                <div key={n.id} className="dash-alerta dash-alerta--critica"
                  onClick={() => navigate('/notificaciones')} role="button" tabIndex={0}>
                  <AlertCircle size={16} className="dash-alerta-icono" />
                  <div className="dash-alerta-texto">
                    <strong>{n.titulo}</strong>
                    <span>{n.mensaje}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Banners de vencimientos ── */}
          {vencimientos.length > 0 && (
            <div className="dash-alertas fade-in">
              {vencimientos.map(n => (
                <div key={n.id} className="dash-alerta dash-alerta--vencimiento"
                  onClick={() => navigate('/notificaciones')} role="button" tabIndex={0}>
                  <Clock size={16} className="dash-alerta-icono" />
                  <div className="dash-alerta-texto">
                    <strong>{n.titulo}</strong>
                    <span>{n.mensaje}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Welcome ── */}
          <div className="welcome-card fade-in">
            <h2 className="welcome-title">Bienvenid@ {primerNombre}</h2>
            <p className="welcome-subtitle">Tu legado digital está seguro y actualizado</p>
          </div>

          {/* ── Grid stats + perfil ── */}
          <div className="dashboard-grid fade-in">

            <div className="stats-grid">
              <div className="stat-card" onClick={() => navigate('/documentos')}>
                <div className="stat-header">
                  <span className="stat-header-icon"><FileStack size={16} /></span>
                  <span className="stat-header-label">Total</span>
                </div>
                <span className="stat-value">24</span>
                <span className="stat-description">Documentos totales</span>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-header-icon" style={{ color:'#16a34a' }}>
                    <ShieldCheck size={16} />
                  </span>
                  <span className="stat-header-label green">75% Completo</span>
                </div>
                <span className="stat-value green">18</span>
                <span className="stat-description">Verificados con éxito</span>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-header-icon"><ListTodo size={16} /></span>
                  <span className="stat-header-label">Pendientes</span>
                </div>
                <span className="stat-value">04</span>
                <span className="stat-description">Borradores en curso</span>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-header-icon" style={{ color:'#ef4444' }}>
                    <AlertTriangle size={16} />
                  </span>
                  <span className="stat-header-label red">Atención</span>
                </div>
                <span className="stat-value red">02</span>
                <span className="stat-description">Requieren corrección o actualización</span>
              </div>
            </div>

            <div className="profile-completion-card">
              {loading ? (
                <div className="profile-loading-wrapper">
                  <RefreshCw className="animate-spin" size={24} />
                  <p>Cargando datos de perfil...</p>
                </div>
              ) : (
                <>
                  <div className="profile-card-header">
                    <h3 className="profile-card-title">Completa tus datos<br />personales</h3>
                    <ProgressCircle percentage={porcentajePerfil} />
                  </div>
                  <p className="profile-card-subtitle">Datos generales necesarios</p>
                  <div className="profile-fields-list">
                    {camposPerfil.map((campo, idx) => (
                      <div className="profile-field-item" key={idx}>
                        {campo.completo
                          ? <span className="field-icon-complete" style={{ color:'#16a34a' }}><CheckCircle2 size={18} /></span>
                          : <span className="field-icon-pending"  style={{ color:'#94a3b8' }}><Smile size={18} /></span>
                        }
                        <span>{campo.nombre}</span>
                      </div>
                    ))}
                  </div>
                  <button className="btn-complete-profile"
                    onClick={() => navigate('/perfil', { state: { editMode: true } })}>
                    Completar datos personales
                  </button>
                </>
              )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;
