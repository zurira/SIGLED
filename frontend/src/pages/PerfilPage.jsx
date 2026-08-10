import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getPerfil, updatePerfil } from '../services/perfil.service';
import Sidebar from '../components/navigation/Sidebar';
import NotificacionesBell from '../components/common/NotificacionesBell';
import { User, Eye, EyeOff, Menu } from 'lucide-react';
import './PerfilPage.css';

const PerfilPage = () => {
  const { usuario, logoutUser, setUsuario } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [editMode, setEditMode] = useState(location.state?.editMode || false);
  const [loading,  setLoading]  = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [form, setForm] = useState({
    telefono:          '',
    estado_civil:      '',
    direccion:         '',
    ciudad_nacimiento: '',
    nacionalidad:      '',
    nombre_padres:     '',
    nombre_madre:      '',
    nombre_padre:      '',
    curp:              '',
    fecha_nacimiento:  '',
  });

  const [passwords, setPasswords] = useState({
    contrasena_actual:    '',
    nueva_contrasena:     '',
    confirmar_contrasena: '',
  });

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew,     setShowNew]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const fetchPerfil = async () => {
      try {
        const data = await getPerfil();
        if (data.perfil) {
          setForm({
            telefono:          data.perfil.telefono          || '',
            estado_civil:      data.perfil.estado_civil      || '',
            direccion:         data.perfil.direccion         || '',
            ciudad_nacimiento: data.perfil.ciudad_nacimiento || '',
            nacionalidad:      data.perfil.nacionalidad      || '',
            nombre_padres:     data.perfil.nombre_padres     || '',
            nombre_madre:      data.perfil.nombre_madre      || '',
            nombre_padre:      data.perfil.nombre_padre      || '',
            curp:              data.perfil.curp              || '',
            // fecha_nacimiento viene en usuarios, no en perfil — la normalizamos a YYYY-MM-DD
            fecha_nacimiento:  data.perfil.fecha_nacimiento
              ? new Date(data.perfil.fecha_nacimiento).toISOString().split('T')[0]
              : '',
          });
          if (data.perfil.nombre_completo || data.perfil.fecha_nacimiento) {
            setUsuario({
              ...usuario,
              nombre_completo:  data.perfil.nombre_completo  || usuario?.nombre_completo,
              fecha_nacimiento: data.perfil.fecha_nacimiento || usuario?.fecha_nacimiento,
            });
          }        }
      } catch (err) {
        console.error(err);
        showToast('error', 'Error al obtener datos del perfil.');
      } finally {
        setLoading(false);
      }
    };
    fetchPerfil();
  }, [showToast]);

  const handleLogout = async () => {
    await logoutUser();
    showToast('success', 'Sesión cerrada de forma segura.');
    navigate('/login');
  };

  const checkLength       = (p) => p.length >= 8;
  const checkUpperLowerNum = (p) => /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p);
  const checkSpecial      = (p) => /[@$!%*?&]/.test(p);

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
      await updatePerfil({ ...form, ...passwords });
      showToast('success', 'Tu perfil ha sido actualizado correctamente.');
      setEditMode(false);
      setPasswords({ contrasena_actual: '', nueva_contrasena: '', confirmar_contrasena: '' });
      // Actualizar usuario en contexto para reflejar fecha de nacimiento en dashboard
      if (usuario) setUsuario({
        ...usuario,
        fecha_nacimiento: form.fecha_nacimiento || usuario.fecha_nacimiento,
      });
    } catch (err) {
      console.error(err);
      showToast('error', err.response?.data?.error || 'Error al actualizar perfil.');
    }
  };

  return (
    <div className="profile-layout">
      <Sidebar onLogout={handleLogout} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <Menu size={22} />
            </button>
            <h1 className="topbar-title">Mi Perfil</h1>
          </div>
          <div className="topbar-actions">
            <NotificacionesBell />
            <div className="topbar-avatar" onClick={() => navigate('/perfil')}>
              <User size={20} />
            </div>
          </div>
        </header>

        <div className="profile-body">

          {/* Ficha rápida */}
          <div className="profile-header-card fade-in">
            <div className="profile-header-info">
              <div className="profile-large-avatar">
                {usuario?.nombre_completo
                  ? usuario.nombre_completo.substring(0, 2).toUpperCase()
                  : 'US'}
              </div>
              <div>
                <h2 className="profile-header-name">{usuario?.nombre_completo}</h2>
                <span className="profile-header-role">Titular de Cuenta</span>
              </div>
            </div>
            {!editMode && (
              <button className="btn-edit-profile" onClick={() => setEditMode(true)}>
                Editar Perfil
              </button>
            )}
          </div>

          <form onSubmit={handleSave} className="profile-sections-grid fade-in">

            {/* ── Columna izquierda: Datos Personales ── */}
            <div className="profile-card">
              <h3 className="profile-card-title">Datos Personales</h3>

              {/* Nombre + correo (solo lectura) */}
              <div className="form-grid-2col">
                <div className="profile-form-group">
                  <span className="profile-label">Nombre Completo</span>
                  <input type="text" className="profile-input"
                    value={usuario?.nombre_completo || ''} disabled />
                </div>
                <div className="profile-form-group">
                  <span className="profile-label">Correo Electrónico</span>
                  <input type="email" className="profile-input"
                    value={usuario?.correo || ''} disabled />
                </div>
              </div>

              {/* Fecha nacimiento + teléfono */}
              <div className="form-grid-2col">
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="fecha_nacimiento">
                    Fecha de Nacimiento
                    {!form.fecha_nacimiento && (
                      <span style={{ color: '#f59e0b', fontSize: '0.72rem', fontWeight: 600, marginLeft: '6px' }}>
                        ⚠ Sin registrar
                      </span>
                    )}
                  </label>
                  <input
                    id="fecha_nacimiento"
                    type="date"
                    className="profile-input"
                    value={form.fecha_nacimiento}
                    onChange={e => setForm({ ...form, fecha_nacimiento: e.target.value })}
                    disabled={!editMode}
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="telefono">Teléfono *</label>
                  <input id="telefono" type="tel" className="profile-input"
                    value={form.telefono}
                    onChange={e => setForm({ ...form, telefono: e.target.value })}
                    required disabled={!editMode} />
                </div>
              </div>

              {/* Estado civil + CURP */}
              <div className="form-grid-2col">
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="estado_civil">Estado Civil *</label>
                  <select id="estado_civil" className="profile-input"
                    value={form.estado_civil}
                    onChange={e => setForm({ ...form, estado_civil: e.target.value })}
                    required disabled={!editMode}>
                    <option value="">Selecciona...</option>
                    <option value="Soltero/a">Soltero/a</option>
                    <option value="Casado/a">Casado/a</option>
                    <option value="Divorciado/a">Divorciado/a</option>
                    <option value="Viudo/a">Viudo/a</option>
                    <option value="Unión Libre">Unión Libre</option>
                  </select>
                </div>
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="curp">
                    CURP
                    {!form.curp && (
                      <span style={{ color:'#f59e0b', fontSize:'0.72rem', fontWeight:600, marginLeft:'6px' }}>
                        ⚠ Requerido para Liberación
                      </span>
                    )}
                  </label>
                  <input id="curp" type="text" className="profile-input"
                    style={{ fontFamily:'monospace', letterSpacing:'1px', textTransform:'uppercase' }}
                    value={form.curp}
                    onChange={e => setForm({ ...form, curp: e.target.value.toUpperCase() })}
                    placeholder="18 caracteres" maxLength={18} disabled={!editMode} />
                </div>
              </div>

              {/* Ciudad + nacionalidad */}
              <div className="form-grid-2col">
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="ciudad_nacimiento">Ciudad de Nacimiento</label>
                  <input id="ciudad_nacimiento" type="text" className="profile-input"
                    value={form.ciudad_nacimiento}
                    onChange={e => setForm({ ...form, ciudad_nacimiento: e.target.value })}
                    disabled={!editMode} />
                </div>
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="nacionalidad">Nacionalidad</label>
                  <input id="nacionalidad" type="text" className="profile-input"
                    value={form.nacionalidad}
                    onChange={e => setForm({ ...form, nacionalidad: e.target.value })}
                    disabled={!editMode} />
                </div>
              </div>

              {/* Nombre madre + nombre padre */}
              <div className="form-grid-2col">
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="nombre_madre">Nombre de la madre</label>
                  <input id="nombre_madre" type="text" className="profile-input"
                    value={form.nombre_madre}
                    onChange={e => setForm({ ...form, nombre_madre: e.target.value })}
                    placeholder="Nombre completo de la madre"
                    disabled={!editMode} />
                </div>
                <div className="profile-form-group">
                  <label className="profile-label" htmlFor="nombre_padre">Nombre del padre</label>
                  <input id="nombre_padre" type="text" className="profile-input"
                    value={form.nombre_padre}
                    onChange={e => setForm({ ...form, nombre_padre: e.target.value })}
                    placeholder="Nombre completo del padre"
                    disabled={!editMode} />
                </div>
              </div>

              {/* Dirección */}
              <div className="profile-form-group full-width">
                <label className="profile-label" htmlFor="direccion">Dirección completa *</label>
                <input id="direccion" type="text" className="profile-input"
                  value={form.direccion}
                  onChange={e => setForm({ ...form, direccion: e.target.value })}
                  required disabled={!editMode} />
              </div>

              {editMode && (
                <div className="profile-btn-group">
                  <button type="button" className="btn-cancel-profile"
                    onClick={() => setEditMode(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn-save-profile">
                    Guardar Cambios
                  </button>
                </div>
              )}
            </div>

            {/* ── Columna derecha: Cambiar Contraseña (solo en edición) ── */}
            {editMode && (
              <div className="profile-card">
                <h3 className="profile-card-title">Cambiar Contraseña</h3>
                <div className="password-change-section">

                  {/* Contraseña actual */}
                  <div className="profile-form-group">
                    <label className="profile-label" htmlFor="contrasena_actual">Contraseña Actual</label>
                    <div style={{ position:'relative' }}>
                      <input id="contrasena_actual"
                        type={showCurrent ? 'text' : 'password'}
                        className="profile-input"
                        value={passwords.contrasena_actual}
                        onChange={e => setPasswords({ ...passwords, contrasena_actual: e.target.value })}
                        placeholder="••••••••" />
                      <button type="button"
                        style={{ position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#6b7280' }}
                        onClick={() => setShowCurrent(!showCurrent)}>
                        {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Nueva contraseña */}
                  <div className="profile-form-group">
                    <label className="profile-label" htmlFor="nueva_contrasena">Nueva Contraseña</label>
                    <div style={{ position:'relative' }}>
                      <input id="nueva_contrasena"
                        type={showNew ? 'text' : 'password'}
                        className="profile-input"
                        value={passwords.nueva_contrasena}
                        onChange={e => setPasswords({ ...passwords, nueva_contrasena: e.target.value })}
                        placeholder="••••••••" />
                      <button type="button"
                        style={{ position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#6b7280' }}
                        onClick={() => setShowNew(!showNew)}>
                        {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Confirmar contraseña */}
                  <div className="profile-form-group">
                    <label className="profile-label" htmlFor="confirmar_contrasena">Confirmar Nueva Contraseña</label>
                    <div style={{ position:'relative' }}>
                      <input id="confirmar_contrasena"
                        type={showConfirm ? 'text' : 'password'}
                        className="profile-input"
                        value={passwords.confirmar_contrasena}
                        onChange={e => setPasswords({ ...passwords, confirmar_contrasena: e.target.value })}
                        placeholder="••••••••" />
                      <button type="button"
                        style={{ position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#6b7280' }}
                        onClick={() => setShowConfirm(!showConfirm)}>
                        {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Indicadores de seguridad */}
                  {passwords.nueva_contrasena && (
                    <div className="password-strength-grid">
                      {[
                        { check: checkLength(passwords.nueva_contrasena),        label: 'Mínimo 8 caracteres' },
                        { check: checkUpperLowerNum(passwords.nueva_contrasena), label: 'Mayúscula, minúscula y número' },
                        { check: checkSpecial(passwords.nueva_contrasena),       label: 'Carácter especial' },
                      ].map(({ check, label }) => (
                        <div key={label}
                          style={{ display:'flex', alignItems:'center', gap:'8px', fontSize:'12px', color: check ? '#16a34a' : '#ef4444' }}>
                          <span style={{ width:'6px', height:'6px', borderRadius:'50%', backgroundColor: check ? '#16a34a' : '#ef4444' }} />
                          <span>{label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {passwords.nueva_contrasena && passwords.confirmar_contrasena &&
                   passwords.nueva_contrasena !== passwords.confirmar_contrasena && (
                    <p style={{ color:'#ef4444', fontSize:'12px', fontWeight:'500' }}>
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

export default PerfilPage;
