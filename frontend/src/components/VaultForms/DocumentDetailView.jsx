/**
 * DocumentDetailView — Vista de lectura de documento publicado
 * Estructura: Documentación base (izquierda) + Datos asociados (derecha)
 */
import React, { useState } from 'react';
import { ChevronDown, Eye, Download, Edit2, Copy } from 'lucide-react';
import './DocumentDetailView.css';

const CopyableField = ({ label, value, masked = false }) => {
  const [revealed, setRevealed] = useState(false);
  if (!value) return null;

  const displayValue = masked && !revealed ? '••••••••' : value;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="document-field-card">
      <label className="field-label">{label}</label>
      <input type="text" className="field-input read-only" value={displayValue} readOnly />
      {masked && (
        <button type="button" className="btn-copy-field" onClick={() => setRevealed(!revealed)} title={revealed ? 'Ocultar' : 'Revelar'}>
          <Eye size={14} />
        </button>
      )}
      <button type="button" className="btn-copy-field" onClick={copy} title="Copiar">
        <Copy size={14} />
      </button>
    </div>
  );
};

const DocumentDetailView = ({
  document,
  categoria,
  onEdit,
  onReplace,
  renderDetailedFields,
}) => {
  const [expandedSections, setExpandedSections] = useState({});

  const toggleSection = (sectionId) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const getStatusBadge = (estado) => {
    const statusMap = {
      publicado: { label: 'Publicado', className: 'badge-published' },
      borrador: { label: 'Borrador', className: 'badge-draft' },
      por_corregir: { label: 'Por corregir', className: 'badge-pending' },
    };
    const status = statusMap[estado] || statusMap.borrador;
    return (
      <span className={`document-badge ${status.className}`}>
        {status.label}
      </span>
    );
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="document-detail-view">
      {/* COLUMNA IZQUIERDA: DOCUMENTACIÓN BASE */}
      <div className="detail-left">
        <h3 className="detail-section-title">Documentación Base</h3>

        {/* Sección de archivo */}
        {document.archivo && (
          <div className="document-file-card">
            <div className="file-icon">
              <Eye size={20} />
            </div>
            <div className="file-info">
              <p className="file-name">{document.archivo.nombre_archivo}</p>
              <p className="file-meta">
                Cargado el {formatDate(document.archivo.fecha_subida)} •{' '}
                {(document.archivo.tamano_bytes / 1024).toFixed(1)} KB
              </p>
            </div>
            <button className="btn-view-file" title="Ver documento">
              <Eye size={16} />
              <span>Ver</span>
            </button>
            <button className="btn-download-file" title="Descargar documento">
              <Download size={16} />
            </button>
          </div>
        )}

        {/* CURP para identidad */}
        {categoria === 'IDENTIDAD' && document.curp && (
          <CopyableField label="CURP" value={document.curp} />
        )}
      </div>

      {/* COLUMNA DERECHA: DATOS ASOCIADOS */}
      <div className="detail-right">
        {/* Header con estado y acciones */}
        <div className="detail-header">
          <div>
            <h3 className="detail-subtitle">{document.titulo}</h3>
            <p className="detail-description">{document.descripcion}</p>
          </div>
          {getStatusBadge(document.estado_documento || 'borrador')}
        </div>

        {/* Botones de acción */}
        <div className="detail-actions">
          <button
            className="btn-edit-detail"
            onClick={() => onEdit(document)}
            title="Editar documento"
          >
            <Edit2 size={16} />
            <span>Editar</span>
          </button>
          <button
            className="btn-replace-detail"
            onClick={() => onReplace(document)}
            title="Reemplazar documento"
          >
            <Edit2 size={16} />
            <span>Reemplazar</span>
          </button>
        </div>

        {/* Datos específicos por categoría */}
        <div className="detail-fields">
          {renderDetailedFields && renderDetailedFields(document, CopyableField)}
        </div>

        {/* Timeline de versiones */}
        <div className="detail-versions">
          <button
            className="versions-toggle"
            onClick={() => toggleSection('versions')}
          >
            <span>Historial de versiones</span>
            <ChevronDown
              size={16}
              style={{
                transform: expandedSections.versions
                  ? 'rotate(180deg)'
                  : 'rotate(0)',
              }}
            />
          </button>
          {expandedSections.versions && (
            <div className="versions-list">
              <div className="version-item">
                <span className="version-date">
                  {formatDate(document.creado_en)}
                </span>
                <span className="version-status">Versión actual</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentDetailView;
