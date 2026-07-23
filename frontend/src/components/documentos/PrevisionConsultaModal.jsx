// ============================================================
// PrevisionConsultaModal — Vista de consulta para seguros y AFOREs
// REDISEÑADO: Mismo patrón de FinanzasConsultaModal
// Ancho 960px, layout simple, footer derecha
// ============================================================
import React from 'react';
import { X, Eye, Download } from 'lucide-react';
import '../../css/PrevisionConsultaModal.css'; // Reutilizar estilos unificados

const PrevisionConsultaModal = ({
  isOpen,
  onClose,
  previsionDetalle = null,
  onPreviewCustom,
}) => {
  if (!isOpen || !previsionDetalle) return null;

  // Determinar si es Seguro o AFORE
  const esSeguro = !!previsionDetalle.aseguradora;
  const archivos = previsionDetalle.archivos || [];
  const beneficiarios = previsionDetalle.beneficiarios || [];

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
    <div className="pre-c-overlay">
      <div className="pre-c-container">

        {/* HEADER */}
        <div className="pre-c-header">
          <h2 className="pre-c-title">
            {esSeguro ? 'Detalle de Póliza de Seguro' : 'Detalle de AFORE'}
          </h2>
          <button className="pre-c-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* BODY */}
        <div className="pre-c-body">

          {/* Sección 1: Datos de Seguro o AFORE */}
          <div className="pre-c-section">
            <p className="pre-c-section-title">
              {esSeguro ? 'INFORMACIÓN DE LA PÓLIZA' : 'INFORMACIÓN DEL AFORE'}
            </p>
            <div className="pre-c-grid">
              {esSeguro ? (
                <>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">Aseguradora</span>
                    <span className="pre-c-field-value">
                      {previsionDetalle.aseguradora || 'No especificada'}
                    </span>
                  </div>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">Número de Póliza</span>
                    <span className="pre-c-field-value pre-c-field-value--mono">
                      {previsionDetalle.numero_poliza || 'No especificado'}
                    </span>
                  </div>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">Producto</span>
                    <span className="pre-c-field-value">
                      {previsionDetalle.producto_asociado || 'No especificado'}
                    </span>
                  </div>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">Vigencia</span>
                    <span className="pre-c-field-value">
                      {previsionDetalle.vigencia ? new Date(previsionDetalle.vigencia).toLocaleDateString('es-MX') : 'No especificada'}
                    </span>
                  </div>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">Período de Pago</span>
                    <span className="pre-c-field-value">
                      {previsionDetalle.periodo || 'No especificado'}
                    </span>
                  </div>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">Agente</span>
                    <span className="pre-c-field-value">
                      {previsionDetalle.agente_nombre || 'No especificado'}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">Institución</span>
                    <span className="pre-c-field-value">
                      {previsionDetalle.institucion_seguridad_social || 'No especificada'}
                    </span>
                  </div>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">Administradora</span>
                    <span className="pre-c-field-value">
                      {previsionDetalle.nombre_administradora || 'No especificada'}
                    </span>
                  </div>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">NSS / Expediente</span>
                    <span className="pre-c-field-value pre-c-field-value--mono">
                      {previsionDetalle.nss || previsionDetalle.numero_expediente || 'No especificado'}
                    </span>
                  </div>
                  <div className="pre-c-field">
                    <span className="pre-c-field-label">Cuenta Individual</span>
                    <span className="pre-c-field-value">
                      {previsionDetalle.cuenta_individual || 'No especificada'}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <hr className="pre-c-divider" />

          {/* Sección 2: Beneficiarios (solo para Seguros) */}
          {esSeguro && beneficiarios.length > 0 && (
            <>
              <div className="pre-c-section">
                <p className="pre-c-section-title">BENEFICIARIOS</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {beneficiarios.map((beneficiario, idx) => (
                    <div key={idx} className="pre-c-inversion-card">
                      <div className="pre-c-grid">
                        <div className="pre-c-field" style={{ gridColumn: '1 / -1' }}>
                          <span className="pre-c-field-label">Nombre</span>
                          <span className="pre-c-field-value">
                            {beneficiario.nombre || 'Sin nombre'}
                          </span>
                        </div>
                        <div className="pre-c-field">
                          <span className="pre-c-field-label">Parentesco</span>
                          <span className="pre-c-field-value">
                            {beneficiario.parentesco || 'N/A'}
                          </span>
                        </div>
                        <div className="pre-c-field">
                          <span className="pre-c-field-label">Porcentaje</span>
                          <span className="pre-c-field-value">
                            {beneficiario.porcentaje ? `${beneficiario.porcentaje}%` : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <hr className="pre-c-divider" />
            </>
          )}

          {/* Sección 3: Documentos */}
          <div className="pre-c-section">
            <p className="pre-c-section-title">DOCUMENTOS ADJUNTOS</p>
            {archivos.length === 0 ? (
              <p className="pre-c-empty">No hay documentos adjuntos.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {archivos.map(f => (
                  <div key={f.id} className="pre-c-file-card">
                    <span className="pre-c-file-icon">📄</span>
                    <div className="pre-c-file-info">
                      <span className="pre-c-file-name" title={f.nombre_archivo}>{f.nombre_archivo}</span>
                      <span className="pre-c-file-meta">
                        Tipo: {f.tipo_doc || 'Documento'}
                      </span>
                    </div>
                    <div className="pre-c-file-actions">
                      <button type="button" className="pre-c-btn-action pre-c-btn-action--view"
                        title="Vista Previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={15} />
                      </button>
                      <button type="button" className="pre-c-btn-action"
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
        <div className="pre-c-footer">
          <button className="pre-c-btn-close" onClick={onClose}>Cerrar</button>
        </div>

      </div>
    </div>
  );
};

export default PrevisionConsultaModal;
