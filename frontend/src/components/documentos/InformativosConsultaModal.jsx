// ============================================================
// InformativosConsultaModal — Vista de consulta para accesos digitales
// REDISEÑADO: Mismo patrón de FinanzasConsultaModal
// Ancho 960px, layout simple, footer derecha
// ============================================================
import React, { useState } from 'react';
import { X, Eye, EyeOff, Download } from 'lucide-react';
import '../../css/InformativosConsultaModal.css'; // Reutilizar estilos unificados

const TIPOS_INFORMATIVO = [
  { id: '1', label: 'Cuenta de redes sociales' },
  { id: '2', label: 'Correo electrónico' },
  { id: '3', label: 'Servicio de streaming' },
  { id: '4', label: 'Dominio / Servidor' },
  { id: '5', label: 'Suscripción digital' },
  { id: '6', label: 'Otro acceso digital' },
];

const InformativosConsultaModal = ({
  isOpen,
  onClose,
  informativoDetalle = null,
  onPreviewCustom,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  if (!isOpen || !informativoDetalle) return null;

  const getTipoLabel = (id) => {
    const t = TIPOS_INFORMATIVO.find(x => x.id === String(id));
    return t ? t.label : 'Acceso Digital';
  };

  const archivos = informativoDetalle.archivos || [];

  const handlePreviewFile = (e, f) => {
    e?.preventDefault(); e?.stopPropagation();
    const base = import.meta.env.VITE_STORAGE_URL || 'http://localhost:4000';
    onPreviewCustom({
      nombre_archivo: f.nombre_archivo,
      url: `${base}${f.ruta_almacenamiento}`,
    });
  };

  const handleDownloadFile = (archivo) => {
    const base = import.meta.env.VITE_STORAGE_URL || 'http://localhost:4000';
    const url = `${base}${archivo.ruta_almacenamiento}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = archivo.nombre_archivo || 'descarga';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="inf-c-overlay">
      <div className="inf-c-container">

        {/* HEADER */}
        <div className="inf-c-header">
          <h2 className="inf-c-title">
            Detalle del Acceso Digital
          </h2>
          <button className="inf-c-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* BODY */}
        <div className="inf-c-body">

          {/* Sección 1: Información del Acceso */}
          <div className="inf-c-section">
            <p className="inf-c-section-title">INFORMACIÓN DEL ACCESO</p>
            <div className="inf-c-grid">
              <div className="inf-c-field" style={{ gridColumn: '1 / -1' }}>
                <span className="inf-c-field-label">Tipo de Acceso</span>
                <span className="inf-c-field-value">
                  {getTipoLabel(informativoDetalle.tipo_informativo_id)}
                </span>
              </div>

              <div className="inf-c-field" style={{ gridColumn: '1 / -1' }}>
                <span className="inf-c-field-label">Título</span>
                <span className="inf-c-field-value">
                  {informativoDetalle.titulo || 'No especificado'}
                </span>
              </div>

              <div className="inf-c-field" style={{ gridColumn: '1 / -1' }}>
                <span className="inf-c-field-label">URL de Acceso</span>
                <span className="inf-c-field-value">
                  {informativoDetalle.url_acceso ? (
                    <a href={informativoDetalle.url_acceso} target="_blank" rel="noopener noreferrer" style={{ color: '#3b82f6', textDecoration: 'underline', wordBreak: 'break-all' }}>
                      {informativoDetalle.url_acceso}
                    </a>
                  ) : 'No especificada'}
                </span>
              </div>

              <div className="inf-c-field">
                <span className="inf-c-field-label">Usuario</span>
                <span className="inf-c-field-value">
                  {informativoDetalle.usuario || 'No especificado'}
                </span>
              </div>

              <div className="inf-c-field">
                <span className="inf-c-field-label">Contraseña</span>
                <div className="inf-c-pass-wrap">
                  <span className="inf-c-pass-text">
                    {showPassword ? (informativoDetalle.contrasena || 'No especificada') : '••••••••'}
                  </span>
                  <button type="button" className="inf-c-eye-btn" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="inf-c-field" style={{ gridColumn: '1 / -1' }}>
                <span className="inf-c-field-label">Descripción</span>
                <span className="inf-c-field-value">
                  {informativoDetalle.descripcion || 'No especificada'}
                </span>
              </div>
            </div>
          </div>

          <hr className="inf-c-divider" />

          {/* Sección 2: Documentos */}
          <div className="inf-c-section">
            <p className="inf-c-section-title">DOCUMENTOS ADJUNTOS</p>
            {archivos.length === 0 ? (
              <p className="inf-c-empty">No hay documentos adjuntos.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {archivos.map(f => (
                  <div key={f.id} className="inf-c-file-card">
                    <span className="inf-c-file-icon">📄</span>
                    <div className="inf-c-file-info">
                      <span className="inf-c-file-name" title={f.nombre_archivo}>{f.nombre_archivo}</span>
                      <span className="inf-c-file-meta">
                        Tipo: {f.tipo_doc || 'Documento'}
                      </span>
                    </div>
                    <div className="inf-c-file-actions">
                      <button type="button" className="inf-c-btn-action inf-c-btn-action--view"
                        title="Vista Previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={15} />
                      </button>
                      <button type="button" className="inf-c-btn-action"
                        title="Descargar" onClick={() => handleDownloadFile(f)}>
                        <Download size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>{/* fin body */}

        {/* FOOTER */}
        <div className="inf-c-footer">
          <button className="inf-c-btn-close" onClick={onClose}>Cerrar</button>
        </div>

      </div>
    </div>
  );
};

export default InformativosConsultaModal;
