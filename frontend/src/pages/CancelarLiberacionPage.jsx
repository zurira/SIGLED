// ============================================================
// CancelarLiberacionPage — Titular cancela el proceso
// 8.5 — Enlace de un solo uso, sin contraseña
// ============================================================
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldOff, ShieldCheck, AlertTriangle, Loader2 } from 'lucide-react';
import api from '../services/api';

const CancelarLiberacionPage = () => {
  const { token }    = useParams();
  const [estado,     setEstado]     = useState('confirmando'); // confirmando | cancelado | error | expirado
  const [mensaje,    setMensaje]    = useState('');
  const [cancelando, setCancelando] = useState(false);
  const [mostrarBtn, setMostrarBtn] = useState(false);

  // Verificar el token al cargar
  useEffect(() => {
    // Solo mostrar el botón de confirmar, no cancelar automáticamente
    setMostrarBtn(true);
  }, []);

  const handleCancelar = async () => {
    setCancelando(true);
    try {
      await api.get(`/liberacion/cancelar/${token}`);
      setEstado('cancelado');
    } catch (e) {
      const status = e.response?.status;
      const msg    = e.response?.data?.error || 'Error al cancelar.';
      if (status === 410) {
        setEstado('expirado');
        setMensaje(msg);
      } else if (status === 409) {
        setEstado('error');
        setMensaje(msg);
      } else {
        setEstado('error');
        setMensaje(msg);
      }
    } finally {
      setCancelando(false);
    }
  };

  // Estilos inline para mantener la página independiente
  const styles = {
    page: {
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: '#f8fafc',
      fontFamily: 'Inter, sans-serif', padding: '24px',
    },
    card: {
      background: '#ffffff', borderRadius: '16px',
      border: '1px solid #e2e8f0', padding: '48px',
      maxWidth: '480px', width: '100%', textAlign: 'center',
      boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
    },
    titulo: { fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '16px 0 8px' },
    texto:  { fontSize: '0.9rem', color: '#475569', lineHeight: 1.6, margin: '0 0 28px' },
    brand:  { fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', marginBottom: '32px' },
    btnCancelar: {
      display: 'inline-flex', alignItems: 'center', gap: '8px',
      padding: '12px 28px', border: 'none', borderRadius: '8px',
      background: '#ef4444', color: '#ffffff', fontSize: '0.95rem',
      fontWeight: 600, cursor: 'pointer',
    },
    btnIgnorar: {
      display: 'block', marginTop: '14px',
      background: 'none', border: 'none',
      color: '#64748b', fontSize: '0.85rem', cursor: 'pointer',
      textDecoration: 'underline',
    },
  };

  if (estado === 'cancelado') {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <ShieldCheck size={52} style={{ color: '#10b981' }} />
          <h2 style={styles.titulo}>Proceso cancelado</h2>
          <p style={styles.texto}>
            El proceso de liberación de tu legado ha sido cancelado correctamente.
            Tu bóveda permanece protegida.
          </p>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            Si sospechas que alguien intentó acceder a tu legado sin tu autorización,
            te recomendamos cambiar tu contraseña y revisar tus contactos de confianza.
          </p>
        </div>
      </div>
    );
  }

  if (estado === 'expirado') {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <AlertTriangle size={52} style={{ color: '#f59e0b' }} />
          <h2 style={styles.titulo}>Plazo vencido</h2>
          <p style={styles.texto}>
            {mensaje || 'El plazo de 30 días para cancelar ya ha vencido. El legado ha sido liberado.'}
          </p>
        </div>
      </div>
    );
  }

  if (estado === 'error') {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <AlertTriangle size={52} style={{ color: '#ef4444' }} />
          <h2 style={styles.titulo}>No se pudo cancelar</h2>
          <p style={styles.texto}>{mensaje}</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <p style={styles.brand}>SecureLegacy</p>

        <ShieldOff size={52} style={{ color: '#ef4444' }} />

        <h2 style={styles.titulo}>Cancelar proceso de liberación</h2>
        <p style={styles.texto}>
          Estás a punto de cancelar el proceso de liberación de tu legado digital.
          Si estás leyendo esto y <strong>estás vivo</strong>, confirma la cancelación
          para proteger tu bóveda.
        </p>

        <div style={{
          background: '#fef2f2', border: '1px solid #fecaca',
          borderRadius: '8px', padding: '14px 16px', marginBottom: '24px',
          textAlign: 'left', fontSize: '0.85rem', color: '#991b1b',
        }}>
          Esta acción detendrá inmediatamente el proceso. Los accesos que pudieron
          haberse otorgado serán registrados como revocados.
        </div>

        {mostrarBtn && (
          <>
            <button
              style={styles.btnCancelar}
              onClick={handleCancelar}
              disabled={cancelando}
            >
              {cancelando
                ? <><Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} /> Cancelando…</>
                : <><ShieldOff size={18} /> Sí, cancelar este proceso</>
              }
            </button>
            <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '16px' }}>
              Este enlace es de un solo uso y expira a los 30 días.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default CancelarLiberacionPage;
