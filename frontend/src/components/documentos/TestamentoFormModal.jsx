// ============================================================
// TestamentoFormModal — Agregar / Editar testamentos y poderes
// ============================================================
import React, { useRef, useState, useEffect } from 'react';
import { X, CloudUpload, Trash2, Eye, RefreshCw, Plus, AlertCircle } from 'lucide-react';
import { getTestamentos } from '../../services/documentos.service';
import '../../css/TestamentoFormModal.css';

const INITIAL_FORM = {
  titulo:              '',
  descripcion:         '',
  beneficiarios:       '',
};

const DOC_TYPES_TESTAMENTO = [
  { id: 'TESTAMENTO_OLOGRAFO', label: 'Testamento Ológrafo' },
  { id: 'TESTAMENTO_PUBLICO_ABIERTO', label: 'Testamento Público Abierto' },
  { id: 'TESTAMENTO_PUBLICO_CERRADO', label: 'Testamento Público Cerrado' },
  { id: 'PODER_NOTARIAL', label: 'Poder Notarial' },
  { id: 'CODICILO', label: 'Codicilo' },
  { id: 'OTRO', label: 'Otro' },
];

const TestamentoFormModal = ({ isOpen, onClose, onSave, registroInicial = null, onPreviewCustom }) => {
  const fileInputRef    = useRef(null);
  const replaceInputRef = useRef(null);

  const [form, setForm]               = useState(INITIAL_FORM);
  const [filesState, setFilesState]   = useState([]);
  const [filesToDelete, setFilesToDelete] = useState([]);
  const [documentType, setDocumentType]   = useState('');
  const [replacingId, setReplacingId]     = useState(null);
  const [errorMsg, setErrorMsg]       = useState('');
  const [registros, setRegistros]     = useState([]);
  
  const [beneficiarios, setBeneficiarios] = useState([]);

  const isEditMode = !!registroInicial;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    if (isEditMode && registroInicial) {
      setForm({
        titulo:         registroInicial.titulo || '',
        descripcion:    registroInicial.descripcion || '',
        fecha_creacion: registroInicial.fecha_creacion?.substring?.(0, 10) || '',
      });
      // Inicializar beneficiarios (si es string JSON, array u otra cosa)
      try {
        if (Array.isArray(registroInicial.beneficiarios)) {
          setBeneficiarios(registroInicial.beneficiarios.map(b => ({ ...b })));
        } else if (typeof registroInicial.beneficiarios === 'string' && registroInicial.beneficiarios.trim().startsWith('[')) {
          setBeneficiarios(JSON.parse(registroInicial.beneficiarios));
        } else if (typeof registroInicial.beneficiarios === 'string' && registroInicial.beneficiarios) {
          // Fallback para strings separados por comas
          setBeneficiarios(registroInicial.beneficiarios.split(',').map(n => ({ nombre: n.trim() })));
        } else {
          setBeneficiarios([]);
        }
      } catch (e) {
        setBeneficiarios([]);
      }
      setFilesState((registroInicial.archivos || []).map(a => ({
        id: a.id,
        nombre: a.nombre_archivo,
        tipo_doc: a.tipo_doc,
        ruta_almacenamiento: a.ruta_almacenamiento,
        fileObj: null,
      })));
    } else {
      setForm(INITIAL_FORM);
      setFilesState([]);
      setBeneficiarios([]);
    }

    setFilesToDelete([]);
    setDocumentType('');
    setReplacingId(null);

    getTestamentos()
      .then(res => setRegistros(Array.isArray(res) ? res : []))
      .catch(() => setRegistros([]));
  }, [isOpen, registroInicial]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  const requisitos = [
    { label: 'Título del documento', done: !!form.titulo },
    { label: 'Fecha de creación',    done: !!form.fecha_creacion },
    { label: 'Al menos 1 beneficiario', done: beneficiarios.filter(b => b.nombre?.trim()).length > 0 },
    { label: 'Documento adjunto',    done: filesState.length > 0 },
  ];

  // ── Beneficiarios ──
  const addBeneficiario = () => setBeneficiarios(prev => [...prev, { nombre: '' }]);
  const removeBeneficiario = (i) => setBeneficiarios(prev => prev.filter((_, idx) => idx !== i));
  const changeBeneficiario = (i, val) => setBeneficiarios(prev =>
    prev.map((b, idx) => (idx === i ? { ...b, nombre: val } : b))
  );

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
      const base = import.meta.env.VITE_STORAGE_URL || 'http://localhost:4000';
      onPreviewCustom({ nombre_archivo: f.nombre, url: `${base}${f.ruta_almacenamiento}` });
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

  const handleSave = (estado) => {
    setErrorMsg('');
    if (!form.titulo)         { setErrorMsg('El título es obligatorio.'); return; }
    if (!form.fecha_creacion) { setErrorMsg('La fecha de creación es obligatoria.'); return; }
    
    // Validación de beneficiarios al publicar
    if (estado === 'published') {
      if (beneficiarios.filter(b => b.nombre?.trim()).length === 0) {
        setErrorMsg('Es obligatorio añadir al menos un beneficiario para publicar.');
        return;
      }
      if (filesState.length === 0) {
        setErrorMsg('Es obligatorio subir al menos un documento para publicar.'); 
        return;
      }
    }

    onSave({ form, beneficiarios, filesState, filesToDelete, estado });
  };

  return (
    <div className="tes-overlay">
      <div className="tes-container">
        <div className="tes-header">
          <h2 className="tes-title">{isEditMode ? 'Editar testamento' : 'Nuevo testamento y poderes'}</h2>
          <button className="tes-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="tes-body">
          <div className="tes-left">
            <div className="tes-section-block">
              <h3 className="tes-section-title">Datos del documento</h3>
              
              <div className="tes-form-group">
                <label className="tes-label">Título del documento *</label>
                <input className="tes-input" placeholder="Ej. Testamento 2024"
                  value={form.titulo}
                  onChange={e => setForm({ ...form, titulo: e.target.value })} />
              </div>

              <div className="tes-form-group">
                <label className="tes-label">Fecha de creación *</label>
                <input className="tes-input" type="date" value={form.fecha_creacion}
                  onChange={e => setForm({ ...form, fecha_creacion: e.target.value })} />
              </div>

              <div className="tes-section-block" style={{ marginTop: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <label className="tes-label" style={{ margin: 0 }}>BENEFICIARIOS *</label>
                  <button type="button" className="tes-btn-add" onClick={addBeneficiario}>
                    <Plus size={14} /> Agregar
                  </button>
                </div>
                {beneficiarios.map((b, i) => (
                  <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                    <input className="tes-input" placeholder="Nombre completo"
                      value={b.nombre} onChange={e => changeBeneficiario(i, e.target.value)} />
                    <button type="button" className="tes-btn-remove" onClick={() => removeBeneficiario(i)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {beneficiarios.length === 0 && (
                  <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Sin beneficiarios agregados.</span>
                )}
              </div>

              <div className="tes-form-group">
                <label className="tes-label">Descripción adicional</label>
                <textarea className="tes-textarea" placeholder="Notas, observaciones o referencias importantes..."
                  value={form.descripcion}
                  onChange={e => setForm({ ...form, descripcion: e.target.value })} />
              </div>
            </div>

            {/* Archivo adjunto */}
            {filesState.length > 0 && <hr className="tes-upload-divider" />}

            {/* Lista de archivos ya cargados */}
            {filesState.length > 0 && (
              <div className="tes-files-list">
                {filesState.map(f => (
                  <div key={f.id} className="tes-file-row">
                    <span className="tes-file-icon">📄</span>
                    <div className="tes-file-info">
                      <span className="tes-file-name" title={f.nombre}>{f.nombre}</span>
                      <span className="tes-file-tipo">
                        {DOC_TYPES_TESTAMENTO.find(opt => opt.id === f.tipo_doc)?.label || f.tipo_doc}
                      </span>
                    </div>
                    <div className="tes-file-actions">
                      <button type="button" className="tes-file-btn tes-file-btn--delete"
                        title="Eliminar" onClick={e => handleDeleteFile(e, f)}>
                        <Trash2 size={14} />
                      </button>
                      <button type="button" className="tes-file-btn"
                        title="Vista previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={14} />
                      </button>
                      <button type="button" className="tes-file-btn tes-file-btn--replace"
                        title="Reemplazar" onClick={e => triggerReplace(e, f.id)}>
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {filesState.length > 0 && <hr className="tes-upload-divider" />}

            {/* Selector de tipo + dropzone */}
            <p className="tes-label" style={{ marginBottom: '4px' }}>Documento *</p>
            <div className="tes-form-group" style={{ marginTop: '4px' }}>
              <label className="tes-label">Tipo de documento</label>
              <select className="tes-input" value={documentType}
                onChange={e => setDocumentType(e.target.value)}>
                <option value="">Selecciona una opción…</option>
                {DOC_TYPES_TESTAMENTO.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            {documentType === '' ? (
              <div className="tes-dropzone-area disabled" style={{ marginTop: '10px' }}>
                <CloudUpload size={28} className="tes-dropzone-icon" />
                <p className="tes-dropzone-text-main">Haz clic para cargar</p>
                <p className="tes-dropzone-text-sub">Primero selecciona el tipo de documento</p>
              </div>
            ) : (
              <div className="tes-dropzone-area" style={{ marginTop: '10px' }}
                onClick={() => fileInputRef.current.click()}>
                <CloudUpload size={28} className="tes-dropzone-icon" />
                <p className="tes-dropzone-text-main">Haz clic para cargar</p>
                <p className="tes-dropzone-text-sub">PDF, JPG o PNG (máx. 10 MB)</p>
                <input type="file" ref={fileInputRef} style={{ display: 'none' }}
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={e => {
                    if (e.target.files[0]) { addFileToQueue(e.target.files[0]); }
                    e.target.value = null;
                  }} />
              </div>
            )}

            {/* Input oculto para reemplazar */}
            <input type="file" ref={replaceInputRef} style={{ display: 'none' }}
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={e => { if (e.target.files[0]) { executeReplace(e.target.files[0]); } e.target.value = null; }} />
          </div>

          {/* ── PANEL DERECHO ── */}
          <div className="tes-right">
            <div>
              <p className="tes-right-title">TU ARCHIVERO</p>
              <p className="tes-right-subtitle">Estado del documento testamentario</p>
              <ul className="tes-checklist">
                {requisitos.map((r, i) => (
                  <li key={i} className="tes-check-item">
                    <span className={`tes-check-circle ${r.done ? 'done' : 'pending'}`}>{r.done ? '✓' : ''}</span>
                    <span className="tes-check-label">{r.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {registros.length > 0 && (
              <div className="tes-sidebar-section">
                <p className="tes-right-title">DOCUMENTOS REGISTRADOS</p>
                {registros.slice(0, 5).map((r, i) => (
                  <div key={i} className="tes-sidebar-card">
                    <span className="tes-sidebar-card-title">{r.titulo || '—'}</span>
                    <span className="tes-sidebar-card-sub">{r.fecha_creacion?.substring?.(0, 10) || ''}</span>
                    <span className={`tes-sidebar-badge ${r.publicado ? 'publicado' : 'borrador'}`}>
                      {r.publicado ? 'Publicado' : 'Borrador'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="tes-footer">
          {errorMsg && (
            <div className="tes-error-banner" role="alert">
              <AlertCircle size={15} /><span>{errorMsg}</span>
            </div>
          )}
          <div className="tes-footer-actions">
            <button className="tes-btn-draft"   onClick={() => handleSave('draft')}>Guardar como Borrador</button>
            <button className="tes-btn-publish" onClick={() => handleSave('published')}>Publicar documento</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestamentoFormModal;
