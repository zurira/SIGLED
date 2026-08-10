// ============================================================
// FiscalFormModal — Agregar / Editar perfiles fiscales (SAT)
// ============================================================
import React, { useRef, useState, useEffect } from 'react';
import { X, CloudUpload, Trash2, Eye, RefreshCw, AlertCircle, EyeOff } from 'lucide-react';
import { getFiscales } from '../../services/documentos.service';
import { buildFileUrl } from '../../utils/fileUtils';
import '../../css/FiscalFormModal.css';

const INITIAL_FORM = {
  tipo_persona:         'FISICA',
  rfc:                  '',
  contrasena_ciec:      '',
  direccion_fiscal:     '',
  efirma_llave:         '',
  efirma_expira:        '',
  obligaciones_fiscales:'',
  cfdis_recurrentes:    '',
  razon_social:         '',
  representante_legal:  '',
};

const DOC_TYPES_MORAL = [
  { id: 'CONSTITUCION', label: 'Documentos de constitución de empresa' },
  { id: 'OPINION_CUMPLIMIENTO', label: 'Opinión de cumplimiento' },
  { id: 'ACUSE_DECLARACIONES', label: 'Acuse de declaraciones anuales' },
  { id: 'ACTA_CONSTITUTIVA', label: 'Acta constitutiva' },
  { id: 'ESTATUTOS_CONTRATOS', label: 'Estatutos y contratos' },
  { id: 'LLAVE_PRIVADA', label: 'Llave privada (.key)' },
  { id: 'CERTIFICADO', label: 'Certificado (.cer)' },
  { id: 'OTRO', label: 'Otro' },
];

const DOC_TYPES_FISICA = [
  { id: 'OPINION_CUMPLIMIENTO', label: 'Opinión de cumplimiento' },
  { id: 'ACUSE_DECLARACIONES', label: 'Acuse de declaraciones anuales' },
  { id: 'LLAVE_PRIVADA', label: 'Llave privada (.key)' },
  { id: 'CERTIFICADO', label: 'Certificado (.cer)' },
  { id: 'OTRO', label: 'Otro' },
];

const FiscalFormModal = ({ isOpen, onClose, onSave, registroInicial = null, onPreviewCustom }) => {
  const fileInputRef    = useRef(null);
  const replaceInputRef = useRef(null);

  const [form, setForm]             = useState(INITIAL_FORM);
  const [filesState, setFilesState] = useState([]);
  const [filesToDelete, setFilesToDelete] = useState([]);
  const [documentType, setDocumentType]   = useState('');
  const [replacingId, setReplacingId]     = useState(null);
  const [errorMsg, setErrorMsg]     = useState('');
  const [registros, setRegistros]   = useState([]);
  const [showCiec, setShowCiec]     = useState(false);
  const [showEfirma, setShowEfirma] = useState(false);

  const isEditMode = !!registroInicial;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setShowCiec(false);
    setShowEfirma(false);

    if (isEditMode && registroInicial) {
      setForm({
        tipo_persona:          registroInicial.tipo_persona || 'FISICA',
        rfc:                   registroInicial.rfc || '',
        contrasena_ciec:       registroInicial.contrasena_ciec || '',
        direccion_fiscal:      registroInicial.direccion_fiscal || '',
        efirma_llave:          registroInicial.efirma_llave || '',
        efirma_expira:         registroInicial.efirma_expira?.substring?.(0, 10) || '',
        obligaciones_fiscales: registroInicial.obligaciones_fiscales || '',
        cfdis_recurrentes:     registroInicial.cfdis_recurrentes || '',
        razon_social:          registroInicial.razon_social || '',
        representante_legal:   registroInicial.representante_legal || '',
      });
      setFilesState((registroInicial.archivos || []).map(a => ({
        id: a.id || a.archivo_id || Math.random(),
        nombre: a.nombre_archivo || a.nombre || 'Documento adjunto',
        tipo_doc: a.tipo_doc || 'Documento',
        ruta_almacenamiento: a.ruta_almacenamiento || a.archivo_path || '',
        fileObj: null,
      })));
    } else {
      setForm(INITIAL_FORM);
      setFilesState([]);
    }

    setFilesToDelete([]);
    setDocumentType('');
    setReplacingId(null);

    getFiscales()
      .then(res => setRegistros(Array.isArray(res) ? res : []))
      .catch(() => setRegistros([]));
  }, [isOpen, registroInicial]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  // ── Determinar opciones de tipos de documento ─────────────────────────────
  const docTypeOptions = form.tipo_persona === 'MORAL' ? DOC_TYPES_MORAL : DOC_TYPES_FISICA;

  // ── Checklist ─────────────────────────────────────────────────────────────
  const hasCer = filesState.some(f => f.tipo_doc === 'CERTIFICADO');
  const hasKey = filesState.some(f => f.tipo_doc === 'LLAVE_PRIVADA');

  const requisitos = [
    { label: 'RFC',                        done: !!form.rfc },
    { label: 'Contraseña CIEC',            done: !!form.contrasena_ciec },
    { label: 'Dirección fiscal',           done: !!form.direccion_fiscal },
    { label: 'Certificado (.cer) *',       done: hasCer },
    { label: 'Llave privada (.key) *',     done: hasKey },
    { label: 'Llave e.firma',              done: !!form.efirma_llave },
    { label: 'Vigencia e.firma',           done: !!form.efirma_expira },
  ];

  // ── Archivos ───────────────────────────────────────────────────────────────
  const addFileToQueue = (file) => {
    if (!documentType) return;
    setFilesState(prev => [...prev, {
      id: `queue-${Date.now()}-${Math.random()}`,
      nombre: file.name,
      tipo_doc: documentType,
      fileObj: file,
    }]);
    setDocumentType('');
  };

  const handleDeleteFile = (e, f) => {
    e?.preventDefault(); e?.stopPropagation();
    if (!String(f.id).startsWith('queue-')) {
      setFilesToDelete(prev => [...prev, f.id]);
    }
    setFilesState(prev => prev.filter(x => x.id !== f.id));
  };

  const handlePreviewFile = (e, f) => {
    e?.preventDefault(); e?.stopPropagation();
    if (f.fileObj) {
      onPreviewCustom({ nombre_archivo: f.nombre, url: URL.createObjectURL(f.fileObj) });
    } else {
      onPreviewCustom({ nombre_archivo: f.nombre, url: buildFileUrl(f.ruta_almacenamiento) });
    }
  };

  const triggerReplace = (e, id) => {
    e?.preventDefault(); e?.stopPropagation();
    setReplacingId(id);
    replaceInputRef.current.click();
  };

  const executeReplace = (file) => {
    if (!file || !replacingId) return;
    const original = filesState.find(f => f.id === replacingId);
    if (!original) return;

    if (!String(replacingId).startsWith('queue-')) {
      setFilesToDelete(prev => [...prev, replacingId]);
    }

    const nuevo = {
      id: `queue-${Date.now()}-${Math.random()}`,
      nombre: file.name,
      tipo_doc: original.tipo_doc,
      fileObj: file,
    };
    setFilesState(prev => prev.map(f => f.id === replacingId ? nuevo : f));
    setReplacingId(null);
  };

  // ── Guardar ───────────────────────────────────────────────────────────────
  const handleSave = (estado) => {
    setErrorMsg('');
    if (!form.rfc) { setErrorMsg('El RFC es obligatorio.'); return; }

    // En publicado exigir todos los campos obligatorios
    if (estado === 'published') {
      if (!form.contrasena_ciec)  { setErrorMsg('La contraseña CIEC es obligatoria para publicar.'); return; }
      if (!form.direccion_fiscal) { setErrorMsg('La dirección fiscal es obligatoria para publicar.'); return; }
      const hasCer = filesState.some(f => f.tipo_doc === 'CERTIFICADO');
      const hasKey = filesState.some(f => f.tipo_doc === 'LLAVE_PRIVADA');
      if (!hasCer) { setErrorMsg('Debes subir el archivo .cer (Certificado) para publicar.'); return; }
      if (!hasKey) { setErrorMsg('Debes subir el archivo .key (Llave privada) para publicar.'); return; }
    }

    onSave({ form, filesState, filesToDelete, estado });
  };

  return (
    <div className="fis-overlay">
      <div className="fis-container">

        <div className="fis-header">
          <h2 className="fis-title">{isEditMode ? 'Editar perfil fiscal' : 'Nuevo perfil fiscal (SAT)'}</h2>
          <button className="fis-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="fis-body">
          <div className="fis-left">

            <div className="fis-section-block">
              <h3 className="fis-section-title">Datos generales</h3>
              
              <div className="fis-form-group">
                <label className="fis-label">Tipo de persona *</label>
                <div className="vault-toggle-pair">
                  <button type="button" className={`vault-toggle-btn ${form.tipo_persona === 'FISICA' ? 'active' : ''}`}
                    onClick={() => {
                      setForm({ ...form, tipo_persona: 'FISICA' });
                      setDocumentType('');
                    }}>
                    Física
                  </button>
                  <button type="button" className={`vault-toggle-btn ${form.tipo_persona === 'MORAL' ? 'active' : ''}`}
                    onClick={() => {
                      setForm({ ...form, tipo_persona: 'MORAL' });
                      setDocumentType('');
                    }}>
                    Moral
                  </button>
                </div>
              </div>

              <div className="fis-form-group">
                <label className="fis-label">RFC *</label>
                <input className="fis-input" placeholder="XAXX010101000"
                  value={form.rfc} disabled={isEditMode}
                  onChange={e => setForm({ ...form, rfc: e.target.value.toUpperCase() })} />
              </div>

              {form.tipo_persona === 'MORAL' && (
                <>
                  <div className="fis-form-group">
                    <label className="fis-label">Razón social</label>
                    <input className="fis-input" placeholder="Nombre de la empresa"
                      value={form.razon_social}
                      onChange={e => setForm({ ...form, razon_social: e.target.value })} />
                  </div>
                  <div className="fis-form-group">
                    <label className="fis-label">Representante legal</label>
                    <input className="fis-input" placeholder="Nombre completo"
                      value={form.representante_legal}
                      onChange={e => setForm({ ...form, representante_legal: e.target.value })} />
                  </div>
                </>
              )}

              <div className="fis-form-group">
                <label className="fis-label">Dirección fiscal completa *</label>
                <input className="fis-input" placeholder="Calle, número, colonia, ciudad, CP"
                  value={form.direccion_fiscal}
                  onChange={e => setForm({ ...form, direccion_fiscal: e.target.value })} />
              </div>
            </div>

            <div className="fis-section-block">
              <h3 className="fis-section-title">Credenciales SAT</h3>
              
              <div className="fis-form-group">
                <label className="fis-label">Contraseña CIEC *</label>
                <div className="fis-input-wrap">
                  <input className="fis-input" type={showCiec ? 'text' : 'password'}
                    placeholder="••••••••" value={form.contrasena_ciec}
                    onChange={e => setForm({ ...form, contrasena_ciec: e.target.value })} />
                  <button type="button" className="fis-eye-btn" onClick={() => setShowCiec(p => !p)}>
                    {showCiec ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="fis-form-group">
                <label className="fis-label">Llave de e.firma *</label>
                <div className="fis-input-wrap">
                  <input className="fis-input" type={showEfirma ? 'text' : 'password'}
                    placeholder="Contraseña de e.firma" value={form.efirma_llave}
                    onChange={e => setForm({ ...form, efirma_llave: e.target.value })} />
                  <button type="button" className="fis-eye-btn" onClick={() => setShowEfirma(p => !p)}>
                    {showEfirma ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="fis-form-group">
                <label className="fis-label">Vigencia e.firma *</label>
                <input className="fis-input" type="date" value={form.efirma_expira}
                  onChange={e => setForm({ ...form, efirma_expira: e.target.value })} />
              </div>
            </div>

            <div className="fis-section-block">
              <h3 className="fis-section-title">Obligaciones fiscales</h3>
              
              <div className="fis-form-group">
                <label className="fis-label">Obligaciones fiscales actuales</label>
                <textarea className="fis-textarea" placeholder="Ej. ISR mensual, IVA bimestral..."
                  value={form.obligaciones_fiscales}
                  onChange={e => setForm({ ...form, obligaciones_fiscales: e.target.value })} />
              </div>

              <div className="fis-form-group">
                <label className="fis-label">CFDIs recurrentes</label>
                <textarea className="fis-textarea" placeholder="Facturación mensual a clientes, etc."
                  value={form.cfdis_recurrentes}
                  onChange={e => setForm({ ...form, cfdis_recurrentes: e.target.value })} />
              </div>
            </div>


            {/* Selector de tipo + dropzone */}
            <div className="fis-form-group" style={{ marginTop: '4px' }}>
              <label className="fis-label">Tipo de documento *</label>
              <select className="fis-input" value={documentType}
                onChange={e => setDocumentType(e.target.value)}>
                <option value="">Selecciona una opción…</option>
                {docTypeOptions.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            {documentType === '' ? (
              <div className="fis-dropzone-area disabled" style={{ marginTop: '10px' }}>
                <CloudUpload size={28} className="fis-dropzone-icon" />
                <p className="fis-dropzone-text-main">Haz clic para cargar</p>
                <p className="fis-dropzone-text-sub">Primero selecciona el tipo de documento</p>
              </div>
            ) : (
              <div className="fis-dropzone-area" style={{ marginTop: '10px' }}
                onClick={() => fileInputRef.current.click()}>
                <CloudUpload size={28} className="fis-dropzone-icon" />
                <p className="fis-dropzone-text-main">Haz clic para cargar</p>
                <p className="fis-dropzone-text-sub">
                  {documentType === 'LLAVE_PRIVADA' ? 'Solo .key (máx. 10 MB)' :
                   documentType === 'CERTIFICADO'   ? 'Solo .cer (máx. 10 MB)' :
                   'PDF, JPG o PNG (máx. 10 MB)'}
                </p>
                <input type="file" ref={fileInputRef} style={{ display: 'none' }}
                  accept={
                    documentType === 'LLAVE_PRIVADA' ? '.key' :
                    documentType === 'CERTIFICADO'   ? '.cer' :
                    '.pdf,.jpg,.jpeg,.png'
                  }
                  onChange={e => {
                    if (e.target.files[0]) { addFileToQueue(e.target.files[0]); }
                    e.target.value = null;
                  }} />
              </div>
            )}

            {/* Input oculto para reemplazar */}
            <input type="file" ref={replaceInputRef} style={{ display: 'none' }}
              accept=".pdf,.jpg,.jpeg,.png,.key,.cer"
              onChange={e => { if (e.target.files[0]) { executeReplace(e.target.files[0]); } e.target.value = null; }} />
          </div>

          {/* ── PANEL DERECHO ── */}
          <div className="fis-right">
            <div>
              <p className="fis-right-title">TU ARCHIVERO</p>
              <p className="fis-right-subtitle">Estado del perfil fiscal</p>
              <ul className="fis-checklist">
                {requisitos.map((r, i) => (
                  <li key={i} className="fis-check-item">
                    <span className={`fis-check-circle ${r.done ? 'done' : 'pending'}`}>{r.done ? '✓' : ''}</span>
                    <div className="fis-check-info">
                      <span className="fis-check-label">{r.label}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {registros.length > 0 && (
              <div className="fis-sidebar-section">
                <p className="fis-right-title">RFCs REGISTRADOS</p>
                {registros.map((r, i) => (
                  <div key={i} className="fis-sidebar-card">
                    <span className="fis-sidebar-card-title">RFC: {r.rfc || '—'}</span>
                    <span className="fis-sidebar-card-sub">{r.tipo_persona === 'MORAL' ? 'Persona Moral' : 'Persona Física'}</span>
                    <span className={`fis-sidebar-badge ${r.publicado ? 'publicado' : 'borrador'}`}>
                      {r.publicado ? 'Publicado' : 'Borrador'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Archivos cargados */}
            {filesState.length > 0 && (
              <div className="fis-sidebar-section">
                <p className="fis-right-title">ARCHIVOS CARGADOS</p>
                <p className="fis-right-subtitle">{filesState.length} archivo{filesState.length !== 1 ? 's' : ''} en el registro</p>
                {filesState.map((f) => (
                  <div key={f.id} className="fis-file-row">
                    <span className="fis-file-icon">📄</span>
                    <div className="fis-file-info">
                      <span className="fis-file-name" title={f.nombre}>{f.nombre}</span>
                      <span className="fis-file-tipo">
                        {docTypeOptions.find(opt => opt.id === f.tipo_doc)?.label || f.tipo_doc}
                      </span>
                    </div>
                    <div className="fis-file-actions">
                      <button type="button" className="fis-file-btn fis-file-btn--delete"
                        title="Eliminar" onClick={e => handleDeleteFile(e, f)}>
                        <Trash2 size={14} />
                      </button>
                      <button type="button" className="fis-file-btn"
                        title="Vista previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={14} />
                      </button>
                      <button type="button" className="fis-file-btn fis-file-btn--replace"
                        title="Reemplazar" onClick={e => triggerReplace(e, f.id)}>
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="fis-footer">
          {errorMsg && (
            <div className="fis-error-banner" role="alert">
              <AlertCircle size={15} /><span>{errorMsg}</span>
            </div>
          )}
          <div className="fis-footer-actions">
            <button className="fis-btn-draft"   onClick={() => handleSave('draft')}>Guardar como Borrador</button>
            <button className="fis-btn-publish" onClick={() => handleSave('published')}>Publicar documento</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FiscalFormModal;
