// ============================================================
// GuardianPage — Panel de votación del Guardián del Legado
// 8.4 — Confirmar o rechazar el Evento de Liberación
// ============================================================
import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  ShieldCheck, AlertTriangle, CloudUpload,
  CheckCircle2, XCircle, Loader2,
} from 'lucide-react';
import api from '../services/api';
import '../css/GuardianPage.css';

const GuardianPage = () => {
  const { token }    = useParams();
  const inputRef     = useRef(null);

  const [info,        setInfo]        = useState(null);
  const [cargando,    setCargando]    = useState(true);
  const [error,       setError]       = useState('');
  const [voto,        setVoto]        = useState(null);    // 'CONFIRMAR' | 'RECHAZAR'
  const [evidencia,   setEvidencia]   = useState(null);
  const [comentario,  setComentario]  = useState('');
  const [enviando,    setEnviando]    = useState(false);
  const [completado,  setCompletado]  = useState(false);
  const [resultado,   setResultado]   = useState('');

  // Cargar info del guardián por token
  useEffect(() => {
    api.get(`/liberacion/guardian/${token}`)
      .then(r => setInfo(r.data))
      .catch(e => setError(e.response?.data?.error || 'Enlace no válido o expirado.'))
      .finally(() => setCargando(false));
  }, [token]);

  const handleSubmit = async () => {
    if (!voto) { setError('Selecciona Confirmar o Rechazar antes de continuar.'); return; }

    // Evidencia obligatoria SOLO para confirmación
    // Al rechazar no se requiere — la negativa es suficiente
    if (voto === 'CONFIRMAR' && !evidencia) {
      setError('Para confirmar debes adjuntar una captura de tu verificación.');
      return;
    }

    setError('');
    setEnviando(true);

    const fd = new FormData();
    fd.append('voto',       voto);
    fd.append('evidencia',  evidencia);
    fd.append('comentario', comentario);

    try {
      const { data } = await api.post(`/liberacion/guardian/${token}/votar`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResultado(data.resultado);
      setCompletado(true);
    } catch (e) {
      setError(e.response?.data?.error || 'Error al registrar el voto. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  // ── Estados de carga / error ──────────────────────────────
  if (cargando) {
    return (
      <div className="grd-layout grd-layout--centrado">
        <Loader2 size={32} className="grd-spin" />
        <p>Cargando información del legado…</p>
      </div>
    );
  }

  if (error && !info) {
    return (
      <div className="grd-layout grd-layout--centrado">
        <AlertTriangle size={40} style={{ color: '#ef4444' }} />
        <h2 style={{ color: '#0f172a' }}>Enlace no válido</h2>
        <p style={{ color: '#64748b' }}>{error}</p>
      </div>
    );
  }

  // ── Pantalla de voto ya emitido ───────────────────────────
  if (info?.ya_voto) {
    return (
      <div className="grd-layout grd-layout--centrado">
        <CheckCircle2 size={48} style={{ color: '#10b981' }} />
        <h2 style={{ color: '#0f172a' }}>Voto registrado</h2>
        <p style={{ color: '#64748b' }}>
          Ya emitiste tu voto: <strong>{info.voto_emitido}</strong>.
          No puedes votar dos veces.
        </p>
      </div>
    );
  }

  // ── Pantalla de confirmación post-voto ───────────────────
  if (completado) {
    const esCierre = resultado === 'LIBERADO' || resultado === 'RECHAZADA';
    return (
      <div className="grd-layout">
        <div className="grd-panel-izq" />
        <div className="grd-panel-der">
          <div className="grd-confirmacion">
            <CheckCircle2 size={48} className="grd-confirmacion-icono" />
            <h2 className="grd-confirmacion-titulo">Voto registrado correctamente</h2>
            <p className="grd-confirmacion-texto">
              Tu voto ha sido registrado correctamente.
              {resultado === 'LIBERADO'  && ' El consenso ha sido alcanzado. El proceso de liberación ha comenzado.'}
              {resultado === 'RECHAZADA' && ' Tu rechazo ha detenido el proceso de liberación.'}
              {resultado === 'VOTO_REGISTRADO' && ' Se esperan los votos de los demás guardianes.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const esDiscrepancia = info?.resultado_ocr === 'DISCREPANCIA';

  return (
    <div className="grd-layout">
      {/* Panel izquierdo */}
      <div className="grd-panel-izq">
        <h1 className="grd-panel-titulo">Legado<br />Eterno</h1>
        <p className="grd-panel-sub">
          Comienza a construir el puente entre<br />
          tu presente y el futuro de tus seres<br />
          queridos.
        </p>
      </div>

      {/* Panel derecho */}
      <div className="grd-panel-der">
        <div className="grd-form-wrapper">
          <p className="grd-brand">SecureLegacy</p>

          <div className="grd-badge">
            <ShieldCheck size={14} />
            Invitación Institucional
          </div>

          <h2 className="grd-titulo">Has sido designado como<br />guardián de un legado digital</h2>
          <p className="grd-subtitulo">
            Se requiere tu confirmación para proceder con la liberación del legado de{' '}
            <strong>{info?.nombre_titular}</strong>.
          </p>

          {/* Advertencia OCR — solo si hay discrepancia real detectada */}
          {esDiscrepancia && (
            <div className="grd-alerta grd-alerta--rojo">
              <AlertTriangle size={16} />
              <span>
                El análisis automático detectó una <strong>discrepancia</strong> en el acta.
                Verifica con cuidado antes de emitir tu voto.
              </span>
            </div>
          )}

          {error && (
            <div className="grd-alerta grd-alerta--rojo">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Instrucciones */}
          <p className="grd-instruccion">
            Para emitir tu voto, verifica el folio del acta de defunción en el portal oficial
            del Registro Civil y adjunta una captura como evidencia.
          </p>

          {/* Selección de voto */}
          <div className="grd-votos">
            <button
              type="button"
              className={`grd-voto-btn grd-voto-btn--confirmar${voto === 'CONFIRMAR' ? ' grd-voto-btn--activo' : ''}`}
              onClick={() => setVoto('CONFIRMAR')}
            >
              <CheckCircle2 size={22} />
              <span className="grd-voto-titulo">Confirmar</span>
              <span className="grd-voto-sub">Validar evento y liberar acceso</span>
            </button>

            <button
              type="button"
              className={`grd-voto-btn grd-voto-btn--rechazar${voto === 'RECHAZAR' ? ' grd-voto-btn--activo' : ''}`}
              onClick={() => setVoto('RECHAZAR')}
            >
              <XCircle size={22} />
              <span className="grd-voto-titulo">Reportar actividad</span>
              <span className="grd-voto-sub">Bloqueo inmediato por sospecha</span>
            </button>
          </div>

          {/* Evidencia — obligatoria solo al confirmar */}
          <div className="grd-field">
            <label className="grd-label">
              Captura de verificación{voto === 'CONFIRMAR' ? ' *' : ' (opcional)'}
              {' '}(PNG, JPG — máx. 10 MB)
            </label>
            {voto === 'RECHAZAR' && (
              <p style={{ fontSize:'0.78rem', color:'#94a3b8', margin:'0 0 8px 0' }}>
                Al rechazar no es obligatorio, pero puedes adjuntar evidencia de ser necesario.
              </p>
            )}
            <div
              className={`grd-dropzone${evidencia ? ' grd-dropzone--cargado' : ''}`}
              onClick={() => inputRef.current.click()}
            >
              <CloudUpload size={22} className="grd-dropzone-icono" />
              <span>{evidencia ? evidencia.name : 'Haz clic para adjuntar captura'}</span>
              <input
                ref={inputRef}
                type="file"
                accept=".jpg,.jpeg,.png"
                style={{ display: 'none' }}
                onChange={e => setEvidencia(e.target.files[0] ?? null)}
              />
            </div>
          </div>

          {/* Comentario opcional */}
          <div className="grd-field">
            <label className="grd-label">Observación (opcional)</label>
            <textarea
              className="grd-textarea"
              rows={3}
              placeholder="Agrega un comentario sobre tu verificación…"
              value={comentario}
              onChange={e => setComentario(e.target.value)}
            />
          </div>

          <button
            className="grd-btn-submit"
            onClick={handleSubmit}
            disabled={enviando || !voto || (voto === 'CONFIRMAR' && !evidencia)}
          >
            {enviando
              ? <><Loader2 size={18} className="grd-spin" /> Registrando voto…</>
              : voto === 'CONFIRMAR' ? 'Confirmar liberación'
              : voto === 'RECHAZAR' ? 'Reportar y rechazar'
              : 'Confirmar voto'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuardianPage;
