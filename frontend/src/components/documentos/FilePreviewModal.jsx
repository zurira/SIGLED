import React, { useState, useEffect, useRef } from 'react';
import { X, Loader } from 'lucide-react';
import { fetchFileBlob } from '../../utils/fileUtils';
import '../../css/FilePreviewModal.css';

/**
 * FilePreviewModal
 * Recibe fileData = { nombre_archivo, url }
 * donde url puede ser:
 *   - blob: URL (archivos recién subidos, ya listos)
 *   - URL de la API (/api/uploads/...) — se fetcha con token antes de mostrar
 */
const FilePreviewModal = ({ isOpen, onClose, fileData }) => {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const prevBlobRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !fileData?.url) {
      setBlobUrl(null);
      setError(null);
      return;
    }

    // Si ya es un blob local (archivo recién subido), usarlo directo
    if (fileData.url.startsWith('blob:')) {
      setBlobUrl(fileData.url);
      setLoading(false);
      return;
    }

    // Fetch autenticado para archivos del servidor
    let cancelled = false;
    setLoading(true);
    setError(null);
    setBlobUrl(null);

    fetchFileBlob(fileData.url)
      .then((newBlob) => {
        if (cancelled) {
          URL.revokeObjectURL(newBlob);
          return;
        }
        // Liberar el blob anterior
        if (prevBlobRef.current) URL.revokeObjectURL(prevBlobRef.current);
        prevBlobRef.current = newBlob;
        setBlobUrl(newBlob);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [isOpen, fileData]);

  // Limpiar blob al desmontar
  useEffect(() => {
    return () => {
      if (prevBlobRef.current) URL.revokeObjectURL(prevBlobRef.current);
    };
  }, []);

  if (!isOpen || !fileData) return null;

  const nombre = fileData.nombre_archivo || '';
  const isImage = /\.(png|jpe?g|gif|webp|svg)$/i.test(nombre);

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
          {loading && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', color: '#64748b' }}>
              <Loader size={32} style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: '0.9rem' }}>Cargando vista previa…</span>
            </div>
          )}

          {error && (
            <div style={{ textAlign: 'center', color: '#ef4444', padding: '24px' }}>
              <p style={{ fontWeight: 600, marginBottom: '8px' }}>No se pudo cargar el archivo</p>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{error}</p>
            </div>
          )}

          {blobUrl && !loading && (
            isImage ? (
              <img
                src={blobUrl}
                alt={nombre}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', background: '#f1f5f9' }}
              />
            ) : (
              <iframe
                src={blobUrl}
                title="Previsualización"
                className="file-preview-iframe"
              />
            )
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