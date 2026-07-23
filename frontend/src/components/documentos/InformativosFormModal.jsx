// ============================================================
// InformativosFormModal — Agregar / Editar accesos digitales
// ============================================================
import React, { useRef, useState, useEffect } from 'react';
import { X, CloudUpload, Trash2, Eye, RefreshCw, AlertCircle, EyeOff } from 'lucide-react';
import { getInformativos } from '../../services/documentos.service';
import '../../css/InformativosFormModal.css';

const INITIAL_FORM = {
  tipo_informativo_id: '1',
  titulo:              '',
  url_acceso:          '',
  usuario:             '',
  contrasena:          '',
  descripcion:         '',
};

const TIPOS_INFORMATIVO = [
  { id: '1', label: 'Cuenta de redes sociales' },
  { id: '2', label: 'Correo electrónico' },
  { id: '3', label: 'Servicio de streaming' },
  { id: '4', label: 'Dominio / Servidor' },
  { id: '5', label: 'Suscripción digital' },
  { id: '6', label: 'Otro acceso digital' },
];

const DOC_TYPES_INFORMATIVOS = [
  { id: 'CERTIFICADO', label: 'Certificado' },
  { id: 'COMPROBANTE', label: 'Comprobante' },
  { id: 'CREDENCIAL', label: 'Credencial / Acceso' },
  { id: 'CONTRATO', label: 'Contrato / Términos' },
  { id: 'RECIBO', label: 'Recibo' },
  { id: 'OTRO', label: 'Otro' },
];

const InformativosFormModal = ({ isOpen, onClose, onSave, registroInicial = null, onPreviewCustom }) => {
  const fileInputRef    = useRef(null);
  const replaceInputRef = useRef(null);

  const [form, setForm]               = useState(INITIAL_FORM);
  const [filesState, setFilesState]   = useState([]);
  const [filesToDelete, setFilesToDelete] = useState([]);
  const [documentType, setDocumentType]   = useState('');
  const [replacingId, setReplacingId]     = useState(null);
  const [errorMsg, setErrorMsg]       = useState('');
  const [registros, setRegistros]     = useState([]);
  const [showPass, setShowPass]       = useState(false);

  const isEditMode = !!registroInicial;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setShowPass(false);

    if (isEditMode && registroInicial) {
      setForm({
        tipo_informativo_id: String(registroInicial.tipo_informativo_id || '1'),
        titulo:      registroInicial.titulo || registroInicial.acc_titulo || '',
        url_acceso:  registroInicial.url_acceso || '',
        usuario:     registroInicial.usuario || '',
        contrasena:  registroInicial.contrasena || '',
        descripcion: registroInicial.descripcion || '',
      });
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
    }

    setFilesToDelete([]);
    setDocumentType('');
    setReplacingId(null);

    getInformativos()
      .then(res => setRegistros(Array.isArray(res) ? res : []))
      .catch(() => setRegistros([]));
  }, [isOpen, registroInicial]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  const requisitos = [
    { label: 'Título del acceso',  done: !!form.titulo },
    { label: 'Usuario / cuenta',   done: !!form.usuario },
    { label: 'Contraseña',         done: !!form.contrasena },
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
    if (!form.titulo)     { setErrorMsg('El título es obligatorio.'); return; }
    if (!form.usuario)    { setErrorMsg('El usuario es obligatorio.'); return; }
    if (!form.contrasena) { setErrorMsg('La contraseña es obligatoria.'); return; }
    onSave({ form, filesState, filesToDelete, estado });
  };

  return (
    <div className="inf-overlay">
      <div className="inf-container">
        <div className="inf-header">
          <h2 className="inf-title">{isEditMode ? 'Editar acceso digital' : 'Nuevo acceso digital'}</h2>
          <button className="inf-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="inf-body">
          <div className="inf-left">
            <div className="inf-section-block">
              <h3 className="inf-section-title">Datos del acceso digital</h3>
              
              <div className="inf-form-group">
                <label className="inf-label">Tipo de acceso *</label>
                <select className="inf-input" value={form.tipo_informativo_id}
                  onChange={e => setForm({ ...form, tipo_informativo_id: e.target.value })}>
                  {TIPOS_INFORMATIVO.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>

              <div className="inf-form-group">
                <label className="inf-label">Título *</label>
                <input className="inf-input" placeholder="Ej. Gmail personal"
                  value={form.titulo}
                  onChange={e => setForm({ ...form, titulo: e.target.value })} />
              </div>

              <div className="inf-form-group">
                <label className="inf-label">URL de acceso</label>
                <input className="inf-input" type="url" placeholder="https://..."
                  value={form.url_acceso}
                  onChange={e => setForm({ ...form, url_acceso: e.target.value })} />
              </div>

              <div className="inf-form-group">
                <label className="inf-label">Usuario / correo *</label>
                <input className="inf-input" placeholder="usuario@ejemplo.com"
                  value={form.usuario}
                  onChange={e => setForm({ ...form, usuario: e.target.value })} />
              </div>

              <div className="inf-form-group">
                <label className="inf-label">Contraseña *</label>
                <div className="inf-input-wrap">
                  <input className="inf-input" type={showPass ? 'text' : 'password'}
                    placeholder="••••••••" value={form.contrasena}
                    onChange={e => setForm({ ...form, contrasena: e.target.value })} />
                  <button type="button" className="inf-eye-btn" onClick={() => setShowPass(p => !p)}>
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="inf-form-group">
                <label className="inf-label">Descripción</label>
                <textarea className="inf-textarea" placeholder="Para qué se usa este acceso, a quién pertenece..."
                  value={form.descripcion}
                  onChange={e => setForm({ ...form, descripcion: e.target.value })} />
              </div>
            </div>

            {/* Archivo adjunto opcional */}
            {filesState.length > 0 && <hr className="inf-upload-divider" />}

            {/* Lista de archivos ya cargados */}
            {filesState.length > 0 && (
              <div className="inf-files-list">
                {filesState.map(f => (
                  <div key={f.id} className="inf-file-row">
                    <span className="inf-file-icon">📄</span>
                    <div className="inf-file-info">
                      <span className="inf-file-name" title={f.nombre}>{f.nombre}</span>
                      <span className="inf-file-tipo">
                        {DOC_TYPES_INFORMATIVOS.find(opt => opt.id === f.tipo_doc)?.label || f.tipo_doc}
                      </span>
                    </div>
                    <div className="inf-file-actions">
                      <button type="button" className="inf-file-btn inf-file-btn--delete"
                        title="Eliminar" onClick={e => handleDeleteFile(e, f)}>
                        <Trash2 size={14} />
                      </button>
                      <button type="button" className="inf-file-btn"
                        title="Vista previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={14} />
                      </button>
                      <button type="button" className="inf-file-btn inf-file-btn--replace"
                        title="Reemplazar" onClick={e => triggerReplace(e, f.id)}>
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {filesState.length > 0 && <hr className="inf-upload-divider" />}

            {/* Selector de tipo + dropzone */}
            <p className="inf-label" style={{ marginBottom: '4px' }}>Archivo adjunto (opcional)</p>
            <div className="inf-form-group" style={{ marginTop: '4px' }}>
              <label className="inf-label">Tipo de documento</label>
              <select className="inf-input" value={documentType}
                onChange={e => setDocumentType(e.target.value)}>
                <option value="">Selecciona una opción…</option>
                {DOC_TYPES_INFORMATIVOS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            {documentType === '' ? (
              <div className="inf-dropzone-area disabled" style={{ marginTop: '10px' }}>
                <CloudUpload size={28} className="inf-dropzone-icon" />
                <p className="inf-dropzone-text-main">Haz clic para cargar</p>
                <p className="inf-dropzone-text-sub">Primero selecciona el tipo de documento</p>
              </div>
            ) : (
              <div className="inf-dropzone-area" style={{ marginTop: '10px' }}
                onClick={() => fileInputRef.current.click()}>
                <CloudUpload size={28} className="inf-dropzone-icon" />
                <p className="inf-dropzone-text-main">Haz clic para cargar</p>
                <p className="inf-dropzone-text-sub">PDF, JPG o PNG (máx. 10 MB)</p>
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
          <div className="inf-right">
            <div>
              <p className="inf-right-title">TU ARCHIVERO</p>
              <p className="inf-right-subtitle">Estado del acceso digital</p>
              <ul className="inf-checklist">
                {requisitos.map((r, i) => (
                  <li key={i} className="inf-check-item">
                    <span className={`inf-check-circle ${r.done ? 'done' : 'pending'}`}>{r.done ? '✓' : ''}</span>
                    <span className="inf-check-label">{r.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {registros.length > 0 && (
              <div className="inf-sidebar-section">
                <p className="inf-right-title">ACCESOS REGISTRADOS</p>
                {registros.slice(0, 5).map((r, i) => (
                  <div key={i} className="inf-sidebar-card">
                    <span className="inf-sidebar-card-title">{r.titulo || r.acc_titulo || '—'}</span>
                    <span className="inf-sidebar-card-sub">{r.url_acceso || ''}</span>
                    <span className={`inf-sidebar-badge ${r.publicado ? 'publicado' : 'borrador'}`}>
                      {r.publicado ? 'Publicado' : 'Borrador'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="inf-footer">
          {errorMsg && (
            <div className="inf-error-banner" role="alert">
              <AlertCircle size={15} /><span>{errorMsg}</span>
            </div>
          )}
          <div className="inf-footer-actions">
            <button className="inf-btn-draft"   onClick={() => handleSave('draft')}>Guardar como Borrador</button>
            <button className="inf-btn-publish" onClick={() => handleSave('published')}>Publicar documento</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InformativosFormModal;
