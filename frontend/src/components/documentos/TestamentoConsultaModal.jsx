// ============================================================
// TestamentoConsultaModal — Vista de consulta para testamentos
// REDISEÑADO: Mismo patrón de FinanzasConsultaModal
// Ancho 960px, layout simple, footer derecha
// ============================================================
import React from 'react';
import { X, Eye, Download } from 'lucide-react';
import '../../css/TestamentoConsultaModal.css'; // Reutilizar estilos unificados

const TestamentoConsultaModal = ({
  isOpen,
  onClose,
  testamentoDetalle = null,
  onPreviewCustom,
}) => {
  if (!isOpen || !testamentoDetalle) return null;

  const archivos = testamentoDetalle.archivos || [];

  let beneficiarios = [];
  try {
    if (Array.isArray(testamentoDetalle.beneficiarios)) {
      beneficiarios = testamentoDetalle.beneficiarios;
    } else if (typeof testamentoDetalle.beneficiarios === 'string' && testamentoDetalle.beneficiarios.trim().startsWith('[')) {
      beneficiarios = JSON.parse(testamentoDetalle.beneficiarios);
    } else if (typeof testamentoDetalle.beneficiarios === 'string' && testamentoDetalle.beneficiarios) {
      beneficiarios = testamentoDetalle.beneficiarios.split(',').map(n => ({ nombre: n.trim() }));
    }
  } catch(e) {}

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
    <div className="tes-c-overlay">
      <div className="tes-c-container">

        {/* HEADER */}
        <div className="tes-c-header">
          <h2 className="tes-c-title">
            Detalle del Testamento
          </h2>
          <button className="tes-c-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* BODY */}
        <div className="tes-c-body">

          {/* Sección 1: Información del Testamento */}
          <div className="tes-c-section">
            <p className="tes-c-section-title">INFORMACIÓN DEL TESTAMENTO</p>
            <div className="tes-c-grid">
              <div className="tes-c-field" style={{ gridColumn: '1 / -1' }}>
                <span className="tes-c-field-label">Título</span>
                <span className="tes-c-field-value">
                  {testamentoDetalle.titulo || 'No especificado'}
                </span>
              </div>

              <div className="tes-c-field">
                <span className="tes-c-field-label">Fecha de Creación</span>
                <span className="tes-c-field-value">
                  {testamentoDetalle.fecha_creacion ? new Date(testamentoDetalle.fecha_creacion).toLocaleDateString('es-MX') : 'No especificada'}
                </span>
              </div>

              <div className="tes-c-field">
                <span className="tes-c-field-label">Tipo de Testamento</span>
                <span className="tes-c-field-value">
                  {testamentoDetalle.tipo_testamento || 'No especificado'}
                </span>
              </div>

              <div className="tes-c-field" style={{ gridColumn: '1 / -1' }}>
                <span className="tes-c-field-label">Beneficiarios</span>
                <span className="tes-c-field-value">
                  {beneficiarios && beneficiarios.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: '20px' }}>
                      {beneficiarios.map((b, idx) => (
                        <li key={idx}>{b.nombre || b}</li>
                      ))}
                    </ul>
                  ) : (
                    'No especificados'
                  )}
                </span>
              </div>

              <div className="tes-c-field" style={{ gridColumn: '1 / -1' }}>
                <span className="tes-c-field-label">Descripción</span>
                <span className="tes-c-field-value">
                  {testamentoDetalle.descripcion || 'No especificada'}
                </span>
              </div>
            </div>
          </div>

          <hr className="tes-c-divider" />

          {/* Sección 2: Documentos */}
          <div className="tes-c-section">
            <p className="tes-c-section-title">DOCUMENTOS ADJUNTOS</p>
            {archivos.length === 0 ? (
              <p className="tes-c-empty">No hay documentos adjuntos.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {archivos.map(f => (
                  <div key={f.id} className="tes-c-file-card">
                    <span className="tes-c-file-icon">📄</span>
                    <div className="tes-c-file-info">
                      <span className="tes-c-file-name" title={f.nombre_archivo}>{f.nombre_archivo}</span>
                      <span className="tes-c-file-meta">
                        Tipo: {f.tipo_doc || 'Documento'}
                      </span>
                    </div>
                    <div className="tes-c-file-actions">
                      <button type="button" className="tes-c-btn-action tes-c-btn-action--view"
                        title="Vista Previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={15} />
                      </button>
                      <button type="button" className="tes-c-btn-action"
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
        <div className="tes-c-footer">
          <button className="tes-c-btn-close" onClick={onClose}>Cerrar</button>
        </div>

      </div>
    </div>
  );
};

export default TestamentoConsultaModal;
