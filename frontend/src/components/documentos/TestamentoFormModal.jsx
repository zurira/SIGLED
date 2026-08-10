// ============================================================
// TestamentoFormModal — Agregar / Editar testamento
// Campos alineados exactamente con el backend:
// tipo_testamento, notario_nombre, notaria_numero,
// lugar_firma, fecha_firma, instrumento_numero, notas
// + herederos[] (nombre, parentesco, asignacion)
// + albaceas[]  (nombre, telefono)
// ============================================================
import React, { useRef, useState, useEffect } from 'react';
import { X, CloudUpload, Trash2, Eye, RefreshCw, Plus, AlertCircle } from 'lucide-react';
import { buildFileUrl } from '../../utils/fileUtils';
import '../../css/TestamentoFormModal.css';

// ─── Tipos de testamento ────────────────────────────────────
const TIPOS_TESTAMENTO = [
  { id: 'PUBLICO_ABIERTO',  label: 'Público abierto' },
  { id: 'PUBLICO_CERRADO',  label: 'Público cerrado' },
  { id: 'OLOGRAFO',         label: 'Ológrafo (manuscrito)' },
  { id: 'PODER_NOTARIAL',   label: 'Poder notarial' },
  { id: 'CODICILO',         label: 'Codicilo' },
  { id: 'OTRO',             label: 'Otro' },
];

const DOC_TYPES_TESTAMENTO = [
  { id: 'TESTAMENTO_ORIGINAL',  label: 'Testamento original' },
  { id: 'COPIA_CERTIFICADA',    label: 'Copia certificada' },
  { id: 'PODER_NOTARIAL',       label: 'Poder notarial' },
  { id: 'ACUSE_REGISTRO',       label: 'Acuse de registro' },
  { id: 'OTRO',                 label: 'Otro' },
];

const INITIAL_FORM = {
  tipo_testamento:    '',
  notario_nombre:     '',
  notaria_numero:     '',
  lugar_firma:        '',
  fecha_firma:        '',
  instrumento_numero: '',
  notas:              '',
};

const HEREDERO_VACIO   = { nombre: '', parentesco: '', asignacion: '' };
const ALBACEA_VACIO    = { nombre: '', telefono: '' };

// ─── Componente ─────────────────────────────────────────────
const TestamentoFormModal = ({ isOpen, onClose, onSave, registroInicial = null, onPreviewCustom }) => {
  const fileInputRef    = useRef(null);
  const replaceInputRef = useRef(null);

  const [form,           setForm]           = useState(INITIAL_FORM);
  const [herederos,      setHerederos]      = useState([]);
  const [albaceas,       setAlbaceas]       = useState([]);
  const [filesState,     setFilesState]     = useState([]);
  const [filesToDelete,  setFilesToDelete]  = useState([]);
  const [documentType,   setDocumentType]   = useState('');
  const [replacingId,    setReplacingId]    = useState(null);
  const [errorMsg,       setErrorMsg]       = useState('');

  const isEditMode = !!registroInicial;

  // ── Cargar datos al abrir ─────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    if (isEditMode && registroInicial) {
      const t = registroInicial.testamento || registroInicial;
      setForm({
        tipo_testamento:    t.tipo_testamento    || '',
        notario_nombre:     t.notario_nombre     || '',
        notaria_numero:     t.notaria_numero     || '',
        lugar_firma:        t.lugar_firma        || '',
        fecha_firma:        t.fecha_firma?.substring?.(0, 10) || '',
        instrumento_numero: t.instrumento_numero || '',
        notas:              t.notas              || '',
      });
      setHerederos((registroInicial.herederos || []).map(h => ({ ...h })));
      setAlbaceas ((registroInicial.albaceas  || []).map(a => ({ ...a })));
      setFilesState((registroInicial.archivos || []).map(a => ({
        id:                  a.id || a.archivo_id || Math.random(),
        nombre:              a.nombre_archivo || a.nombre || 'Documento',
        tipo_doc:            a.tipo_doc || 'TESTAMENTO_ORIGINAL',
        ruta_almacenamiento: a.ruta_almacenamiento || '',
        fileObj:             null,
      })));
    } else {
      setForm(INITIAL_FORM);
      setHerederos([]);
      setAlbaceas([]);
      setFilesState([]);
    }

    setFilesToDelete([]);
    setDocumentType('');
    setReplacingId(null);
  }, [isOpen, registroInicial]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  // ── Checklist ────────────────────────────────────────────
  const requisitos = [
    { label: 'Tipo de testamento',       done: !!form.tipo_testamento },
    { label: 'Nombre del notario',        done: !!form.notario_nombre },
    { label: 'Número de notaría',         done: !!form.notaria_numero },
    { label: 'Lugar de firma',            done: !!form.lugar_firma },
    { label: 'Fecha de firma',            done: !!form.fecha_firma },
    { label: 'Número de instrumento',     done: !!form.instrumento_numero },
    { label: 'Al menos un heredero',      done: herederos.filter(h => h.nombre?.trim()).length > 0 },
    { label: 'Documento adjunto',         done: filesState.length > 0 },
  ];

  // ── Herederos ─────────────────────────────────────────────
  const addHeredero    = ()      => setHerederos(prev => [...prev, { ...HEREDERO_VACIO }]);
  const removeHeredero = (i)     => setHerederos(prev => prev.filter((_, idx) => idx !== i));
  const changeHeredero = (i, k, v) => setHerederos(prev =>
    prev.map((h, idx) => idx === i ? { ...h, [k]: v } : h)
  );

  // ── Albaceas ──────────────────────────────────────────────
  const addAlbacea    = ()      => setAlbaceas(prev => [...prev, { ...ALBACEA_VACIO }]);
  const removeAlbacea = (i)     => setAlbaceas(prev => prev.filter((_, idx) => idx !== i));
  const changeAlbacea = (i, k, v) => setAlbaceas(prev =>
    prev.map((a, idx) => idx === i ? { ...a, [k]: v } : a)
  );

  // ── Archivos ──────────────────────────────────────────────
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
    if (!String(f.id).startsWith('queue-')) setFilesToDelete(prev => [...prev, f.id]);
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
    if (!String(replacingId).startsWith('queue-')) setFilesToDelete(prev => [...prev, replacingId]);
    setFilesState(prev => prev.map(f =>
      f.id === replacingId
        ? { id: `queue-${Date.now()}-${Math.random()}`, nombre: file.name, tipo_doc: original.tipo_doc, fileObj: file }
        : f
    ));
    setReplacingId(null);
  };

  // ── Guardar ───────────────────────────────────────────────
  const handleSave = (estado) => {
    setErrorMsg('');

    // Validaciones obligatorias
    if (!form.tipo_testamento)    { setErrorMsg('El tipo de testamento es obligatorio.'); return; }
    if (!form.notario_nombre)     { setErrorMsg('El nombre del notario es obligatorio.'); return; }
    if (!form.notaria_numero)     { setErrorMsg('El número de notaría es obligatorio.'); return; }
    if (!form.lugar_firma)        { setErrorMsg('El lugar de firma es obligatorio.'); return; }
    if (!form.fecha_firma)        { setErrorMsg('La fecha de firma es obligatoria.'); return; }
    if (!form.instrumento_numero) { setErrorMsg('El número de instrumento es obligatorio.'); return; }

    if (estado === 'published') {
      if (herederos.filter(h => h.nombre?.trim()).length === 0) {
        setErrorMsg('Agrega al menos un heredero para publicar.'); return;
      }
      if (filesState.length === 0) {
        setErrorMsg('Sube el documento del testamento para publicar.'); return;
      }
    }

    onSave({ form, herederos, albaceas, filesState, filesToDelete, estado });
  };

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="tes-overlay">
      <div className="tes-container">

        {/* Header */}
        <div className="tes-header">
          <h2 className="tes-title">
            {isEditMode ? 'Editar testamento' : 'Nuevo testamento'}
          </h2>
          <button className="tes-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="tes-body">
          {/* ── Panel izquierdo ── */}
          <div className="tes-left">

            {/* Datos notariales */}
            <div className="tes-section-block">
              <h3 className="tes-section-title">Datos notariales</h3>

              <div className="tes-form-group">
                <label className="tes-label">Tipo de testamento *</label>
                <select className="tes-input" value={form.tipo_testamento}
                  onChange={e => setForm({ ...form, tipo_testamento: e.target.value })}>
                  <option value="">Selecciona…</option>
                  {TIPOS_TESTAMENTO.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>

              <div className="tes-form-group">
                <label className="tes-label">Nombre del notario *</label>
                <input className="tes-input" placeholder="Ej. Lic. Roberto Guzmán Flores"
                  value={form.notario_nombre}
                  onChange={e => setForm({ ...form, notario_nombre: e.target.value })} />
              </div>

              <div className="tes-form-row">
                <div className="tes-form-group">
                  <label className="tes-label">Número de notaría *</label>
                  <input className="tes-input" placeholder="Ej. 42"
                    value={form.notaria_numero}
                    onChange={e => setForm({ ...form, notaria_numero: e.target.value })} />
                </div>
                <div className="tes-form-group">
                  <label className="tes-label">Número de instrumento *</label>
                  <input className="tes-input" placeholder="Ej. 78432"
                    value={form.instrumento_numero}
                    onChange={e => setForm({ ...form, instrumento_numero: e.target.value })} />
                </div>
              </div>

              <div className="tes-form-row">
                <div className="tes-form-group">
                  <label className="tes-label">Lugar de firma *</label>
                  <input className="tes-input" placeholder="Ej. Ciudad de México"
                    value={form.lugar_firma}
                    onChange={e => setForm({ ...form, lugar_firma: e.target.value })} />
                </div>
                <div className="tes-form-group">
                  <label className="tes-label">Fecha de firma *</label>
                  <input className="tes-input" type="date"
                    value={form.fecha_firma}
                    onChange={e => setForm({ ...form, fecha_firma: e.target.value })} />
                </div>
              </div>

              <div className="tes-form-group">
                <label className="tes-label">Notas u observaciones</label>
                <textarea className="tes-textarea" rows={2}
                  placeholder="Referencias importantes, instrucciones adicionales…"
                  value={form.notas}
                  onChange={e => setForm({ ...form, notas: e.target.value })} />
              </div>
            </div>

            {/* Herederos */}
            <div className="tes-section-block">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px' }}>
                <h3 className="tes-section-title" style={{ margin:0 }}>Herederos *</h3>
                <button type="button" className="tes-btn-add" onClick={addHeredero}>
                  <Plus size={14} /> Agregar
                </button>
              </div>

              {herederos.length === 0 && (
                <p style={{ fontSize:'0.8rem', color:'#94a3b8' }}>Sin herederos agregados.</p>
              )}

              {herederos.map((h, i) => (
                <div key={i} className="tes-heredero-row">
                  <input className="tes-input" placeholder="Nombre completo"
                    value={h.nombre}
                    onChange={e => changeHeredero(i, 'nombre', e.target.value)} />
                  <input className="tes-input" placeholder="Parentesco (ej. Hijo)"
                    value={h.parentesco}
                    onChange={e => changeHeredero(i, 'parentesco', e.target.value)} />
                  <input className="tes-input" placeholder="Asignación (ej. 50%)"
                    value={h.asignacion}
                    onChange={e => changeHeredero(i, 'asignacion', e.target.value)} />
                  <button type="button" className="tes-btn-remove" onClick={() => removeHeredero(i)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            {/* Albaceas */}
            <div className="tes-section-block">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px' }}>
                <h3 className="tes-section-title" style={{ margin:0 }}>Albaceas</h3>
                <button type="button" className="tes-btn-add" onClick={addAlbacea}>
                  <Plus size={14} /> Agregar
                </button>
              </div>

              {albaceas.length === 0 && (
                <p style={{ fontSize:'0.8rem', color:'#94a3b8' }}>Sin albaceas registrados.</p>
              )}

              {albaceas.map((a, i) => (
                <div key={i} style={{ display:'flex', gap:'8px', marginBottom:'8px', alignItems:'center' }}>
                  <input className="tes-input" placeholder="Nombre del albacea"
                    value={a.nombre}
                    onChange={e => changeAlbacea(i, 'nombre', e.target.value)} />
                  <input className="tes-input" placeholder="Teléfono (opcional)"
                    value={a.telefono}
                    onChange={e => changeAlbacea(i, 'telefono', e.target.value)} />
                  <button type="button" className="tes-btn-remove" onClick={() => removeAlbacea(i)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>


            <div className="tes-form-group" style={{ marginTop:'4px' }}>
              <label className="tes-label">Tipo de documento</label>
              <select className="tes-input" value={documentType}
                onChange={e => setDocumentType(e.target.value)}>
                <option value="">Selecciona una opción…</option>
                {DOC_TYPES_TESTAMENTO.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            {documentType === '' ? (
              <div className="tes-dropzone-area disabled" style={{ marginTop:'10px' }}>
                <CloudUpload size={28} className="tes-dropzone-icon" />
                <p className="tes-dropzone-text-main">Haz clic para cargar</p>
                <p className="tes-dropzone-text-sub">Primero selecciona el tipo de documento</p>
              </div>
            ) : (
              <div className="tes-dropzone-area" style={{ marginTop:'10px' }}
                onClick={() => fileInputRef.current.click()}>
                <CloudUpload size={28} className="tes-dropzone-icon" />
                <p className="tes-dropzone-text-main">Haz clic para cargar</p>
                <p className="tes-dropzone-text-sub">PDF, JPG o PNG (máx. 10 MB)</p>
                <input type="file" ref={fileInputRef} style={{ display:'none' }}
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={e => { if (e.target.files[0]) addFileToQueue(e.target.files[0]); e.target.value = null; }} />
              </div>
            )}

            <input type="file" ref={replaceInputRef} style={{ display:'none' }}
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={e => { if (e.target.files[0]) executeReplace(e.target.files[0]); e.target.value = null; }} />
          </div>

          {/* ── Panel derecho ── */}
          <div className="tes-right">
            <p className="tes-right-title">TU ARCHIVERO</p>
            <p className="tes-right-subtitle">Estado del registro</p>
            <ul className="tes-checklist">
              {requisitos.map((r, i) => (
                <li key={i} className="tes-check-item">
                  <span className={`tes-check-circle ${r.done ? 'done' : 'pending'}`}>
                    {r.done ? '✓' : ''}
                  </span>
                  <span className="tes-check-label">{r.label}</span>
                </li>
              ))}
            </ul>

            {/* Archivos cargados */}
            {filesState.length > 0 && (
              <div style={{ marginTop: '16px' }}>
                <p className="tes-right-title">ARCHIVOS CARGADOS</p>
                <p className="tes-right-subtitle">{filesState.length} archivo{filesState.length !== 1 ? 's' : ''} en el registro</p>
                {filesState.map((f) => (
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
                        onClick={e => handleDeleteFile(e, f)}><Trash2 size={14} /></button>
                      <button type="button" className="tes-file-btn"
                        onClick={e => handlePreviewFile(e, f)}><Eye size={14} /></button>
                      <button type="button" className="tes-file-btn tes-file-btn--replace"
                        onClick={e => triggerReplace(e, f.id)}><RefreshCw size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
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
