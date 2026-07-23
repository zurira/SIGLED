/**
 * DocumentEditModal — Layout unificado de doble columna para edición/creación
 * Columna izquierda: formulario | Columna derecha: archivero + panel extra
 */
import React, { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import './DocumentEditModal.css';

const DocumentEditModal = ({
  leftContent,
  archiveroChecklist = [],
  rightPanelExtra,
  textoAyuda,
  onSaveDraft,
  onSavePublish,
  onCancel,
  isSaving = false,
  showActions = true,
}) => {
  const [expandedChecklist, setExpandedChecklist] = useState(true);

  const getStateInfo = (estado) => {
    const stateMap = {
      borrador: { label: 'Borrador', description: 'Incompleto, no visible para beneficiarios', color: '#f59e0b' },
      publicado: { label: 'Publicado', description: 'Listo y accesible para beneficiarios', color: '#10b981' },
      por_corregir: { label: 'Por corregir', description: 'Rechazado o necesita cambios', color: '#ef4444' },
    };
    return stateMap[estado] || stateMap.borrador;
  };

  return (
    <div className="document-edit-modal modal-split-layout">
      {/* Columna izquierda: formulario */}
      <div className="edit-left modal-left-column">
        <div className="edit-form-wrapper">{leftContent}</div>
        {showActions && (
          <div className="edit-actions modal-dual-buttons">
            <button type="button" className="btn-draft-action" onClick={onSaveDraft} disabled={isSaving}>
              Guardar como Borrador
            </button>
            <button type="button" className="btn-publish-action" onClick={onSavePublish} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Publicar documento'}
            </button>
          </div>
        )}
      </div>

      {/* Columna derecha: archivero + registros + documentos */}
      <div className="edit-right modal-right-column">
        <div className="checklist-header">
          <button
            type="button"
            className="checklist-toggle"
            onClick={() => setExpandedChecklist(!expandedChecklist)}
          >
            <h4 className="archivero-section-title">TU ARCHIVERO</h4>
            <ChevronDown
              size={16}
              style={{ transform: expandedChecklist ? 'rotate(180deg)' : 'rotate(0)' }}
            />
          </button>
        </div>

        {expandedChecklist && (
          <div className="archivero-list-new">
            {archiveroChecklist.map((item, idx) => (
              <div key={idx} className="archivero-item-new">
                {item.completo ? (
                  <span className="archivero-circle-check"><Check size={12} strokeWidth={3} /></span>
                ) : (
                  <span className="archivero-circle-empty" />
                )}
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        )}

        {textoAyuda && (
          <p style={{
            fontSize: '11px', color: '#64748b', lineHeight: '1.4', marginTop: '10px',
            padding: '8px 12px', backgroundColor: '#f8fafc', borderRadius: '6px', borderLeft: '3px solid #2563eb',
          }}>
            {textoAyuda}
          </p>
        )}

        {rightPanelExtra}

        <div className="state-info" style={{ marginTop: '16px' }}>
          <h4 className="archivero-section-title">Estados del documento</h4>
          <div className="state-options">
            {['borrador', 'publicado', 'por_corregir'].map((estado) => {
              const info = getStateInfo(estado);
              return (
                <div key={estado} className={`state-option state-${estado}`}>
                  <div className="state-color" style={{ backgroundColor: info.color }} />
                  <div className="state-text">
                    <p className="state-name">{info.label}</p>
                    <p className="state-description">{info.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentEditModal;
