/**
 * IdentidadArchiveroView — Vista de consulta del archivero de identidad
 * Layout: DOCUMENTACIÓN BASE por tipo (izquierda) + Checklist (derecha)
 * Cada archivo tiene ícono de ojo que abre vista previa
 */
import React from 'react';
import { Eye, File, Edit2 } from 'lucide-react';
import './IdentidadArchiveroView.css';

const TIPOS_MAP = {
  '1': 'Acta de Nacimiento',
  '2': 'CURP',
  '3': 'INE',
  '4': 'Pasaporte',
  '5': 'Cédula Profesional',
  '6': 'Visa',
  '7': 'Cartilla Militar',
  '8': 'Otro',
};

const ID_OFICIAL_IDS = ['3', '4', '5', '6', '7', '8'];

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('es-MX', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

const fmtSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// ─── FileCard ─────────────────────────────────────────────────────────────
const FileCard = ({ doc, onPreview }) => {
  const hasFile = !!doc.ruta_almacenamiento;

  return (
    <div className="arq-file-card">
      <span className="arq-file-card-icon">
        <File size={16} />
      </span>
      <div className="arq-file-card-info">
        <span className="arq-file-card-name">
          {doc.nombre_archivo || doc.titulo}
        </span>
        {(doc.fecha_subida || doc.creado_en) && (
          <span className="arq-file-card-meta">
            Cargado el {fmtDate(doc.fecha_subida || doc.creado_en)}
            {doc.tamano_bytes ? ` · ${fmtSize(doc.tamano_bytes)}` : ''}
          </span>
        )}
      </div>
      {hasFile && (
        <button
          type="button"
          className="arq-file-card-ver"
          onClick={() => onPreview(doc)}
          title="Vista previa"
        >
          <Eye size={15} />
        </button>
      )}
    </div>
  );
};

// ─── DocGroup ─────────────────────────────────────────────────────────────
const DocGroup = ({ label, docs, onPreview }) => (
  <div className="arq-doc-group">
    <p className="arq-doc-group-label">{label}</p>
    {docs.length === 0 ? (
      <p className="arq-doc-empty">Sin archivos registrados</p>
    ) : (
      docs.map((doc) => (
        <FileCard
          key={doc.id || doc.documento_id}
          doc={doc}
          onPreview={onPreview}
        />
      ))
    )}
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────
const IdentidadArchiveroView = ({
  documentos = [],
  onPreviewFile,
  onEdit,
}) => {
  // Agrupar por tipo
  const actas      = documentos.filter(d => String(d.tipo_documento_id) === '1');
  const curps      = documentos.filter(d => String(d.tipo_documento_id) === '2');
  const idOficiales= documentos.filter(d => ID_OFICIAL_IDS.includes(String(d.tipo_documento_id)));

  const handlePreview = (doc) => {
    if (doc.ruta_almacenamiento && onPreviewFile) {
      onPreviewFile({
        nombre_archivo: doc.nombre_archivo || doc.titulo,
        url: `http://localhost:4000${doc.ruta_almacenamiento}`,
        tipo_mime: doc.tipo_mime || 'application/pdf',
      });
    }
  };

  const checklistItems = [
    { label: 'Acta de nacimiento', done: actas.length > 0 },
    { label: 'CURP',               done: curps.length > 0 },
    { label: 'Identificación oficial', done: idOficiales.length > 0 },
  ];

  return (
    <div className="arq-layout">
      {/* ─── COLUMNA IZQUIERDA: Documentación Base ─── */}
      <div className="arq-left">
        <p className="arq-cat-label">DOCUMENTACIÓN BASE</p>

        <DocGroup
          label="Acta de Nacimiento"
          docs={actas}
          onPreview={handlePreview}
        />

        <DocGroup
          label="CURP"
          docs={curps}
          onPreview={handlePreview}
        />

        {/* ID oficiales agrupados por subtipo */}
        <div className="arq-doc-group">
          <p className="arq-doc-group-label">Identificación oficial</p>
          {idOficiales.length === 0 ? (
            <p className="arq-doc-empty">Sin archivos registrados</p>
          ) : (
            idOficiales.map((doc) => (
              <div key={doc.id || doc.documento_id}>
                {TIPOS_MAP[String(doc.tipo_documento_id)] && (
                  <p className="arq-id-sublabel">
                    {TIPOS_MAP[String(doc.tipo_documento_id)]}
                  </p>
                )}
                <FileCard doc={doc} onPreview={handlePreview} />
              </div>
            ))
          )}
        </div>
      </div>

      {/* ─── COLUMNA DERECHA: Checklist + acción ─── */}
      <div className="arq-right">
        <p className="arq-checklist-title">TU ARCHIVERO</p>
        <div className="arq-checklist">
          {checklistItems.map((item, i) => (
            <div key={i} className="arq-check-item">
              <span
                className={`arq-check-circle ${
                  item.done ? 'arq-check-circle--done' : ''
                }`}
              >
                {item.done && '✓'}
              </span>
              <span className="arq-check-label">{item.label}</span>
            </div>
          ))}
        </div>

        {onEdit && (
          <button
            type="button"
            className="arq-edit-btn"
            onClick={onEdit}
          >
            <Edit2 size={14} />
            Agregar documentos
          </button>
        )}
      </div>
    </div>
  );
};

export default IdentidadArchiveroView;
