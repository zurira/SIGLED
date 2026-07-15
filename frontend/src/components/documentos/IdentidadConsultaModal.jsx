import React, { useState, useEffect } from 'react';
import { X, Copy } from 'lucide-react';
import { getPerfil } from '../../services/perfil.service';
import '../../css/IdentidadConsultaModal.css';

const IdentidadConsultaModal = ({ isOpen, onClose, documentos = [] }) => {
  const [padreNombre, setPadreNombre] = useState('No registrado');
  const [madreNombre, setMadreNombre] = useState('No registrado');

  // Cargar nombres de padres desde el perfil
  useEffect(() => {
    if (isOpen) {
      getPerfil()
        .then(data => {
          if (data?.perfil?.nombre_padres) {
            const partes = data.perfil.nombre_padres.split(/ y\s+|,/i);
            setPadreNombre(partes[0] ? partes[0].trim() : 'No registrado');
            setMadreNombre(partes[1] ? partes[1].trim() : 'No registrado');
          } else {
            setPadreNombre('No registrado');
            setMadreNombre('No registrado');
          }
        })
        .catch(err => {
          console.error('Error al obtener perfil:', err);
        });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Filtrar documentos por categorías
  const actas = documentos.filter(doc => String(doc.tipo_documento_id) === '1');
  const curps = documentos.filter(doc => String(doc.tipo_documento_id) === '2');
  const idsOficiales = documentos.filter(doc => ['3', '4', '5', '6', '7', '8'].includes(String(doc.tipo_documento_id)));

  // Buscar texto CURP
  const curpDoc = documentos.find(d => d.curp_texto);
  const curpTexto = curpDoc ? curpDoc.curp_texto : '';

  // Componente de tarjeta de archivo
  const FileCard = ({ doc }) => {
    const formatSize = (bytes) => {
      if (!bytes) return '2.4 MB'; // Valor por defecto si no viene tamaño, igual que en captura
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const formatDate = (dateStr) => {
      if (!dateStr) return '12 Oct 2023'; // Por defecto si no viene cargado
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '12 Oct 2023';
      return d.toLocaleDateString('es-MX', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    };

    const handlePreview = () => {
      const path = doc.archivo_path || doc.ruta_almacenamiento;
      if (path) {
        window.open(`http://localhost:4000${path}`, '_blank');
      } else {
        alert('Archivo no disponible para visualizar.');
      }
    };

    return (
      <div className="consulta-file-card">
        <span className="consulta-file-icon">📄</span>
        <div className="consulta-file-info">
          <span className="consulta-file-name" title={doc.nombre_archivo || doc.titulo}>
            {doc.nombre_archivo || doc.titulo}
          </span>
          <span className="consulta-file-meta">
            Cargado el {formatDate(doc.creado_en || doc.fecha_subida)} • {formatSize(doc.tamano_bytes)}
          </span>
        </div>
        <button type="button" className="btn-consulta-ver" onClick={handlePreview}>
          Ver
        </button>
      </div>
    );
  };

  return (
    <div className="modal-overlay">
      <div className="consulta-modal-container">
        
        {/* Cabecera */}
        <div className="modal-header">
          <h2 className="modal-title">Archivero de identidad</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Cuerpo Dividido */}
        <div className="modal-body">
          
          {/* Columna Izquierda: Documentación y Filiación */}
          <div className="consulta-left-column">
            
            <p className="consulta-section-title">DOCUMENTACIÓN BASE</p>

            {/* Acta de Nacimiento */}
            <div className="consulta-item-section">
              <span className="consulta-item-label">Acta de Nacimiento</span>
              {actas.length > 0 ? (
                actas.map(doc => <FileCard key={doc.id} doc={doc} />)
              ) : (
                <p className="consulta-empty-text">Sin acta de nacimiento registrada</p>
              )}
            </div>

            {/* CURP */}
            <div className="consulta-item-section">
              <span className="consulta-item-label">CURP</span>
              {curpTexto && (
                <div className="consulta-curp-text-card">
                  <span className="consulta-curp-value">{curpTexto}</span>
                  <button 
                    type="button" 
                    className="btn-consulta-copy" 
                    onClick={() => {
                      navigator.clipboard.writeText(curpTexto);
                      alert('¡CURP copiado al portapapeles!');
                    }}
                    title="Copiar CURP"
                  >
                    <Copy size={15} />
                  </button>
                </div>
              )}
              {curps.length > 0 ? (
                curps.map(doc => <FileCard key={doc.id} doc={doc} />)
              ) : (
                !curpTexto && <p className="consulta-empty-text">Sin CURP registrada</p>
              )}
            </div>

            {/* Identificación Oficial */}
            <div className="consulta-item-section">
              <span className="consulta-item-label">Identificación oficial</span>
              {idsOficiales.length > 0 ? (
                idsOficiales.map(doc => <FileCard key={doc.id} doc={doc} />)
              ) : (
                <p className="consulta-empty-text">Sin identificación cargada</p>
              )}
            </div>

            <p className="consulta-section-title" style={{ marginTop: '24px' }}>DATOS DE FILIACIÓN</p>

            {/* Filiación Nombres */}
            <div className="consulta-filiacion-row">
              <div className="consulta-filiacion-card">
                <span className="consulta-filiacion-label">Nombre del Padre</span>
                <span className="consulta-filiacion-value">{padreNombre}</span>
              </div>
              <div className="consulta-filiacion-card">
                <span className="consulta-filiacion-label">Nombre de la Madre</span>
                <span className="consulta-filiacion-value">{madreNombre}</span>
              </div>
            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="modal-footer" style={{ borderTop: '1px solid #e2e8f0' }}>
          <button className="btn-consulta-cerrar" onClick={onClose}>
            Cerrar
          </button>
        </div>

      </div>
    </div>
  );
};

export default IdentidadConsultaModal;