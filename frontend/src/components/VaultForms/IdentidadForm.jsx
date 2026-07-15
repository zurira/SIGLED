// ============================================================
// IdentidadForm — Layout tipo file-manager siguiendo diseño Figma
// Secciones: Acta de Nacimiento | CURP | Identificación oficial
// ============================================================
import React, { useState } from 'react';
import { Upload, Trash2, Eye, File } from 'lucide-react';

// ─── Datos de tipo ────────────────────────────────────────────────────────
export const TIPOS_IDENTIDAD = [
  { id: '1', label: 'Acta de Nacimiento',           key: 'ACTA_NACIMIENTO' },
  { id: '2', label: 'CURP',                          key: 'CURP' },
  { id: '3', label: 'Identificación oficial (INE)',  key: 'INE' },
  { id: '4', label: 'Pasaporte',                     key: 'PASAPORTE' },
  { id: '5', label: 'Cédula Profesional',            key: 'CEDULA' },
  { id: '6', label: 'Visa',                          key: 'VISA' },
  { id: '7', label: 'Cartilla Militar',              key: 'CARTILLA' },
  { id: '8', label: 'Otro',                          key: 'OTRO' },
];

export const DOCS_OBLIGATORIOS = TIPOS_IDENTIDAD.slice(0, 3);

// Tipos que van dentro de "Identificación oficial"
const ID_OFICIAL_TIPOS = TIPOS_IDENTIDAD.slice(2);
const ID_OFICIAL_IDS = ID_OFICIAL_TIPOS.map(t => t.id); // ['3'..'8']

// ─── FileRow — fila de archivo individual ─────────────────────────────────
const FileRow = ({ nombre, fecha, onDelete, onPreview, isPending = false }) => {
  const fmtDate = (d) =>
    d
      ? new Date(d).toLocaleDateString('es-MX', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';

  return (
    <div className={`ident-file-row${isPending ? ' ident-file-row--pending' : ''}`}>
      <span className="ident-file-icon-wrap">
        <File size={15} />
      </span>
      <div className="ident-file-info">
        <span className="ident-file-name">{nombre}</span>
        {fecha && !isPending && (
          <span className="ident-file-date">Cargado el {fmtDate(fecha)}</span>
        )}
        {isPending && <span className="ident-file-pending-tag">En cola</span>}
      </div>
      <div className="ident-file-actions">
        {!isPending && onPreview && (
          <button
            type="button"
            className="ident-file-btn"
            onClick={onPreview}
            title="Vista previa"
          >
            <Eye size={14} />
          </button>
        )}
        <button
          type="button"
          className="ident-file-btn ident-file-btn--delete"
          onClick={onDelete}
          title="Eliminar"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
};

// ─── DropzoneMini ─────────────────────────────────────────────────────────
const DropzoneMini = ({ hasDocs, onFileAdd }) => (
  <label className="ident-dropzone-mini">
    <Upload size={16} />
    <span>{hasDocs ? 'Agregar otro archivo' : 'Haz clic para subir'}</span>
    <span className="ident-dropzone-sub">PDF, JPG, PNG · máx. 10 MB</span>
    <input
      type="file"
      style={{ display: 'none' }}
      accept=".pdf,.png,.jpg,.jpeg"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onFileAdd(f);
        e.target.value = '';
      }}
    />
  </label>
);

// ─── Main Component ───────────────────────────────────────────────────────
const IdentidadForm = ({
  form,
  setForm,
  archivosCola = {},
  onFileForKey,
  documentosExistentes = [],
  onDeleteDoc = () => {},
  onPreviewFile = () => {},
}) => {
  const [idOficialKey, setIdOficialKey] = useState('INE');

  // Si viene un tipo pre-seleccionado, modo "single-tipo"
  const tipoPreSelected = form.tipo_documento_id
    ? TIPOS_IDENTIDAD.find(t => t.id === String(form.tipo_documento_id))
    : null;
  const isSingleMode = !!tipoPreSelected;

  // ── Agrupar docs existentes por tipo ──
  const actas      = documentosExistentes.filter(d => String(d.tipo_documento_id) === '1');
  const curps      = documentosExistentes.filter(d => String(d.tipo_documento_id) === '2');
  const idOficiales= documentosExistentes.filter(d => ID_OFICIAL_IDS.includes(String(d.tipo_documento_id)));

  // ── Helpers ──
  const handlePreviewDoc = (doc) => {
    if (doc.ruta_almacenamiento) {
      onPreviewFile({
        nombre_archivo: doc.nombre_archivo || doc.titulo,
        url: `http://localhost:4000${doc.ruta_almacenamiento}`,
        tipo_mime: doc.tipo_mime || 'application/pdf',
      });
    }
  };

  const idOficialHasPending = () =>
    ID_OFICIAL_TIPOS.some(t => archivosCola[t.key]);

  // ─── Modo Single: solo muestra el dropzone del tipo seleccionado ───────────
  if (isSingleMode) {
    const isIDOficial = ID_OFICIAL_IDS.includes(tipoPreSelected.id);
    const fileKey = isIDOficial ? tipoPreSelected.key : tipoPreSelected.key;
    const archivoPendiente = archivosCola[fileKey];

    return (
      <div className="vault-form">
        <div className="ident-section">
          <div className="ident-section-header">
            <span className="ident-section-label">
              {tipoPreSelected.label}
              {['1','2','3'].includes(tipoPreSelected.id) && (
                <span className="ident-required"> *</span>
              )}
            </span>
          </div>

          {archivoPendiente && (
            <FileRow
              nombre={archivoPendiente.name}
              isPending
              onDelete={() => onFileForKey(fileKey, null)}
            />
          )}

          <DropzoneMini
            hasDocs={!!archivoPendiente}
            onFileAdd={(f) => onFileForKey(fileKey, f)}
          />
        </div>

        <div className="vault-form-group">
          <label className="vault-label" htmlFor="id-desc">
            Descripción (opcional)
          </label>
          <textarea
            id="id-desc"
            className="vault-input"
            rows={2}
            placeholder="Notas adicionales..."
            value={form.descripcion || ''}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          />
        </div>
      </div>
    );
  }

  // ─── Modo completo: muestra las 3 secciones ────────────────────────────────
  return (
    <div className="vault-form">

      {/* ══ SECCIÓN 1: Acta de Nacimiento ══════════════════════════════════ */}
      <div className="ident-section">
        <div className="ident-section-header">
          <span className="ident-section-label">
            Acta de Nacimiento <span className="ident-required">*</span>
          </span>
          {(actas.length > 0 || archivosCola['ACTA_NACIMIENTO']) && (
            <span className="ident-check-mark">✓</span>
          )}
        </div>

        {actas.map(doc => (
          <FileRow
            key={doc.id || doc.documento_id}
            nombre={doc.nombre_archivo || doc.titulo}
            fecha={doc.creado_en || doc.fecha_subida}
            onDelete={() => onDeleteDoc(doc)}
            onPreview={() => handlePreviewDoc(doc)}
          />
        ))}

        {archivosCola['ACTA_NACIMIENTO'] && (
          <FileRow
            nombre={archivosCola['ACTA_NACIMIENTO'].name}
            isPending
            onDelete={() => onFileForKey('ACTA_NACIMIENTO', null)}
          />
        )}

        <DropzoneMini
          hasDocs={actas.length > 0 || !!archivosCola['ACTA_NACIMIENTO']}
          onFileAdd={(f) => onFileForKey('ACTA_NACIMIENTO', f)}
        />
      </div>

      {/* ══ SECCIÓN 2: CURP ════════════════════════════════════════════════ */}
      <div className="ident-section">
        <div className="ident-section-header">
          <span className="ident-section-label">
            CURP <span className="ident-required">*</span>
          </span>
          {(curps.length > 0 || archivosCola['CURP']) && (
            <span className="ident-check-mark">✓</span>
          )}
        </div>

        {/* Campo de texto para los 18 caracteres */}
        <input
          type="text"
          className="vault-input ident-curp-input"
          maxLength={18}
          placeholder="Ingresa los 18 caracteres de la CURP"
          value={form.curp_texto || ''}
          onChange={(e) =>
            setForm({ ...form, curp_texto: e.target.value.toUpperCase() })
          }
        />

        {curps.map(doc => (
          <FileRow
            key={doc.id || doc.documento_id}
            nombre={doc.nombre_archivo || doc.titulo}
            fecha={doc.creado_en || doc.fecha_subida}
            onDelete={() => onDeleteDoc(doc)}
            onPreview={() => handlePreviewDoc(doc)}
          />
        ))}

        {archivosCola['CURP'] && (
          <FileRow
            nombre={archivosCola['CURP'].name}
            isPending
            onDelete={() => onFileForKey('CURP', null)}
          />
        )}

        <DropzoneMini
          hasDocs={curps.length > 0 || !!archivosCola['CURP']}
          onFileAdd={(f) => onFileForKey('CURP', f)}
        />
      </div>

      {/* ══ SECCIÓN 3: Identificación oficial ══════════════════════════════ */}
      <div className="ident-section">
        <div className="ident-section-header">
          <span className="ident-section-label">
            Identificación oficial (INE, Pasaporte, Visa){' '}
            <span className="ident-required">*</span>
          </span>
          {(idOficiales.length > 0 || idOficialHasPending()) && (
            <span className="ident-check-mark">✓</span>
          )}
        </div>

        {/* Docs existentes agrupados */}
        {idOficiales.map(doc => (
          <FileRow
            key={doc.id || doc.documento_id}
            nombre={`${doc.tipo_nombre ? doc.tipo_nombre + ' · ' : ''}${doc.nombre_archivo || doc.titulo}`}
            fecha={doc.creado_en || doc.fecha_subida}
            onDelete={() => onDeleteDoc(doc)}
            onPreview={() => handlePreviewDoc(doc)}
          />
        ))}

        {/* Archivos en cola de este grupo */}
        {ID_OFICIAL_TIPOS.map(t =>
          archivosCola[t.key] ? (
            <FileRow
              key={t.key}
              nombre={`${t.label.replace('Identificación oficial (', '').replace(')', '')} · ${archivosCola[t.key].name}`}
              isPending
              onDelete={() => onFileForKey(t.key, null)}
            />
          ) : null
        )}

        {/* Selector de tipo + dropzone */}
        <div className="ident-id-oficial-add">
          <select
            className="vault-input ident-id-type-sel"
            value={idOficialKey}
            onChange={(e) => setIdOficialKey(e.target.value)}
          >
            {ID_OFICIAL_TIPOS.map(t => (
              <option key={t.key} value={t.key}>
                {t.label
                  .replace('Identificación oficial (', '')
                  .replace(')', '')}
              </option>
            ))}
          </select>
          <label className="ident-dropzone-mini ident-dropzone-flex">
            <Upload size={16} />
            <span>Subir {idOficialKey}</span>
            <input
              type="file"
              style={{ display: 'none' }}
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFileForKey(idOficialKey, f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* ══ Descripción (opcional) ══════════════════════════════════════════ */}
      <div className="vault-form-group">
        <label className="vault-label" htmlFor="id-desc">
          Descripción (opcional)
        </label>
        <textarea
          id="id-desc"
          className="vault-input"
          rows={2}
          placeholder="Notas adicionales..."
          value={form.descripcion || ''}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
        />
      </div>
    </div>
  );
};

export default IdentidadForm;
