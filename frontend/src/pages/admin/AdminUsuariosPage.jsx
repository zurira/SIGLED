// ============================================================
// AdminUsuariosPage — CRUD de titulares para el administrador
// El admin puede crear, ver estado y activar/desactivar
// NUNCA ve documentos, contrasenas ni datos cifrados
// ============================================================
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Plus, RefreshCw, KeyRound,
  User, X, AlertCircle, Menu,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  getTitulares, crearTitular,
  activarTitular, desactivarTitular,
  restablecerAccesoTitular,
} from '../../services/admin.service';
import Sidebar from '../../components/navigation/Sidebar';
import NotificacionesBell from '../../components/common/NotificacionesBell';
import '../../css/AdminPanel.css';

// ___ Badge de estado de cuenta ___
const EstadoBadge = ({ estado }) => {
  const cfg = {
    ACTIVO:                  { label: 'Activo',     color: '#16a34a', bg: '#dcfce7' },
    PENDIENTE_VERIFICACION:  { label: 'Pendiente',  color: '#92400e', bg: '#fef3c7' },
    INACTIVO:                { label: 'Inactivo',   color: '#991b1b', bg: '#fee2e2' },
  }[estado] || { label: estado, color: '#64748b', bg: '#f1f5f9' };

  return (
    <span style={{
      display: 'inline-block', padding: '3px 10px', borderRadius: '12px',
      fontSize: '0.72rem', fontWeight: 700,
      color: cfg.color, background: cfg.bg,
    }}>
      {cfg.label}
    </span>
  );
};

// ___ Modal de crear titular ___
const ModalCrearTitular = ({ onClose, onCreado }) => {
  const { showToast } = useToast();
  const [nombre,    setNombre]    = useState('');
  const [correo,    setCorreo]    = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error,     setError]     = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!nombre.trim()) { setError('El nombre completo es obligatorio.'); return; }
    if (!correo.trim()) { setError('El correo es obligatorio.'); return; }

    setGuardando(true);
    try {
      await crearTitular({ nombre_completo: nombre.trim(), correo: correo.trim() });
      showToast('success', 'Titular creado. Las credenciales fueron enviadas por correo.');
      onCreado();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al crear el titular.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <div className="admin-modal-header">
          <h3>Nuevo titular</h3>
          <button className="admin-modal-close" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="admin-modal-body">
          <p className="admin-modal-nota">
            Se generara una contrasena temporal y se enviara al correo del titular.
            Debera cambiarla en su primer inicio de sesion.
          </p>

          {error && (
            <div className="admin-error-banner">
              <AlertCircle size={14} /><span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="admin-form-group">
              <label className="admin-label">Nombre completo *</label>
              <input className="admin-input" placeholder="Ej. Maria Garcia Lopez"
                value={nombre} onChange={e => setNombre(e.target.value)} />
            </div>
            <div className="admin-form-group">
              <label className="admin-label">Correo electronico *</label>
              <input className="admin-input" type="email"
                placeholder="titular@correo.com"
                value={correo} onChange={e => setCorreo(e.target.value)} />
            </div>
            <div className="admin-modal-footer">
              <button type="button" className="admin-btn-secondary" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="admin-btn-primary" disabled={guardando}>
                {guardando ? 'Creando...' : 'Crear titular'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// ___ Modal restablecer acceso ___
const ModalRestablecerAcceso = ({ titular, onClose, onRestablecido }) => {
  const { showToast } = useToast();
  const [nuevoCorreo, setNuevoCorreo] = useState(titular?.correo || '');
  const [guardando,   setGuardando]   = useState(false);
  const [error,       setError]       = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!nuevoCorreo.trim()) { setError('El correo es obligatorio.'); return; }

    setGuardando(true);
    try {
      await restablecerAccesoTitular(titular.id, nuevoCorreo.trim());
      showToast('success', 'Acceso restablecido. Credenciales enviadas por correo.');
      onRestablecido();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al restablecer el acceso.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <div className="admin-modal-header">
          <h3>Restablecer acceso</h3>
          <button className="admin-modal-close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="admin-modal-body">
          <p className="admin-modal-nota">
            Se generará una nueva contraseña temporal para <strong>{titular?.nombre_completo}</strong> y se
            enviará al correo indicado. El titular deberá cambiarla en su próximo inicio de sesión.
          </p>

          {error && (
            <div className="admin-error-banner">
              <AlertCircle size={14} /><span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="admin-form-group">
              <label className="admin-label">Correo de acceso *</label>
              <input
                className="admin-input"
                type="email"
                placeholder="correo@ejemplo.com"
                value={nuevoCorreo}
                onChange={e => setNuevoCorreo(e.target.value)}
              />
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px' }}>
                Puede ser el mismo correo actual o uno nuevo.
              </span>
            </div>
            <div className="admin-modal-footer">
              <button type="button" className="admin-btn-secondary" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="admin-btn-primary" disabled={guardando}>
                {guardando ? 'Restableciendo...' : 'Restablecer acceso'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// ___ Pagina principal ___
const AdminUsuariosPage = () => {
  const { logoutUser }  = useAuth() || {};
  const { showToast }   = useToast();
  const navigate        = useNavigate();

  const [titulares,    setTitulares]    = useState([]);
  const [cargando,     setCargando]     = useState(true);
  const [busqueda,     setBusqueda]     = useState('');
  const [pagina,       setPagina]       = useState(1);
  const [total,        setTotal]        = useState(0);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [titularRestablecer, setTitularRestablecer] = useState(null);

  const POR_PAGINA = 20;

  const cargar = async (pag = pagina, busq = busqueda) => {
    setCargando(true);
    try {
      const datos = await getTitulares({ pagina: pag, busqueda: busq });
      setTitulares(datos.titulares || []);
      setTotal(datos.total || 0);
    } catch {
      showToast('error', 'No se pudieron cargar los titulares.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const handleBuscar = (e) => {
    e.preventDefault();
    setPagina(1);
    cargar(1, busqueda);
  };

  const handleToggleEstado = async (id, nombre, estadoActual) => {
    const isActivo = estadoActual === 'ACTIVO';
    const accion = isActivo ? 'desactivar' : 'activar';
    if (!window.confirm(`¿Seguro que deseas ${accion} la cuenta de ${nombre}?`)) return;
    
    try {
      if (isActivo) {
        await desactivarTitular(id);
        showToast('success', 'Cuenta desactivada.');
      } else {
        await activarTitular(id);
        showToast('success', 'Cuenta activada.');
      }
      cargar();
    } catch { 
      showToast('error', `Error al ${accion}.`); 
    }
  };

  const totalPaginas = Math.ceil(total / POR_PAGINA);

  const handleLogout = async () => { await logoutUser(); navigate('/login'); };
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} esAdmin isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="documentos-main-content">
        <header className="doc-header">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <Menu size={22} />
            </button>
            <h1>Titulares</h1>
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
          <div className="doc-card">

            {/* Toolbar */}
            <div className="doc-toolbar">
              <form onSubmit={handleBuscar} className="search-input-wrapper">
                <Search className="search-icon" size={18} />
                <input type="text" placeholder="Buscar por nombre o correo"
                  className="search-input" value={busqueda}
                  onChange={e => setBusqueda(e.target.value)} />
              </form>
              <button className="upload-global-btn" onClick={() => setModalAbierto(true)}>
                <Plus size={16} /> Nuevo titular
              </button>
            </div>

            {/* Tabla */}
            <div className="table-wrapper">
              {cargando ? (
                <div className="table-loading">
                  <RefreshCw className="animate-spin" size={18} /> Cargando...
                </div>
              ) : (
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th style={{ width: '25%' }}>Nombre</th>
                      <th style={{ width: '25%' }}>Correo</th>
                      <th style={{ width: '12%' }}>Estado</th>
                      <th style={{ width: '10%' }}>Documentos</th>
                      <th style={{ width: '13%' }}>Registrado</th>
                      <th style={{ width: '15%', textAlign: 'right' }}>Acceso</th>
                    </tr>
                  </thead>
                  <tbody>
                    {titulares.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="table-empty">
                          No se encontraron titulares.
                        </td>
                      </tr>
                    ) : (
                      titulares.map(t => (
                        <tr key={t.id} className="doc-row">
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <span style={{ fontWeight: 600, color: '#0f172a' }}>
                                {t.nombre_completo}
                              </span>
                              {t.contrasena_temporal ? (
                                <span style={{ fontSize: '0.7rem', color: '#f59e0b',
                                  fontWeight: 600 }}>
                                  ⚠ Contrasena temporal
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td>
                            <span className="parentesco-cell-text">{t.correo}</span>
                          </td>
                          <td>
                            <EstadoBadge estado={t.estado} />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span style={{ fontSize: '0.9rem', fontWeight: 600,
                              color: '#0052cc' }}>{t.total_documentos ?? 0}</span>
                          </td>
                          <td>
                            <span className="parentesco-cell-text">
                              {new Date(t.creado_en).toLocaleDateString('es-MX', {
                                day: '2-digit', month: 'short', year: 'numeric',
                              })}
                            </span>
                          </td>
                          <td>
                            <div className="actions-wrapper" style={{ justifyContent: 'flex-end', gap: '8px' }}>
                              {/* Botón Restablecer acceso */}
                              <button
                                className="action-btn"
                                title="Restablecer acceso (nueva contraseña temporal)"
                                onClick={() => setTitularRestablecer(t)}
                              >
                                <KeyRound size={16} />
                              </button>
                              {/* Toggle activar/desactivar */}
                              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
                                title={t.estado === 'ACTIVO' ? 'Desactivar cuenta' : 'Activar cuenta'}>
                                <div style={{ position: 'relative' }}>
                                  <input
                                    type="checkbox"
                                    checked={t.estado === 'ACTIVO'}
                                    onChange={() => handleToggleEstado(t.id, t.nombre_completo, t.estado)}
                                    style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
                                  />
                                  <div style={{
                                    width: '36px', height: '20px',
                                    backgroundColor: t.estado === 'ACTIVO' ? '#10b981' : '#cbd5e1',
                                    borderRadius: '999px', transition: 'background-color 0.2s', position: 'relative',
                                  }}>
                                    <div style={{
                                      width: '16px', height: '16px', backgroundColor: 'white', borderRadius: '50%',
                                      position: 'absolute', top: '2px',
                                      left: t.estado === 'ACTIVO' ? '18px' : '2px',
                                      transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                                    }} />
                                  </div>
                                </div>
                              </label>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>

            {/* Paginacion */}
            {totalPaginas > 1 && (
              <div className="admin-paginacion">
                <button className="admin-pag-btn"
                  disabled={pagina === 1}
                  onClick={() => { setPagina(p => p - 1); cargar(pagina - 1); }}>
                  ‹ Anterior
                </button>
                <span className="admin-pag-info">
                  Pagina {pagina} de {totalPaginas} · {total} titulares
                </span>
                <button className="admin-pag-btn"
                  disabled={pagina === totalPaginas}
                  onClick={() => { setPagina(p => p + 1); cargar(pagina + 1); }}>
                  Siguiente ›
                </button>
              </div>
            )}

          </div>
        </main>
      </div>

      {modalAbierto && (
        <ModalCrearTitular
          onClose={() => setModalAbierto(false)}
          onCreado={() => cargar()}
        />
      )}

      {titularRestablecer && (
        <ModalRestablecerAcceso
          titular={titularRestablecer}
          onClose={() => setTitularRestablecer(null)}
          onRestablecido={() => cargar()}
        />
      )}
    </div>
  );
};

export default AdminUsuariosPage;
