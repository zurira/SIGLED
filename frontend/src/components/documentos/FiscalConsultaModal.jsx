// ============================================================
// FiscalConsultaModal — Vista de consulta para perfiles fiscales
// REDISEÑADO: Mismo patrón de FinanzasConsultaModal
// Ancho 960px, layout simple, footer derecha
// ============================================================
import React from 'react';
import { X, Eye, Download } from 'lucide-react';
import { fetchFileBlob, downloadFile } from '../../utils/fileUtils';
import '../../css/FiscalConsultaModal.css';

const FiscalConsultaModal = ({
  isOpen,
  onClose,
  fiscalDetalle = null,
  onPreviewCustom,
  onDownloadFile,
}) => {
  if (!isOpen || !fiscalDetalle) return null;

  const esPersonaMoral = fiscalDetalle.tipo_persona === 'MORAL';
  const archivos = fiscalDetalle.archivos || [];
  const mostrarDescarga = onDownloadFile !== undefined ? !!onDownloadFile : true;

  const handlePreviewFile = (e, f) => {
    e?.preventDefault(); e?.stopPropagation();
    onPreviewCustom({ nombre_archivo: f.nombre_archivo, url: f.ruta_almacenamiento });
  };

  const handleDownloadFile = (e, archivo) => {
    e?.preventDefault(); e?.stopPropagation();
    if (onDownloadFile) {
      onDownloadFile(archivo.ruta_almacenamiento, archivo.nombre_archivo || 'descarga');
    } else {
      downloadFile(archivo.ruta_almacenamiento, archivo.nombre_archivo || 'descarga');
    }
  };

  return (
    <div className="fis-c-overlay">
      <div className="fis-c-container">

        {/* HEADER */}
        <div className="fis-c-header">
          <h2 className="fis-c-title">
            Detalle del Perfil Fiscal
          </h2>
          <button className="fis-c-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* BODY */}
        <div className="fis-c-body">

          {/* Sección 1: Datos Básicos */}
          <div className="fis-c-section">
            <p className="fis-c-section-title">INFORMACIÓN FISCAL</p>
            <div className="fis-c-grid">
              <div className="fis-c-field">
                <span className="fis-c-field-label">Tipo de Persona</span>
                <span className="fis-c-field-value">
                  {esPersonaMoral ? 'Persona Moral' : 'Persona Física'}
                </span>
              </div>
              <div className="fis-c-field">
                <span className="fis-c-field-label">RFC</span>
                <span className="fis-c-field-value fis-c-field-value--mono">
                  {fiscalDetalle.rfc || 'No registrado'}
                </span>
              </div>

              {esPersonaMoral ? (
                <>
                  <div className="fis-c-field" style={{ gridColumn: '1 / -1' }}>
                    <span className="fis-c-field-label">Razón Social</span>
                    <span className="fis-c-field-value">
                      {fiscalDetalle.razon_social || 'No registrada'}
                    </span>
                  </div>
                  <div className="fis-c-field" style={{ gridColumn: '1 / -1' }}>
                    <span className="fis-c-field-label">Representante Legal</span>
                    <span className="fis-c-field-value">
                      {fiscalDetalle.representante_legal || 'No registrado'}
                    </span>
                  </div>
                </>
              ) : null}

              <div className="fis-c-field" style={{ gridColumn: '1 / -1' }}>
                <span className="fis-c-field-label">Dirección Fiscal</span>
                <span className="fis-c-field-value">
                  {fiscalDetalle.direccion_fiscal || 'No registrada'}
                </span>
              </div>

              <div className="fis-c-field">
                <span className="fis-c-field-label">Vigencia e-firma</span>
                <span className="fis-c-field-value">
                  {fiscalDetalle.efirma_expira ? new Date(fiscalDetalle.efirma_expira).toLocaleDateString('es-MX') : 'No especificada'}
                </span>
              </div>

              <div className="fis-c-field">
                <span className="fis-c-field-label">Obligaciones Fiscales</span>
                <span className="fis-c-field-value">
                  {fiscalDetalle.obligaciones_fiscales || 'No especificadas'}
                </span>
              </div>
            </div>
          </div>

          <hr className="fis-c-divider" />

          {/* Sección 2: Documentos */}
          <div className="fis-c-section">
            <p className="fis-c-section-title">DOCUMENTOS ADJUNTOS</p>
            {archivos.length === 0 ? (
              <p className="fis-c-empty">No hay documentos adjuntos.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {archivos.map(f => (
                  <div key={f.id} className="fis-c-file-card">
                    <span className="fis-c-file-icon">📄</span>
                    <div className="fis-c-file-info">
                      <span className="fis-c-file-name" title={f.nombre_archivo}>{f.nombre_archivo}</span>
                      <span className="fis-c-file-meta">
                        Tipo: {f.tipo_doc || 'Documento'}
                      </span>
                    </div>
                    <div className="fis-c-file-actions">
                      <button type="button" className="fis-c-btn-action fis-c-btn-action--view"
                        title="Vista Previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={15} />
                      </button>
                      {mostrarDescarga && (
                        <button type="button" className="fis-c-btn-action"
                          title="Descargar" onClick={() => handleDownloadFile(f)}>
                          <Download size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>{/* fin body */}

        {/* FOOTER */}
        <div className="fis-c-footer">
          <button className="fis-c-btn-close" onClick={onClose}>Cerrar</button>
        </div>

      </div>
    </div>
  );
};

export default FiscalConsultaModal;
