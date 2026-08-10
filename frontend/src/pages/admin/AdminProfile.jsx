import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getAdminProfile, updateAdminProfile, updateAdminPassword } from '../../services/admin.service';
import Sidebar from '../../components/navigation/Sidebar';
import NotificacionesBell from '../../components/common/NotificacionesBell';
import { User, ShieldCheck, Mail, Phone, MapPin, Building, Key, Menu } from 'lucide-react';
import '../PerfilPage.css'; // Mismos estilos que el perfil del titular

const AdminProfile = () => {
  const { usuario, logoutUser, setUsuario } = useAuth() || {};
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Campos de Perfil Admin
  const [form, setForm] = useState({
    telefono: '',
    empresa_nombre_comercial: '',
    empresa_logo_url: ''
  });

  // Campos de contraseña
  const [passwords, setPasswords] = useState({
    contrasena_actual: '',
    nueva_contrasena: '',
    confirmar_contrasena: ''
  });

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const fetchPerfil = async () => {
      try {
        setLoading(true);
        const data = await getAdminProfile();
        setForm({
          telefono: data.telefono || '',
          empresa_nombre_comercial: data.empresa_nombre_comercial || '',
          empresa_logo_url: data.empresa_logo_url || ''
        });
      } catch (err) {
        showToast('error', 'Error al cargar perfil de administrador.');
      } finally {
        setLoading(false);
      }
    };
    fetchPerfil();
  }, [showToast]);

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  // Validaciones de nueva contraseña
  const checkLength = (p) => p.length >= 8;
  const checkUpperLowerNum = (p) => /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p);
  const checkSpecial = (p) => /[@$!%*?&]/.test(p);

  const isPasswordValid = () => {
    const { contrasena_actual, nueva_contrasena, confirmar_contrasena } = passwords;
    if (!contrasena_actual && !nueva_contrasena && !confirmar_contrasena) return true;
    return (
      contrasena_actual &&
      nueva_contrasena &&
      confirmar_contrasena === nueva_contrasena &&
      checkLength(nueva_contrasena) &&
      checkUpperLowerNum(nueva_contrasena) &&
      checkSpecial(nueva_contrasena)
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isPasswordValid()) {
      showToast('error', 'La nueva contraseña no cumple con los requisitos o no coincide.');
      return;
    }

    try {
      // 1. Guardar datos del perfil
      await updateAdminProfile({
        telefono: form.telefono,
        empresa_nombre_comercial: form.empresa_nombre_comercial,
        empresa_logo_url: form.empresa_logo_url,
        tfa_habilitado: true // Siempre true para admin
      });

      // 2. Guardar contraseña si se llenaron los campos
      if (passwords.contrasena_actual && passwords.nueva_contrasena) {
        await updateAdminPassword({
          contrasena_actual: passwords.contrasena_actual,
          contrasena_nueva: passwords.nueva_contrasena
        });
      }

      showToast('success', 'Tu perfil de administrador ha sido actualizado.');
      setEditMode(false);
      setPasswords({ contrasena_actual: '', nueva_contrasena: '', confirmar_contrasena: '' });

    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.error || 'Error al actualizar perfil.';
      showToast('error', errorMsg);
    }
  };

  if (loading) {
    return (
      <div className="profile-layout">
        <Sidebar onLogout={handleLogout} esAdmin isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="dashboard-main">
          <div style={{ padding: '2rem' }}>Cargando perfil...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="profile-layout">
      <Sidebar onLogout={handleLogout} esAdmin isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* ========== CONTENIDO PRINCIPAL ========== */}
      <main className="dashboard-main">
        {/* Barra Superior */}
        <header className="dashboard-topbar">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <Menu size={22} />
            </button>
            <h1 className="topbar-title">Perfil de Administrador</h1>
          </div>
          <div className="topbar-actions">
            <NotificacionesBell />
            <div className="topbar-avatar" onClick={() => navigate('/admin/perfil')} style={{ cursor: 'pointer' }}>
              <User size={20} />
            </div>
          </div>
        </header>

        <div className="profile-body">
          {/* Ficha rápida superior */}
          <div className="profile-header-card fade-in">
            <div className="profile-header-info">
              <div className="profile-large-avatar">
                {usuario?.nombre_completo ? usuario.nombre_completo.substring(0, 2).toUpperCase() : 'AD'}
              </div>
              <div>
                <h2 className="profile-header-name">{usuario?.nombre_completo || 'Administrador'}</h2>
                <span className="profile-header-role">
                  <ShieldCheck size={14} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                  Administrador de Empresa (2FA Obligatorio y Activo)
                </span>
              </div>
            </div>
            {!editMode && (
              <button className="btn-edit-profile" onClick={() => setEditMode(true)}>
                Editar Perfil
              </button>
            )}
          </div>

          <form onSubmit={handleSave} className="profile-sections-grid fade-in">
            {/* Columna Izquierda: Datos Empresariales */}
            <div className="profile-card">
              <h3 className="profile-card-title">Datos Empresariales</h3>

              <div className="form-grid-2col">
                <div className="profile-form-group">
                  <span className="profile-label">Nombre de Administrador</span>
                  <input
                    type="text"
                    className="profile-input"
                    value={usuario?.nombre_completo || ''}
                    disabled
                  />
                </div>
                <div className="profile-form-group">
                  <span className="profile-label">Correo Electrónico</span>
                  <input
                    type="email"
                    className="profile-input"
                    value={usuario?.correo || ''}
                    disabled
                  />
                </div>
              </div>

              <div className="form-grid-2col">
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="empresa_nombre">Nombre Comercial</label>
                  <input
                    id="empresa_nombre"
                    type="text"
                    className="profile-input"
                    value={form.empresa_nombre_comercial}
                    onChange={(e) => setForm({ ...form, empresa_nombre_comercial: e.target.value })}
                    disabled={!editMode}
                    placeholder="Ej. Mi Empresa S.A."
                  />
                </div>
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="telefono">Teléfono</label>
                  <input
                    id="telefono"
                    type="tel"
                    className="profile-input"
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    disabled={!editMode}
                    placeholder="Ej. +52 555 123 4567"
                  />
                </div>
              </div>

              <div className="profile-form-group full-width">
                <label className="profile-label" htmlFor="empresa_logo">URL del Logo de la Empresa (Opcional)</label>
                <input
                  id="empresa_logo"
                  type="url"
                  className="profile-input"
                  value={form.empresa_logo_url}
                  onChange={(e) => setForm({ ...form, empresa_logo_url: e.target.value })}
                  disabled={!editMode}
                  placeholder="https://..."
                />
              </div>

              {editMode && (
                <div className="profile-btn-group" style={{ marginTop: '2rem' }}>
                  <button
                    type="button"
                    className="btn-cancel-profile"
                    onClick={() => setEditMode(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn-save-profile">
                    Guardar Cambios
                  </button>
                </div>
              )}
            </div>

            {/* Columna Derecha: Cambio de Contraseña (solo visible en modo edición) */}
            {editMode && (
              <div className="profile-card">
                <h3 className="profile-card-title">Seguridad (Opcional)</h3>
                <div className="password-change-section">
                  <div className="profile-form-group">
                    <label className="profile-label" htmlFor="contrasena_actual">Contraseña Actual</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="contrasena_actual"
                        type={showCurrent ? 'text' : 'password'}
                        className="profile-input"
                        value={passwords.contrasena_actual}
                        onChange={(e) => setPasswords({ ...passwords, contrasena_actual: e.target.value })}
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}
                        onClick={() => setShowCurrent(!showCurrent)}
                      >
                        {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="profile-form-group">
                    <label className="profile-label" htmlFor="nueva_contrasena">Nueva Contraseña</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="nueva_contrasena"
                        type={showNew ? 'text' : 'password'}
                        className="profile-input"
                        value={passwords.nueva_contrasena}
                        onChange={(e) => setPasswords({ ...passwords, nueva_contrasena: e.target.value })}
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}
                        onClick={() => setShowNew(!showNew)}
                      >
                        {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="profile-form-group">
                    <label className="profile-label" htmlFor="confirmar_contrasena">Confirmar Nueva Contraseña</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="confirmar_contrasena"
                        type={showConfirm ? 'text' : 'password'}
                        className="profile-input"
                        value={passwords.confirmar_contrasena}
                        onChange={(e) => setPasswords({ ...passwords, confirmar_contrasena: e.target.value })}
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}
                        onClick={() => setShowConfirm(!showConfirm)}
                      >
                        {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {passwords.nueva_contrasena && (
                    <div className="password-strength-grid">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: checkLength(passwords.nueva_contrasena) ? '#16a34a' : '#ef4444' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: checkLength(passwords.nueva_contrasena) ? '#16a34a' : '#ef4444' }} />
                        <span>Mínimo 8 caracteres</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: checkUpperLowerNum(passwords.nueva_contrasena) ? '#16a34a' : '#ef4444' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: checkUpperLowerNum(passwords.nueva_contrasena) ? '#16a34a' : '#ef4444' }} />
                        <span>Mayúscula, minúscula y número</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: checkSpecial(passwords.nueva_contrasena) ? '#16a34a' : '#ef4444' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: checkSpecial(passwords.nueva_contrasena) ? '#16a34a' : '#ef4444' }} />
                        <span>Carácter especial</span>
                      </div>
                    </div>
                  )}

                  {passwords.nueva_contrasena && passwords.confirmar_contrasena && passwords.nueva_contrasena !== passwords.confirmar_contrasena && (
                    <p style={{ color: '#ef4444', fontSize: '12px', fontWeight: '500' }}>
                      ⚠ Las contraseñas no coinciden.
                    </p>
                  )}
                </div>
              </div>
            )}
          </form>
        </div>
      </main>
    </div>
  );
};

export default AdminProfile;
