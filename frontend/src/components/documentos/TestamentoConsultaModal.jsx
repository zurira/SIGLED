// ============================================================
// TestamentoConsultaModal — Vista de detalle del testamento
// Muestra los campos reales del backend:
// tipo_testamento, notario, notaría, lugar, fecha, instrumento
// herederos[], albaceas[], archivos[]
// ============================================================
import React from 'react';
import { X, Eye, Download } from 'lucide-react';
import { fetchFileBlob, downloadFile } from '../../utils/fileUtils';
import '../../css/TestamentoConsultaModal.css';

const TIPO_LABEL = {
  PUBLICO_ABIERTO: 'Público abierto',
  PUBLICO_CERRADO: 'Público cerrado',
  OLOGRAFO:        'Ológrafo (manuscrito)',
  PODER_NOTARIAL:  'Poder notarial',
  CODICILO:        'Codicilo',
  OTRO:            'Otro',
};

const TestamentoConsultaModal = ({ isOpen, onClose, testamentoDetalle = null, onPreviewCustom, onDownloadFile }) => {
  if (!isOpen || !testamentoDetalle) return null;

  const t        = testamentoDetalle.testamento || testamentoDetalle;
  const herederos = testamentoDetalle.herederos || [];
  const albaceas  = testamentoDetalle.albaceas  || [];
  const archivos  = testamentoDetalle.archivos  || [];
  const mostrarDescarga = onDownloadFile !== undefined ? !!onDownloadFile : true;

  const handlePreviewFile = (e, f) => {
    e?.preventDefault(); e?.stopPropagation();
    onPreviewCustom({ nombre_archivo: f.nombre_archivo, url: f.ruta_almacenamiento });
  };

  const handleDownloadFile = (e, f) => {
    e?.preventDefault(); e?.stopPropagation();
    if (onDownloadFile) {
      onDownloadFile(f.ruta_almacenamiento, f.nombre_archivo || 'descarga');
    } else {
      downloadFile(f.ruta_almacenamiento, f.nombre_archivo || 'descarga');
    }
  };

  const campo = (label, valor) => (
    <div className="tes-c-field">
      <span className="tes-c-field-label">{label}</span>
      <span className="tes-c-field-value">{valor || '—'}</span>
    </div>
  );

  return (
    <div className="tes-c-overlay">
      <div className="tes-c-container">

        {/* Header */}
        <div className="tes-c-header">
          <h2 className="tes-c-title">Detalle del Testamento</h2>
          <button className="tes-c-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* Body */}
        <div className="tes-c-body">

          {/* Datos notariales */}
          <div className="tes-c-section">
            <p className="tes-c-section-title">DATOS NOTARIALES</p>
            <div className="tes-c-grid">
              {campo('Tipo de testamento',   TIPO_LABEL[t.tipo_testamento] || t.tipo_testamento)}
              {campo('Número de instrumento', t.instrumento_numero)}
              {campo('Notario',               t.notario_nombre)}
              {campo('Número de notaría',     t.notaria_numero)}
              {campo('Lugar de firma',         t.lugar_firma)}
              {campo('Fecha de firma',
                t.fecha_firma ? new Date(t.fecha_firma).toLocaleDateString('es-MX', { day:'2-digit', month:'long', year:'numeric' }) : null
              )}
            </div>
            {t.notas && (
              <div className="tes-c-field" style={{ gridColumn:'1 / -1', marginTop:'8px' }}>
                <span className="tes-c-field-label">Notas</span>
                <span className="tes-c-field-value">{t.notas}</span>
              </div>
            )}
          </div>

          <hr className="tes-c-divider" />

          {/* Herederos */}
          <div className="tes-c-section">
            <p className="tes-c-section-title">HEREDEROS</p>
            {herederos.length === 0 ? (
              <p className="tes-c-empty">No hay herederos registrados.</p>
            ) : (
              <table className="tes-c-tabla">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Parentesco</th>
                    <th>Asignación</th>
                  </tr>
                </thead>
                <tbody>
                  {herederos.map((h, i) => (
                    <tr key={i}>
                      <td>{h.nombre}</td>
                      <td>{h.parentesco}</td>
                      <td>{h.asignacion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <hr className="tes-c-divider" />

          {/* Albaceas */}
          <div className="tes-c-section">
            <p className="tes-c-section-title">ALBACEAS</p>
            {albaceas.length === 0 ? (
              <p className="tes-c-empty">No hay albaceas registrados.</p>
            ) : (
              <div className="tes-c-grid">
                {albaceas.map((a, i) => (
                  <div key={i} className="tes-c-field">
                    <span className="tes-c-field-label">{a.nombre}</span>
                    <span className="tes-c-field-value">{a.telefono || 'Sin teléfono'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <hr className="tes-c-divider" />

          {/* Documentos */}
          <div className="tes-c-section">
            <p className="tes-c-section-title">DOCUMENTOS ADJUNTOS</p>
            {archivos.length === 0 ? (
              <p className="tes-c-empty">No hay documentos adjuntos.</p>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                {archivos.map(f => (
                  <div key={f.id} className="tes-c-file-card">
                    <span className="tes-c-file-icon">📄</span>
                    <div className="tes-c-file-info">
                      <span className="tes-c-file-name">{f.nombre_archivo}</span>
                      <span className="tes-c-file-meta">{f.tipo_doc || 'Documento'}</span>
                    </div>
                    <div className="tes-c-file-actions">
                      <button type="button" className="tes-c-btn-action tes-c-btn-action--view"
                        onClick={e => handlePreviewFile(e, f)}><Eye size={15} /></button>
                      {mostrarDescarga && (
                        <button type="button" className="tes-c-btn-action"
                          onClick={() => handleDownloadFile(f)}><Download size={15} /></button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="tes-c-footer">
          <button className="tes-c-btn-close" onClick={onClose}>Cerrar</button>
        </div>

      </div>
    </div>
  );
};

export default TestamentoConsultaModal;
