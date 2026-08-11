import React from 'react';
import { X, Copy, Eye, Download } from 'lucide-react';
import { buildFileUrl, fetchFileBlob, downloadFile } from '../../utils/fileUtils';
import '../../css/IdentidadConsultaModal.css';

/* ─── Tipos de documento (espejo de FormModal) ─── */
const TIPOS_DOC = [
  { id: 1,  label: 'Acta de nacimiento' },
  { id: 2,  label: 'CURP' },
  { id: 9,  label: 'CURP biométrica' },
  { id: 3,  label: 'Identificación oficial (INE)' },
  { id: 6,  label: 'Visa' },
  { id: 4,  label: 'Pasaporte' },
  { id: 10, label: 'Licencias' },
  { id: 7,  label: 'Cartilla militar' },
  { id: 5,  label: 'Cédula profesional' },
  { id: 11, label: 'Documentos de identificación extranjera' },
  { id: 8,  label: 'Otro' },
];

const getTipoLabel = (id) => TIPOS_DOC.find(t => t.id === Number(id))?.label || 'Documento';

/* ─── Tarjeta de archivo individual ─── */
const FileCard = ({ doc, onPreviewCustom, onDownloadFile, mostrarDescarga = true }) => {
  const ruta = doc.archivo_path || doc.ruta_almacenamiento;

  const handlePreview = () => {
    onPreviewCustom({ nombre_archivo: doc.nombre_archivo || doc.titulo, url: ruta });
  };

  const handleDownload = () => {
    if (onDownloadFile) {
      onDownloadFile(ruta, doc.nombre_archivo || doc.titulo || 'descarga');
    } else {
      downloadFile(ruta, doc.nombre_archivo || doc.titulo || 'descarga');
    }
  };

  return (
    <div className="consulta-file-card">
      <span className="consulta-file-icon">📄</span>
      <div className="consulta-file-info">
        <p className="consulta-file-name">{doc.nombre_archivo || doc.titulo}</p>
        <span className="consulta-file-meta">Cargado correctamente</span>
      </div>
      <div style={{ display: 'flex', gap: '6px' }}>
        <button type="button" className="btn-consulta-ver" onClick={handlePreview} title="Vista previa">
          <Eye size={16} />
        </button>
        {mostrarDescarga && (
          <button type="button" className="btn-consulta-ver" onClick={handleDownload} title="Descargar">
            <Download size={16} />
          </button>
        )}
      </div>
    </div>
  );
};

/* ─── Componente principal ─── */
const IdentidadConsultaModal = ({ isOpen, onClose, documentos = [], expedienteTitulo, nombrePadre, nombreMadre, onPreviewCustom, onDownloadFile }) => {
  if (!isOpen) return null;

  const padreNombre = nombrePadre || 'No registrado';
  const madreNombre = nombreMadre || 'No registrado';
  const mostrarDescarga = onDownloadFile !== undefined ? !!onDownloadFile : true;

  /* ─── Agrupación de documentos por tipo ─── */
  const curpTexto = documentos.find(d => d.curp_texto)?.curp_texto || '';

  // IDs de identificación oficial
  const IDS_OFICIALES = [3, 4, 5, 6, 7, 8, 9, 10, 11];

  const docsByType = TIPOS_DOC.reduce((acc, tipo) => {
    const docs = documentos.filter(d => Number(d.tipo_documento_id) === tipo.id);
    if (docs.length > 0) acc[tipo.id] = docs;
    return acc;
  }, {});

  const hasAny     = Object.keys(docsByType).length > 0 || curpTexto;

  return (
    <div className="consulta-modal-overlay">
      <div className="consulta-modal-container">

        {/* ── ENCABEZADO ── */}
        <div className="consulta-modal-header">
          <h2 className="consulta-modal-title">{expedienteTitulo || 'Archivero de identidad'}</h2>
          <button className="consulta-modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* ── CUERPO ── */}
        <div className="consulta-modal-body">

          {/* Panel único — documentos y filiación */}
          <div className="consulta-left-panel">
            <p className="consulta-section-title">DOCUMENTACIÓN BASE</p>

            {hasAny ? (
              <>
                {/* Acta de nacimiento */}
                {docsByType[1] && (
                  <div className="consulta-item-section">
                    <span className="consulta-item-label">Acta de nacimiento</span>
                    {docsByType[1].map(doc => (
                      <FileCard key={doc.id} doc={doc} onPreviewCustom={onPreviewCustom} onDownloadFile={onDownloadFile} mostrarDescarga={mostrarDescarga} />
                    ))}
                  </div>
                )}

                {/* CURP */}
                {(curpTexto || docsByType[2]) && (
                  <div className="consulta-item-section">
                    <span className="consulta-item-label">CURP</span>
                    {curpTexto && (
                      <div className="consulta-curp-text-card">
                        <span className="consulta-curp-value">{curpTexto}</span>
                        <button
                          type="button"
                          className="btn-consulta-copy"
                          onClick={() =>
                            navigator.clipboard.writeText(curpTexto)
                              .then(() => alert('CURP copiada al portapapeles.'))
                          }
                        >
                          <Copy size={14} />
                        </button>
                      </div>
                    )}
                    {docsByType[2]?.map(doc => (
                      <FileCard key={doc.id} doc={doc} onPreviewCustom={onPreviewCustom} onDownloadFile={onDownloadFile} mostrarDescarga={mostrarDescarga} />
                    ))}
                  </div>
                )}

                {/* Identificaciones oficiales — una sección por tipo */}
                {IDS_OFICIALES.filter(id => !!docsByType[id]).map(tipoId => (
                  <div className="consulta-item-section" key={tipoId}>
                    <span className="consulta-item-label">{getTipoLabel(tipoId)}</span>
                    {docsByType[tipoId].map(doc => (
                      <FileCard key={doc.id} doc={doc} onPreviewCustom={onPreviewCustom} onDownloadFile={onDownloadFile} mostrarDescarga={mostrarDescarga} />
                    ))}
                  </div>
                ))}
              </>
            ) : (
              <p className="consulta-empty-text">
                No se han cargado documentos en este expediente.
              </p>
            )}

            {/* Filiación */}
            <p className="consulta-section-title" style={{ marginTop: '8px' }}>DATOS DE FILIACIÓN</p>
            <div className="consulta-filiacion-row">
              <div className="consulta-filiacion-card">
                <span className="consulta-filiacion-label">Padre</span>
                <span className="consulta-filiacion-value">{padreNombre}</span>
              </div>
              <div className="consulta-filiacion-card">
                <span className="consulta-filiacion-label">Madre</span>
                <span className="consulta-filiacion-value">{madreNombre}</span>
              </div>
            </div>
          </div>

        </div>

        {/* ── FOOTER ── */}
        <div className="consulta-modal-footer">
          <button className="btn-consulta-cerrar" onClick={onClose}>Cerrar</button>
        </div>

      </div>
    </div>
  );
};

export default IdentidadConsultaModal;