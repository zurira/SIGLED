import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNotificaciones } from '../context/NotificacionesContext';
import { getPerfil } from '../services/perfil.service';
import { getLiberacionEstado } from '../services/liberacion.service';
import contactoService from '../services/contactos.services';
import {
  getIdentidad, getFinanzas, getBienes, getFiscales,
  getInformativos, getPrevision, getTestamentos,
} from '../services/documentos.service';
import RecuerdosService from '../services/recuerdos.service';
import Sidebar from '../components/navigation/Sidebar';
import NotificacionesBell from '../components/common/NotificacionesBell';
import {
  User, CheckCircle2, Smile, FileStack,
  ShieldCheck, ListTodo, AlertTriangle, RefreshCw,
  Clock, AlertCircle, Shield, ShieldOff, Users, Menu,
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

// Limpia nombres de archivo crudos en mensajes de notificación viejos
function limpiarMensajeNotif(mensaje) {
  if (!mensaje) return '';
  return mensaje.replace(/"([^"]+\.(pdf|jpg|jpeg|png|docx|xml|key|cer))"(\s)/gi, (match, filename, ext, space) => {
    const t = filename.toLowerCase();
    let nombre = 'Documento';
    if (t.includes('ine') || t.includes('credencial')) nombre = 'Identificación Oficial (INE)';
    else if (t.includes('pasaporte')) nombre = 'Pasaporte';
    else if (t.includes('curp'))      nombre = 'CURP';
    else if (t.includes('acta'))      nombre = 'Acta de Nacimiento';
    else if (t.includes('cedula') || t.includes('cédula')) nombre = 'Cédula Profesional';
    else if (t.includes('efirma') || t.includes('e.firma')) nombre = 'e.firma';
    else if (t.includes('fiscal') || t.includes('rfc')) nombre = 'Perfil Fiscal';
    else nombre = filename.replace(/\.(pdf|jpg|jpeg|png|docx|xml|key|cer)$/i, '').trim();
    return `${nombre}${space}`;
  });
}

// ── Helper: normaliza arrays de respuesta ──
const toArray = (res, keys = []) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  for (const k of keys) if (Array.isArray(res[k])) return res[k];
  return [];
};

const DashboardPage = () => {
  const { usuario, logoutUser } = useAuth() || {};
  const { showToast }           = useToast();
  const navigate                = useNavigate();
  const { notificaciones }      = useNotificaciones();

  const [perfilData,        setPerfilData]        = useState(null);
  const [porcentajePerfil,  setPorcentajePerfil]  = useState(0);
  const [loading,           setLoading]           = useState(true);
  const [sidebarOpen,       setSidebarOpen]       = useState(false);
  const [liberacion,        setLiberacion]        = useState(null);
  const [stats,             setStats]             = useState({ total: 0, completados: 0, pendientes: 0, riesgo: 0 });
  const [sinContactos,      setSinContactos]      = useState(false);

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
    const fetchLiberacion = async () => {
      try {
        const data = await getLiberacionEstado();
        if (data?.activo !== false) setLiberacion(data);
      } catch { /* silencioso */ }
    };

    const fetchContactos = async () => {
      try {
        const lista = await contactoService.listar();
        setSinContactos(Array.isArray(lista) ? lista.length === 0 : true);
      } catch { /* silencioso — no interrumpir el dashboard */ }
    };

    const fetchStats = async () => {
      try {
        const hoy = new Date();
        const [idRes, finRes, bieRes, fisRes, infRes, preRes, tesRes, recRes] = await Promise.allSettled([
          getIdentidad(), getFinanzas(), getBienes(), getFiscales(),
          getInformativos(), getPrevision(), getTestamentos(),
          RecuerdosService.listar(),
        ]);

        const identidad  = toArray(idRes.value,  ['documentos']);
        const finanzas   = toArray(finRes.value,  ['documentos']);
        const bienes     = [
          ...toArray(bieRes.value?.inmuebles || bieRes.value, []),
          ...toArray(bieRes.value?.muebles, []),
        ];
        const fiscales   = toArray(fisRes.value,  ['fiscales']);
        const info       = toArray(infRes.value,  ['informativos']);
        const prevision  = [
          ...toArray(preRes.value?.seguros, []),
          ...toArray(preRes.value?.afores,  []),
        ];
        const testamentos = toArray(tesRes.value, ['testamentos']);
        const recuerdos  = toArray(
          recRes.value?.data ?? recRes.value, []
        );

        const docItems = [...identidad, ...finanzas, ...bienes, ...fiscales, ...info, ...prevision, ...testamentos];
        const allItems = [...docItems, ...recuerdos];

        const isPublicado = (item) => {
          const est = item.estado_documento || item.estado || '';
          return est === 'publicado' || item.publicado === true || item.publicado === 1;
        };
        const isBorrador = (item) => !isPublicado(item);
        const isVencido  = (item) => {
          const fv = item.fecha_vencimiento || item.efirma_expira || item.vigencia;
          if (!fv) return false;
          return new Date(fv) < hoy;
        };

        setStats({
          total:       allItems.length,
          completados: docItems.filter(isPublicado).length + recuerdos.filter(r => r.estado === 'publicado').length,
          pendientes:  docItems.filter(isBorrador).length  + recuerdos.filter(r => r.estado !== 'publicado').length,
          riesgo:      docItems.filter(isVencido).length,
        });
      } catch (err) {
        console.error('Error al cargar estadísticas:', err);
      }
    };

    fetchPerfil();
    fetchLiberacion();
    fetchContactos();
    fetchStats();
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
    { nombre: 'Nombre de los padres', completo: !!(perfilData?.nombre_madre || perfilData?.nombre_padre || perfilData?.nombre_padres) },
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
      <Sidebar onLogout={handleLogout} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <Menu size={22} />
            </button>
            <h1 className="topbar-title">Dashboard</h1>
          </div>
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

          {/* ── Banner: sin contactos — la liberación no podrá ejecutarse ── */}
          {sinContactos && !loading && (
            <div
              className="dash-alerta dash-alerta--vencimiento fade-in"
              role="alert"
              onClick={() => navigate('/contactos')}
              style={{ cursor: 'pointer' }}
            >
              <Users size={16} className="dash-alerta-icono" />
              <div className="dash-alerta-texto">
                <strong>Sin contactos de confianza registrados</strong>
                <span>
                  Necesitas al menos un contacto para que el Evento de Liberación pueda ejecutarse.
                  Haz clic aquí para agregar tus contactos.
                </span>
              </div>
            </div>
          )}

          {/* ── Banner proceso de liberación activo ── */}
          {liberacion?.solicitud && (
            <div className="dash-alerta dash-alerta--liberacion fade-in" role="alert">
              <Shield size={16} className="dash-alerta-icono" />
              <div className="dash-alerta-texto">
                <strong>
                  {liberacion.solicitud.estado === 'LIBERADO_EN_CURSO'
                    ? 'Proceso de liberación en curso'
                    : 'Solicitud de liberación activa'}
                </strong>
                <span>
                  {liberacion.solicitud.estado === 'VOTACION_EN_CURSO' && (() => {
                    const totalGuardianes = liberacion.guardianes?.length ?? 0;
                    const confirmados     = liberacion.solicitud.votos_confirmacion ?? 0;
                    const consensoMin     = totalGuardianes <= 3 ? totalGuardianes : 3;
                    return `${confirmados}/${consensoMin} guardianes han confirmado.`;
                  })()}
                  {liberacion.solicitud.estado === 'LIBERADO_EN_CURSO' &&
                    'Tu legado está siendo liberado. Tienes 30 días para cancelar. Revisa tus notificaciones.'}
                  {liberacion.solicitud.estado === 'DISCREPANCIA_DETECTADA' &&
                    'Se detectó una discrepancia en el acta. Los guardianes están revisando.'}
                  {liberacion.solicitud.estado === 'PENDIENTE_GUARDIANES' &&
                    'Esperando respuesta de los guardianes.'}
                </span>
              </div>
            </div>
          )}

          {/* ── Banners de alertas críticas ── */}
          {criticas.length > 0 && (
            <div className="dash-alertas fade-in">
              {criticas.map(n => (
                <div key={n.id} className="dash-alerta dash-alerta--critica"
                  onClick={() => navigate('/notificaciones')} role="button" tabIndex={0}>
                  <AlertCircle size={16} className="dash-alerta-icono" />
                  <div className="dash-alerta-texto">
                    <strong>{n.titulo}</strong>
                    <span>{limpiarMensajeNotif(n.mensaje)}</span>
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
                    <span>{limpiarMensajeNotif(n.mensaje)}</span>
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
              <div className="stat-card" onClick={() => navigate('/documentos')} style={{ cursor: 'pointer' }}>
                <div className="stat-header">
                  <span className="stat-header-icon"><FileStack size={16} /></span>
                  <span className="stat-header-label">Total</span>
                </div>
                <span className="stat-value">{String(stats.total).padStart(2, '0')}</span>
                <span className="stat-description">Registros totales</span>
              </div>

              <div className="stat-card" onClick={() => navigate('/documentos')} style={{ cursor: 'pointer' }}>
                <div className="stat-header">
                  <span className="stat-header-icon" style={{ color:'#16a34a' }}>
                    <ShieldCheck size={16} />
                  </span>
                  <span className="stat-header-label green">
                    {stats.total > 0 ? Math.round((stats.completados / stats.total) * 100) : 0}% Completo
                  </span>
                </div>
                <span className="stat-value green">{String(stats.completados).padStart(2, '0')}</span>
                <span className="stat-description">Publicados con éxito</span>
              </div>

              <div className="stat-card" onClick={() => navigate('/documentos')} style={{ cursor: 'pointer' }}>
                <div className="stat-header">
                  <span className="stat-header-icon"><ListTodo size={16} /></span>
                  <span className="stat-header-label">Pendientes</span>
                </div>
                <span className="stat-value">{String(stats.pendientes).padStart(2, '0')}</span>
                <span className="stat-description">Borradores en curso</span>
              </div>

              <div className="stat-card" onClick={() => navigate('/notificaciones')} style={{ cursor: 'pointer' }}>
                <div className="stat-header">
                  <span className="stat-header-icon" style={{ color:'#ef4444' }}>
                    <AlertTriangle size={16} />
                  </span>
                  <span className="stat-header-label red">Atención</span>
                </div>
                <span className="stat-value red">{String(stats.riesgo).padStart(2, '0')}</span>
                <span className="stat-description">Requieren actualización</span>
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
