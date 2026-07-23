// ============================================================
// BienesConsultaModal — Vista de consulta para bienes (inmuebles/muebles)
// REDISEÑADO: Mismo patrón de FinanzasConsultaModal
// Ancho 960px, layout simple, footer derecha
// ============================================================
import React, { useState } from 'react';
import { X, Eye, Download } from 'lucide-react';
import '../../css/BienesConsultaModal.css'; // Reutilizar estilos unificados

const BienesConsultaModal = ({
  isOpen,
  onClose,
  bienDetalle = null,
  onPreviewCustom,
}) => {
  if (!isOpen || !bienDetalle) return null;

  const esInmueble = bienDetalle.tipo_bien === 'INMUEBLE';
  const archivos = bienDetalle.archivos || [];
  const recibos = bienDetalle.recibos || [];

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
    <div className="bie-c-overlay">
      <div className="bie-c-container">

        {/* HEADER */}
        <div className="bie-c-header">
          <h2 className="bie-c-title">
            {esInmueble ? 'Detalle del Inmueble' : 'Detalle del Bien Mueble'}
          </h2>
          <button className="bie-c-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* BODY */}
        <div className="bie-c-body">

          {/* Sección 1: Información General */}
          <div className="bie-c-section">
            <p className="bie-c-section-title">
              {esInmueble ? 'INFORMACIÓN DEL INMUEBLE' : 'INFORMACIÓN DEL BIEN MUEBLE'}
            </p>
            <div className="bie-c-grid">
              {esInmueble ? (
                <>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Tipo de Inmueble</span>
                    <span className="bie-c-field-value">{bienDetalle.tipo_inmueble || 'No especificado'}</span>
                  </div>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Título de Propiedad</span>
                    <span className="bie-c-field-value">{bienDetalle.titulo_propiedad || 'No especificado'}</span>
                  </div>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Tipo de Propietario</span>
                    <span className="bie-c-field-value">
                      {bienDetalle.tipo_dueno === 'COPROPIEDAD' ? 'Copropiedad' : 'Único dueño'}
                    </span>
                  </div>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Estado del Bien</span>
                    <span className="bie-c-field-value">{bienDetalle.estado || 'No especificado'}</span>
                  </div>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Localidad</span>
                    <span className="bie-c-field-value">{bienDetalle.localidad || 'No especificada'}</span>
                  </div>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Valor Estimado</span>
                    <span className="bie-c-field-value">
                      ${bienDetalle.valor_estimado ? bienDetalle.valor_estimado.toLocaleString('es-MX') : 'No especificado'}
                    </span>
                  </div>
                  <div className="bie-c-field" style={{ gridColumn: '1 / -1' }}>
                    <span className="bie-c-field-label">Dirección</span>
                    <span className="bie-c-field-value">
                      {`${bienDetalle.calle || ''} ${bienDetalle.numero || ''} ${bienDetalle.unidad || ''}`.trim() || 'No especificada'}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Tipo de Bien Mueble</span>
                    <span className="bie-c-field-value">{bienDetalle.tipo_bienes_muebles || 'No especificado'}</span>
                  </div>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Marca</span>
                    <span className="bie-c-field-value">{bienDetalle.marca || 'No especificada'}</span>
                  </div>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Modelo / Año</span>
                    <span className="bie-c-field-value">{bienDetalle.modelo_anio || 'No especificado'}</span>
                  </div>
                  <div className="bie-c-field">
                    <span className="bie-c-field-label">Valor Estimado</span>
                    <span className="bie-c-field-value">
                      ${bienDetalle.valor_estimado ? bienDetalle.valor_estimado : 'No especificado'}
                    </span>
                  </div>
                  {bienDetalle.placas && (
                    <div className="bie-c-field">
                      <span className="bie-c-field-label">Placas</span>
                      <span className="bie-c-field-value">{bienDetalle.placas}</span>
                    </div>
                  )}
                  {bienDetalle.numero_serie && (
                    <div className="bie-c-field">
                      <span className="bie-c-field-label">Número de Serie</span>
                      <span className="bie-c-field-value">{bienDetalle.numero_serie}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <hr className="bie-c-divider" />

          {/* Sección 2: Documentos */}
          <div className="bie-c-section">
            <p className="bie-c-section-title">DOCUMENTOS ADJUNTOS</p>
            {archivos.length === 0 ? (
              <p className="bie-c-empty">No hay documentos adjuntos.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {archivos.map(f => (
                  <div key={f.id} className="bie-c-file-card">
                    <span className="bie-c-file-icon">📄</span>
                    <div className="bie-c-file-info">
                      <span className="bie-c-file-name" title={f.nombre_archivo}>{f.nombre_archivo}</span>
                      <span className="bie-c-file-meta">
                        Tipo: {f.tipo_doc === 'TITULO_PROPIEDAD' ? 'Título de Propiedad' : f.tipo_doc === 'FACTURA' ? 'Factura' : f.tipo_doc}
                      </span>
                    </div>
                    <div className="bie-c-file-actions">
                      <button type="button" className="bie-c-btn-action bie-c-btn-action--view"
                        title="Vista Previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={15} />
                      </button>
                      <button type="button" className="bie-c-btn-action"
                        title="Descargar" onClick={() => handleDownloadFile(f)}>
                        <Download size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sección 3: Recibos y Comprobantes */}
          {recibos.length > 0 && (
            <>
              <hr className="bie-c-divider" />
              <div className="bie-c-section">
                <p className="bie-c-section-title">RECIBOS Y COMPROBANTES DE SERVICIOS</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {recibos.map(r => (
                    <div key={r.id} className="bie-c-file-card">
                      <span className="bie-c-file-icon">🧾</span>
                      <div className="bie-c-file-info">
                        <span className="bie-c-file-name" title={r.nombre_archivo || r.titulo}>{r.nombre_archivo || r.titulo}</span>
                        <span className="bie-c-file-meta">
                          Servicio: {r.tipo_servicio} - Período: {r.periodo_facturacion}
                        </span>
                      </div>
                      <div className="bie-c-file-actions">
                        <button type="button" className="bie-c-btn-action bie-c-btn-action--view"
                          title="Vista Previa" onClick={e => handlePreviewFile(e, r)}>
                          <Eye size={15} />
                        </button>
                        <button type="button" className="bie-c-btn-action"
                          title="Descargar" onClick={() => handleDownloadFile(r)}>
                          <Download size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

        </div>{/* fin body */}

        {/* FOOTER */}
        <div className="bie-c-footer">
          <button className="bie-c-btn-close" onClick={onClose}>Cerrar</button>
        </div>

      </div>
    </div>
  );
};

export default BienesConsultaModal;
