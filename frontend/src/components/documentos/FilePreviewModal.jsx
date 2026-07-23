import React from 'react';
import { X } from 'lucide-react';
import '../../css/FilePreviewModal.css';

const FilePreviewModal = ({ isOpen, onClose, fileData }) => {
  if (!isOpen || !fileData) return null;

  const url = fileData.url;
  const nombre = fileData.nombre_archivo || '';
  const isImage = /\.(png|jpe?g|gif|webp)$/i.test(nombre) || /\.(png|jpe?g|gif|webp)$/i.test(url);

  return (
    <div className="file-preview-overlay">
      <div className="consulta-modal-container file-preview-container">
        <div className="modal-header">
          <h2 className="modal-title file-preview-title" title={nombre}>
            {nombre}
          </h2>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body file-preview-body" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {isImage ? (
            <img
              src={url}
              alt={nombre}
              style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#f1f5f9' }}
            />
          ) : (
            <iframe
              src={`${url}#toolbar=0`}
              title="Previsualización"
              className="file-preview-iframe"
            />
          )}
        </div>

        <div className="modal-footer" style={{ borderTop: '1px solid #f1f5f9' }}>
          <button className="btn-consulta-cerrar" onClick={onClose}>
            Cerrar Vista Previa
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilePreviewModal;