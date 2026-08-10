// ============================================================
// ActivarAccesoPage — Página de activación de acceso al legado
// El contacto llega desde el correo con su token único
// Según el permiso: LECTURA o LECTURA_DESCARGA
// ============================================================
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShieldCheck, AlertTriangle, Loader2, KeyRound, Lock } from 'lucide-react';
import api from '../services/api';

const ActivarAccesoPage = () => {
  const { token }  = useParams();
  const navigate   = useNavigate();
  const [estado,   setEstado]   = useState('verificando'); // verificando | valido | error
  const [info,     setInfo]     = useState(null);
  const [error,    setError]    = useState('');

  useEffect(() => {
    if (!token) { setEstado('error'); setError('Token no proporcionado.'); return; }

    // Verificar el token sin autenticación
    api.get(`/liberacion/acceso/${token}`)
      .then(r => { setInfo(r.data); setEstado('valido'); })
      .catch(e => {
        setEstado('error');
        setError(e.response?.data?.error || 'Enlace no válido o expirado.');
      });
  }, [token]);

  const styles = {
    page:  { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: '#f8fafc', fontFamily: 'Inter, sans-serif', padding: '24px' },
    card:  { background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0',
              padding: '48px', maxWidth: '480px', width: '100%', textAlign: 'center',
              boxShadow: '0 8px 24px rgba(0,0,0,0.08)' },
    brand: { fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', marginBottom: '28px' },
    titulo:{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '16px 0 8px' },
    sub:   { fontSize: '0.9rem', color: '#475569', lineHeight: 1.6, margin: '0 0 24px' },
    btn:   { display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 24px',
              border: 'none', borderRadius: '8px', background: '#0052cc', color: '#fff',
              fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer', marginTop: '8px' },
  };

  if (estado === 'verificando') {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <Loader2 size={40} style={{ color: '#0052cc', animation: 'spin 0.8s linear infinite' }} />
          <p style={{ color: '#64748b', marginTop: '16px' }}>Verificando tu acceso…</p>
        </div>
      </div>
    );
  }

  if (estado === 'error') {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <AlertTriangle size={48} style={{ color: '#ef4444' }} />
          <h2 style={styles.titulo}>Enlace no válido</h2>
          <p style={styles.sub}>{error}</p>
        </div>
      </div>
    );
  }

  const esDescarga = info?.permiso === 'LECTURA_DESCARGA';

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <p style={styles.brand}>SecureLegacy</p>
        {esDescarga
          ? <KeyRound size={48} style={{ color: '#10b981' }} />
          : <Lock      size={48} style={{ color: '#3b82f6' }} />
        }
        <h2 style={styles.titulo}>Acceso al legado activado</h2>
        <p style={styles.sub}>
          <strong>{info?.titular_nombre}</strong> te designó como contacto autorizado.
          {esDescarga
            ? ' Puedes ver y descargar los documentos que te fueron asignados.'
            : ' Puedes consultar los documentos que te fueron asignados (solo lectura).'}
        </p>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px',
          padding: '14px 16px', marginBottom: '24px', textAlign: 'left', fontSize: '0.85rem', color: '#475569' }}>
          Para acceder necesitas una cuenta. Si ya tienes una, inicia sesión.
          Si no, el administrador puede crearte acceso desde el sistema.
        </div>
        <button style={styles.btn} onClick={() => navigate('/login')}>
          <ShieldCheck size={18} />
          Ir al inicio de sesión
        </button>
        <p style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '16px' }}>
          Este enlace es de un solo uso y expira en 90 días.
        </p>
      </div>
    </div>
  );
};

export default ActivarAccesoPage;
