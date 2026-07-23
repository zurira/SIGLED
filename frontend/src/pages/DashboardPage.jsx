import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getPerfil } from '../services/perfil.service';
import Sidebar from '../components/navigation/Sidebar';
import {
  Bell,
  User,
  CheckCircle2,
  Smile,
  FileStack,
  ShieldCheck,
  ListTodo,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import '../css/DashboardPage.css';

const ProgressCircle = ({ percentage }) => {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="progress-circle-container" style={{ position: 'relative' }}>
      <svg className="progress-circle-svg" viewBox="0 0 56 56">
        <circle className="progress-circle-bg" cx="28" cy="28" r={radius} />
        <circle
          className="progress-circle-fill"
          cx="28"
          cy="28"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: '13px',
          fontWeight: 700,
          color: '#2563eb',
        }}
      >
        {percentage}%
      </span>
    </div>
  );
};

const DashboardPage = () => {
  const { usuario, logoutUser } = useAuth() || {};
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [perfilData, setPerfilData] = useState(null);
  const [porcentajePerfil, setPorcentajePerfil] = useState(0);
  const [loading, setLoading] = useState(true);

  // Carga de datos del perfil desde el backend
  useEffect(() => {
    const fetchPerfil = async () => {
      try {
        setLoading(true);
        const data = await getPerfil();
        setPerfilData(data.perfil);
        // Usar el porcentaje calculado por el backend (fuente de verdad única)
        setPorcentajePerfil(typeof data.porcentaje_completitud === 'number'
          ? data.porcentaje_completitud
          : 0
        );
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
    ? usuario.nombre_completo.split(' ')[0]
    : 'Usuario';

  // Evaluación de campos completados (usuario viene del AuthContext, perfilData del endpoint getPerfil)
  const camposPerfil = [
    { nombre: 'Fecha de nacimiento', completo: !!usuario?.fecha_nacimiento },
    { nombre: 'Ciudad de nacimiento', completo: !!perfilData?.ciudad_nacimiento },
    { nombre: 'Nacionalidad', completo: !!perfilData?.nacionalidad },
    { nombre: 'Estado civil', completo: !!perfilData?.estado_civil },
    { nombre: 'Domicilio', completo: !!perfilData?.direccion },
    { nombre: 'Nombre de los padres', completo: !!perfilData?.nombre_padres },
  ];

  const totalCampos = camposPerfil.length;
  const completados = camposPerfil.filter((c) => c.completo).length;
  const porcentajePerfilCalculado = totalCampos > 0 ? Math.round((completados / totalCampos) * 100) : 0;
  const porcentaje = porcentajePerfil || porcentajePerfilCalculado;

  return (
    <div className="dashboard-layout">
      {/* SIDEBAR MODULAR INTEGRADO */}
      <Sidebar onLogout={handleLogout} />
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <h1 className="topbar-title">Dashboard</h1>
          <div className="topbar-actions">
            <button className="topbar-icon-btn" aria-label="Notificaciones">
              <Bell size={20} />
            </button>
            <div className="topbar-avatar" onClick={() => navigate('/perfil')} title="Ver Perfil" style={{ cursor: 'pointer' }}>
              <User size={20} />
            </div>
          </div>
        </header>

        {/* Cuerpo del Dashboard */}
        <div className="dashboard-body">
          <div className="welcome-card fade-in">
            <h2 className="welcome-title">Bienvenid@ {primerNombre}</h2>
            <p className="welcome-subtitle">
              Tu legado digital está seguro y actualizado
            </p>
          </div>

          {/* Grid de Estadísticas y Perfil */}
          <div className="dashboard-grid fade-in">

            {/* Columna Izquierda: Grid de Estadísticas 2x2 */}
            <div className="stats-grid">
              {/* Total Documentos */}
              <div className="stat-card" onClick={() => navigate('/documentos')}>
                <div className="stat-header">
                  <span className="stat-header-icon">
                    <FileStack size={16} />
                  </span>
                  <span className="stat-header-label">Total</span>
                </div>
                <span className="stat-value">24</span>
                <span className="stat-description">Documentos totales</span>
              </div>

              {/* Verificados con éxito */}
              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-header-icon" style={{ color: '#16a34a' }}>
                    <ShieldCheck size={16} />
                  </span>
                  <span className="stat-header-label green">75% Completo</span>
                </div>
                <span className="stat-value green">18</span>
                <span className="stat-description">Verificados con éxito</span>
              </div>

              {/* Borradores en curso */}
              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-header-icon">
                    <ListTodo size={16} />
                  </span>
                  <span className="stat-header-label">Pendientes</span>
                </div>
                <span className="stat-value">04</span>
                <span className="stat-description">Borradores en curso</span>
              </div>

              {/* Atención requerida */}
              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-header-icon" style={{ color: '#ef4444' }}>
                    <AlertTriangle size={16} />
                  </span>
                  <span className="stat-header-label red">Atención</span>
                </div>
                <span className="stat-value red">02</span>
                <span className="stat-description">
                  Requieren corrección o actualización
                </span>
              </div>
            </div>

            {/* Columna Derecha: Tarjeta de Completado de Datos Personales */}
            <div className="profile-completion-card">
              {loading ? (
                /* Estado cargando datos del perfil */
                <div className="profile-loading-wrapper">
                  <RefreshCw className="animate-spin" size={24} />
                  <p>Cargando datos de perfil...</p>
                </div>
              ) : (
                <>
                  <div className="profile-card-header">
                    <h3 className="profile-card-title">
                      Completa tus datos
                      <br />
                      personales
                    </h3>
                    <ProgressCircle percentage={porcentajePerfil} />
                  </div>
                  <p className="profile-card-subtitle">Datos generales necesarios</p>

                  <div className="profile-fields-list">
                    {camposPerfil.map((campo, idx) => (
                      <div className="profile-field-item" key={idx}>
                        {campo.completo ? (
                          <span className="field-icon-complete" style={{ color: '#16a34a' }}>
                            <CheckCircle2 size={18} />
                          </span>
                        ) : (
                          <span className="field-icon-pending" style={{ color: '#94a3b8' }}>
                            <Smile size={18} />
                          </span>
                        )}
                        <span>{campo.nombre}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    className="btn-complete-profile"
                    onClick={() => navigate('/perfil', { state: { editMode: true } })}
                  >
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