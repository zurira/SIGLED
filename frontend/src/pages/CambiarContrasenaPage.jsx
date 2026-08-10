// ============================================================
// CambiarContrasenaPage — Cambio de contraseña forzado
// Se muestra cuando contrasena_temporal = 1 (admin asignó credenciales)
// El titular DEBE cambiarla antes de acceder al sistema
// ============================================================
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import './LoginPage.css';

// Reglas de seguridad de la nueva contraseña
const REGLAS = [
  { id: 'longitud',   label: 'Mínimo 8 caracteres',            test: (p) => p.length >= 8 },
  { id: 'mayuscula',  label: 'Al menos una mayúscula',          test: (p) => /[A-Z]/.test(p) },
  { id: 'minuscula',  label: 'Al menos una minúscula',          test: (p) => /[a-z]/.test(p) },
  { id: 'numero',     label: 'Al menos un número',              test: (p) => /\d/.test(p) },
  { id: 'especial',   label: 'Un carácter especial (@$!%*?&)',  test: (p) => /[@$!%*?&]/.test(p) },
];

const CambiarContrasenaPage = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { usuario, logoutUser } = useAuth() || {};
  const { showToast } = useToast();

  const esForzado = location.state?.forzado === true;

  const [nueva,       setNueva]       = useState('');
  const [confirmar,   setConfirmar]   = useState('');
  const [showNueva,   setShowNueva]   = useState(false);
  const [showConf,    setShowConf]    = useState(false);
  const [guardando,   setGuardando]   = useState(false);

  // Si no es forzado y el usuario no está autenticado, redirigir
  useEffect(() => {
    if (!esForzado && !usuario) navigate('/login');
  }, [esForzado, usuario, navigate]);

  const reglasCumplidas = REGLAS.map(r => ({ ...r, ok: r.test(nueva) }));
  const todasCumplidas  = reglasCumplidas.every(r => r.ok);
  const coinciden       = nueva === confirmar && confirmar.length > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!todasCumplidas) { showToast('error', 'La contraseña no cumple todos los requisitos.'); return; }
    if (!coinciden)       { showToast('error', 'Las contraseñas no coinciden.'); return; }

    setGuardando(true);
    try {
      await api.patch('/auth/cambiar-contrasena', { nueva_contrasena: nueva });
      showToast('success', 'Contraseña actualizada correctamente. Bienvenido.');
      navigate('/dashboard');
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Error al cambiar la contraseña.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <AuthLayout>
      <div className="fade-in">
        <div className="form-header">
          <h2 className="form-title">Crea tu contraseña</h2>
          <p className="form-subtitle">
            {esForzado
              ? 'El administrador te asignó credenciales temporales. Establece tu contraseña personal antes de continuar.'
              : 'Actualiza tu contraseña de acceso.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {/* Nueva contraseña */}
          <div className="form-group">
            <label className="form-label" htmlFor="nueva">Nueva contraseña</label>
            <div className="input-wrapper">
              <Lock className="input-icon-left" size={18} />
              <input
                id="nueva"
                type={showNueva ? 'text' : 'password'}
                className="input-field"
                placeholder="••••••••"
                value={nueva}
                onChange={e => setNueva(e.target.value)}
                disabled={guardando}
              />
              <button type="button" className="input-icon-right"
                onClick={() => setShowNueva(v => !v)} disabled={guardando}>
                {showNueva ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Checklist de requisitos */}
          {nueva.length > 0 && (
            <div style={{
              background: '#f8fafc', border: '1px solid #e2e8f0',
              borderRadius: '8px', padding: '12px 16px', marginBottom: '16px',
            }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569',
                textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 10px' }}>
                Requisitos de seguridad
              </p>
              {reglasCumplidas.map(r => (
                <div key={r.id} style={{ display: 'flex', alignItems: 'center',
                  gap: '8px', marginBottom: '6px' }}>
                  {r.ok
                    ? <CheckCircle2 size={14} style={{ color: '#16a34a', flexShrink: 0 }} />
                    : <XCircle     size={14} style={{ color: '#94a3b8', flexShrink: 0 }} />
                  }
                  <span style={{ fontSize: '0.82rem',
                    color: r.ok ? '#16a34a' : '#64748b' }}>{r.label}</span>
                </div>
              ))}
            </div>
          )}

          {/* Confirmar contraseña */}
          <div className="form-group">
            <label className="form-label" htmlFor="confirmar">Confirmar contraseña</label>
            <div className="input-wrapper">
              <Lock className="input-icon-left" size={18} />
              <input
                id="confirmar"
                type={showConf ? 'text' : 'password'}
                className="input-field"
                placeholder="••••••••"
                value={confirmar}
                onChange={e => setConfirmar(e.target.value)}
                disabled={guardando}
              />
              <button type="button" className="input-icon-right"
                onClick={() => setShowConf(v => !v)} disabled={guardando}>
                {showConf ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {confirmar.length > 0 && (
              <p style={{ fontSize: '0.78rem', marginTop: '4px',
                color: coinciden ? '#16a34a' : '#ef4444' }}>
                {coinciden ? '✓ Las contraseñas coinciden' : 'Las contraseñas no coinciden'}
              </p>
            )}
          </div>

          <button type="submit" className="btn-primary"
            style={{ marginTop: '24px' }} disabled={guardando || !todasCumplidas || !coinciden}>
            {guardando ? 'Guardando...' : 'Establecer contraseña y continuar'}
          </button>
        </form>

        {/* Solo si no es forzado puede cancelar */}
        {!esForzado && (
          <p className="form-footer-text" style={{ marginTop: '16px' }}>
            <span style={{ color: 'var(--brand-blue)', fontWeight: 600, cursor: 'pointer' }}
              onClick={() => navigate('/dashboard')}>
              Cancelar
            </span>
          </p>
        )}
      </div>
    </AuthLayout>
  );
};

export default CambiarContrasenaPage;
