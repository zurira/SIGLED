// ============================================================
// SolicitarLiberacionPage — Formulario público (sin auth)
// Usa AuthLayout para mantener consistencia visual con login
// ============================================================
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CloudUpload, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import api from '../services/api';
import './LoginPage.css';

const FileDropzone = ({ label, archivo, onChange }) => {
  const inputRef = useRef(null);
  return (
    <div className="form-group">
      <label className="form-label">{label} *</label>
      <div
        onClick={() => inputRef.current.click()}
        style={{
          border: `2px dashed ${archivo ? '#10b981' : '#e2e8f0'}`,
          borderRadius: '8px',
          padding: '18px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
          cursor: 'pointer',
          background: archivo ? '#f0fdf4' : '#f8fafc',
          textAlign: 'center',
          transition: 'border-color 0.2s, background 0.2s',
        }}
      >
        <CloudUpload size={22} style={{ color: archivo ? '#10b981' : '#94a3b8' }} />
        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#334155' }}>
          {archivo ? archivo.name : 'Haz clic para cargar'}
        </span>
        {!archivo && (
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            PDF, JPG o PNG — máx. 10 MB
          </span>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          style={{ display: 'none' }}
          onChange={e => onChange(e.target.files[0] ?? null)}
        />
      </div>
    </div>
  );
};

const CAMPOS_INICIALES = {
  nombre_solicitante:       '',
  curp_solicitante:         '',
  correo_solicitante:       '',
  nombre_titular_fallecido: '',
  curp_titular_fallecido:   '',
};

const SolicitarLiberacionPage = () => {
  const navigate      = useNavigate();
  const [campos,      setCampos]      = useState(CAMPOS_INICIALES);
  const [archivoIne,  setArchivoIne]  = useState(null);
  const [archivoActa, setArchivoActa] = useState(null);
  const [enviando,    setEnviando]    = useState(false);
  const [enviado,     setEnviado]     = useState(false);
  const [error,       setError]       = useState('');

  const handleChange = e =>
    setCampos(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');

    if (Object.values(campos).some(v => !v.trim())) {
      setError('Todos los campos de texto son obligatorios.');
      return;
    }
    if (!archivoIne)  { setError('Debes adjuntar tu INE.');               return; }
    if (!archivoActa) { setError('Debes adjuntar el acta de defunción.'); return; }

    const curpRe = /^[A-Z0-9]{18}$/i;
    if (!curpRe.test(campos.curp_solicitante.trim())) {
      setError('La CURP del solicitante debe tener exactamente 18 caracteres.');
      return;
    }
    if (!curpRe.test(campos.curp_titular_fallecido.trim())) {
      setError('La CURP del titular fallecido debe tener exactamente 18 caracteres.');
      return;
    }

    const fd = new FormData();
    Object.entries(campos).forEach(([k, v]) => fd.append(k, v.trim()));
    fd.append('ine',  archivoIne);
    fd.append('acta', archivoActa);

    try {
      setEnviando(true);
      await api.post('/liberacion/solicitar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setEnviado(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Ocurrió un error. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  // ── Pantalla de confirmación ──────────────────────────────
  if (enviado) {
    return (
      <AuthLayout>
        <div className="fade-in" style={{ textAlign: 'center', padding: '20px 0' }}>
          <CheckCircle2 size={48} style={{ color: '#10b981', marginBottom: '16px' }} />
          <h2 className="form-title">Solicitud recibida</h2>
          <p className="form-subtitle" style={{ marginBottom: '28px' }}>
            Tu solicitud ha sido recibida. La información será validada y, en caso
            de proceder, se dará continuidad al proceso correspondiente.
          </p>
          <span
            className="forgot-password-link"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/login')}
          >
            Volver al inicio
          </span>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="fade-in">

        <div className="form-header">
          <h2 className="form-title">Solicitud de liberación</h2>
          <p className="form-subtitle">
            Completa todos los campos. La información será validada de forma confidencial.
          </p>
        </div>

        {error && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            padding: '10px 14px', background: '#fef2f2',
            border: '1px solid #fecaca', borderRadius: '7px',
            color: '#991b1b', fontSize: '0.84rem', fontWeight: 500,
            marginBottom: '16px',
          }}>
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>

          {/* ── Solicitante ── */}
          <p style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.6px', color: '#94a3b8', margin: '0 0 14px 0' }}>
            Datos del solicitante
          </p>

          <div className="form-group">
            <label className="form-label">Nombre completo *</label>
            <input
              className="input-field"
              name="nombre_solicitante"
              placeholder="Ej. María García López"
              value={campos.nombre_solicitante}
              onChange={handleChange}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div className="form-group">
              <label className="form-label">CURP *</label>
              <input
                className="input-field"
                name="curp_solicitante"
                placeholder="18 caracteres"
                maxLength={18}
                style={{ fontFamily: 'monospace', letterSpacing: '1px' }}
                value={campos.curp_solicitante}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Correo electrónico *</label>
              <input
                className="input-field"
                type="email"
                name="correo_solicitante"
                placeholder="tu@correo.com"
                value={campos.correo_solicitante}
                onChange={handleChange}
              />
            </div>
          </div>

          <FileDropzone
            label="INE del solicitante"
            archivo={archivoIne}
            onChange={setArchivoIne}
          />

          {/* ── Titular fallecido ── */}
          <p style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.6px', color: '#94a3b8', margin: '20px 0 14px 0',
            paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
            Datos del titular fallecido
          </p>

          <div className="form-group">
            <label className="form-label">Nombre completo del titular *</label>
            <input
              className="input-field"
              name="nombre_titular_fallecido"
              placeholder="Nombre como aparece en su identificación"
              value={campos.nombre_titular_fallecido}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">CURP del titular *</label>
            <input
              className="input-field"
              name="curp_titular_fallecido"
              placeholder="18 caracteres"
              maxLength={18}
              style={{ fontFamily: 'monospace', letterSpacing: '1px' }}
              value={campos.curp_titular_fallecido}
              onChange={handleChange}
            />
          </div>

          <FileDropzone
            label="Acta de defunción"
            archivo={archivoActa}
            onChange={setArchivoActa}
          />

          <button
            type="submit"
            className="btn-primary"
            style={{ marginTop: '24px' }}
            disabled={enviando}
          >
            {enviando
              ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} />
                  Enviando solicitud…
                </span>
              : 'Enviar solicitud'}
          </button>

        </form>

        <p className="form-footer-text" style={{ marginTop: '20px' }}>
          ¿Eres usuario de la plataforma?{' '}
          <span
            style={{ color: 'var(--brand-blue)', fontWeight: 600, cursor: 'pointer' }}
            onClick={() => navigate('/login')}
          >
            Inicia sesión
          </span>
        </p>

      </div>
    </AuthLayout>
  );
};

export default SolicitarLiberacionPage;
