// ============================================================
// PrevisionFormModal — Agregar / Editar seguros y AFORE
// Sub-tipo: Seguro | AFORE
// ============================================================
import React, { useRef, useState, useEffect } from 'react';
import { X, CloudUpload, Trash2, Eye, RefreshCw, Plus, AlertCircle } from 'lucide-react';
import { getPrevision } from '../../services/documentos.service';
import '../../css/PrevisionFormModal.css';

const INITIAL_SEGURO = {
  aseguradora:       '',
  numero_poliza:     '',
  producto_asociado: '',
  monto_periodo:     '',
  costo_renovacion:  '',
  periodo:           'ANUAL',
  vigencia:          '',
  agente_nombre:     '',
  agente_telefono:   '',
};

const INITIAL_AFORE = {
  institucion_seguridad_social: 'IMSS',
  nombre_administradora:        '',
  nss:                          '',
  numero_expediente:            '',
  cuenta_individual:            '',
  clinica_umf:                  '',
};

const DOC_TYPES_SEGURO = [
  { id: 'POLIZA', label: 'Póliza' },
  { id: 'ESTADO_CUENTA', label: 'Estado de cuenta' },
  { id: 'OTRO', label: 'Otro' },
];

const DOC_TYPES_AFORE = [
  { id: 'CARATULA', label: 'Carátula' },
  { id: 'OTRO', label: 'Otro' },
];

const PrevisionFormModal = ({ isOpen, onClose, onSave, registroInicial = null, onPreviewCustom }) => {
  const fileInputRef    = useRef(null);
  const replaceInputRef = useRef(null);

  const [subTipo, setSubTipo]           = useState('Seguro');
  const [formSeg, setFormSeg]           = useState(INITIAL_SEGURO);
  const [formAfo, setFormAfo]           = useState(INITIAL_AFORE);
  const [beneficiarios, setBenef]       = useState([]);
  const [filesState, setFilesState]     = useState([]);
  const [filesToDelete, setFilesToDelete] = useState([]);
  const [documentType, setDocumentType] = useState('');
  const [replacingId, setReplacingId]   = useState(null);
  const [errorMsg, setErrorMsg]         = useState('');
  const [registros, setRegistros]       = useState({ seguros: [], afores: [] });

  const isEditMode = !!registroInicial;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    if (isEditMode && registroInicial) {
      const tipo = registroInicial.tipo || (registroInicial.aseguradora ? 'seguro' : 'afore');
      setSubTipo(tipo === 'seguro' ? 'Seguro' : 'AFORE');

      if (tipo === 'seguro') {
        const s = registroInicial.seguro || registroInicial;
        setFormSeg({
          aseguradora:       s.aseguradora || '',
          numero_poliza:     s.numero_poliza || '',
          producto_asociado: s.producto_asociado || '',
          monto_periodo:     s.monto_periodo || '',
          costo_renovacion:  s.costo_renovacion || '',
          periodo:           s.periodo || 'ANUAL',
          vigencia:          s.vigencia?.substring?.(0, 10) || '',
          agente_nombre:     s.agente_nombre || '',
          agente_telefono:   s.agente_telefono || '',
        });
        setBenef((registroInicial.beneficiarios || []).map(b => ({ ...b })));
        setFormAfo(INITIAL_AFORE);
      } else {
        const a = registroInicial.afore || registroInicial;
        setFormAfo({
          institucion_seguridad_social: a.institucion_seguridad_social || 'IMSS',
          nombre_administradora:        a.nombre_administradora || '',
          nss:                          a.nss || '',
          numero_expediente:            a.numero_expediente || '',
          cuenta_individual:            a.cuenta_individual || '',
          clinica_umf:                  a.clinica_umf || '',
        });
        setBenef([]);
        setFormSeg(INITIAL_SEGURO);
      }

      setFilesState((registroInicial.archivos || []).map(a => ({
        id: a.id,
        nombre: a.nombre_archivo,
        tipo_doc: a.tipo_doc,
        ruta_almacenamiento: a.ruta_almacenamiento,
        fileObj: null,
      })));
    } else {
      setSubTipo('Seguro');
      setFormSeg(INITIAL_SEGURO);
      setFormAfo(INITIAL_AFORE);
      setBenef([]);
      setFilesState([]);
    }

    setFilesToDelete([]);
    setDocumentType('');
    setReplacingId(null);

    getPrevision()
      .then(res => setRegistros({ seguros: res?.seguros || [], afores: res?.afores || [] }))
      .catch(() => setRegistros({ seguros: [], afores: [] }));
  }, [isOpen, registroInicial]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  const docTypeOptions = subTipo === 'Seguro' ? DOC_TYPES_SEGURO : DOC_TYPES_AFORE;

  // ── Beneficiarios ─────────────────────────────────────────────────────────
  const addBenef    = () => setBenef(prev => [...prev, { nombre: '', parentesco: '', porcentaje: '' }]);
  const removeBenef = (i) => setBenef(prev => prev.filter((_, idx) => idx !== i));
  const changeBenef = (i, field, val) => setBenef(prev =>
    prev.map((b, idx) => idx === i ? { ...b, [field]: val } : b)
  );

  // ── Checklist ─────────────────────────────────────────────────────────────
  const requisitos = subTipo === 'Seguro'
    ? [
        { label: 'Aseguradora',           done: !!formSeg.aseguradora },
        { label: 'Número de póliza',      done: !!formSeg.numero_poliza },
        { label: 'Vigencia',              done: !!formSeg.vigencia },
        { label: 'Al menos 1 beneficiario', done: beneficiarios.filter(b => b.nombre?.trim()).length > 0 },
        { label: 'Documento adjunto',     done: filesState.length > 0 },
      ]
    : [
        { label: 'Institución de seguridad social', done: !!formAfo.institucion_seguridad_social },
        { label: 'Nombre de la AFORE',              done: !!formAfo.nombre_administradora },
        { label: formAfo.institucion_seguridad_social === 'ISSSTE' ? 'Número de expediente' : 'NSS', done: formAfo.institucion_seguridad_social === 'ISSSTE' ? !!formAfo.numero_expediente : !!formAfo.nss },
        { label: 'Documento adjunto',               done: filesState.length > 0 },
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

  // ── Guardar ───────────────────────────────────────────────────────────────
  const handleSave = (estado) => {
    setErrorMsg('');
    if (subTipo === 'Seguro') {
      if (!formSeg.aseguradora)   { setErrorMsg('La aseguradora es obligatoria.'); return; }
      if (!formSeg.numero_poliza) { setErrorMsg('El número de póliza es obligatorio.'); return; }
      if (!formSeg.vigencia)      { setErrorMsg('La vigencia es obligatoria.'); return; }
      if (beneficiarios.filter(b => b.nombre?.trim()).length === 0) {
        setErrorMsg('Agrega al menos un beneficiario.'); return;
      }
      const sumaPorc = beneficiarios.reduce((acc, b) => acc + parseFloat(b.porcentaje || 0), 0);
      if (Math.abs(sumaPorc - 100) > 0.01) {
        setErrorMsg('Los porcentajes de beneficiarios deben sumar 100%.'); return;
      }
      if (estado === 'published' && filesState.length === 0) { setErrorMsg('Adjunta al menos un documento para publicar.'); return; }
    } else {
      if (!formAfo.nombre_administradora) { setErrorMsg('El nombre de la AFORE es obligatorio.'); return; }
      if ((formAfo.institucion_seguridad_social === 'IMSS' || formAfo.institucion_seguridad_social === 'AMBOS') && !formAfo.nss) {
        setErrorMsg('El NSS es obligatorio para IMSS.'); return;
      }
      if ((formAfo.institucion_seguridad_social === 'ISSSTE' || formAfo.institucion_seguridad_social === 'AMBOS') && !formAfo.numero_expediente) {
        setErrorMsg('El número de expediente es obligatorio para ISSSTE.'); return;
      }
      if (estado === 'published' && filesState.length === 0) { setErrorMsg('Adjunta al menos un documento para publicar.'); return; }
    }
    onSave({ subTipo, formSeg, formAfo, beneficiarios, filesState, filesToDelete, estado });
  };

  const listaSidebar = subTipo === 'Seguro' ? registros.seguros : registros.afores;

  return (
    <div className="pre-overlay">
      <div className="pre-container">
        <div className="pre-header">
          <h2 className="pre-title">
            {isEditMode
              ? `Editar ${subTipo === 'Seguro' ? 'póliza de seguro' : 'AFORE'}`
              : 'Nueva Protección y Previsión'}
          </h2>
          <button className="pre-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* Sub-tipo (deshabilitado en edición) */}
        {!isEditMode && (
          <div className="pre-subtipo-row">
            <div className="vault-toggle-pair" style={{ maxWidth: '300px', marginBottom: '20px' }}>
              <button
                type="button"
                className={`vault-toggle-btn ${subTipo === 'Seguro' ? 'active' : ''}`}
                onClick={() => setSubTipo('Seguro')}
              >
                Seguro
              </button>
              <button
                type="button"
                className={`vault-toggle-btn ${subTipo === 'AFORE' ? 'active' : ''}`}
                onClick={() => setSubTipo('AFORE')}
              >
                AFORE
              </button>
            </div>
          </div>
        )}

        <div className="pre-body">
          <div className="pre-left">

            {subTipo === 'Seguro' ? (
              <>
                <div className="pre-section-block">
                  <h3 className="pre-section-title">Datos de la póliza</h3>
                  
                  <div className="pre-form-row">
                    <div className="pre-form-group">
                      <label className="pre-label">Aseguradora *</label>
                      <input className="pre-input" placeholder="Ej. GNP Seguros"
                        value={formSeg.aseguradora} disabled={isEditMode}
                        onChange={e => setFormSeg({ ...formSeg, aseguradora: e.target.value })} />
                    </div>
                    <div className="pre-form-group">
                      <label className="pre-label">Número de póliza *</label>
                      <input className="pre-input" placeholder="Ej. POL-123456"
                        value={formSeg.numero_poliza} disabled={isEditMode}
                        onChange={e => setFormSeg({ ...formSeg, numero_poliza: e.target.value })} />
                    </div>
                  </div>

                  <div className="pre-form-row">
                    <div className="pre-form-group">
                      <label className="pre-label">Producto asociado</label>
                      <input className="pre-input" placeholder="Ej. Seguro de vida"
                        value={formSeg.producto_asociado}
                        onChange={e => setFormSeg({ ...formSeg, producto_asociado: e.target.value })} />
                    </div>
                    <div className="pre-form-group">
                      <label className="pre-label">Vigencia (vencimiento) *</label>
                      <input className="pre-input" type="date" value={formSeg.vigencia}
                        onChange={e => setFormSeg({ ...formSeg, vigencia: e.target.value })} />
                    </div>
                  </div>

                  <div className="pre-form-row">
                    <div className="pre-form-group">
                      <label className="pre-label">Período de pago *</label>
                      <select className="pre-input" value={formSeg.periodo}
                        onChange={e => setFormSeg({ ...formSeg, periodo: e.target.value })}>
                        <option value="MENSUAL">Mensual</option>
                        <option value="TRIMESTRAL">Trimestral</option>
                        <option value="SEMESTRAL">Semestral</option>
                        <option value="ANUAL">Anual</option>
                      </select>
                    </div>
                    <div className="pre-form-group">
                      <label className="pre-label">Monto por período</label>
                      <input className="pre-input" type="number" placeholder="$0.00"
                        value={formSeg.monto_periodo}
                        onChange={e => setFormSeg({ ...formSeg, monto_periodo: e.target.value })} />
                    </div>
                  </div>

                  <div className="pre-form-row">
                    <div className="pre-form-group">
                      <label className="pre-label">Nombre del agente</label>
                      <input className="pre-input" placeholder="Nombre del agente"
                        value={formSeg.agente_nombre}
                        onChange={e => setFormSeg({ ...formSeg, agente_nombre: e.target.value })} />
                    </div>
                    <div className="pre-form-group">
                      <label className="pre-label">Teléfono del agente</label>
                      <input className="pre-input" type="tel" placeholder="Ej. 777 123 4567"
                        value={formSeg.agente_telefono}
                        onChange={e => setFormSeg({ ...formSeg, agente_telefono: e.target.value })} />
                    </div>
                  </div>

                  <div className="pre-form-group">
                    <label className="pre-label">Costo de renovación</label>
                    <input className="pre-input" type="number" placeholder="$0.00"
                      value={formSeg.costo_renovacion}
                      onChange={e => setFormSeg({ ...formSeg, costo_renovacion: e.target.value })} />
                  </div>
                </div>

                <div className="pre-section-block">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 className="pre-section-title" style={{ margin: 0 }}>Beneficiarios * (100%)</h3>
                    <button type="button" className="pre-btn-add" onClick={addBenef}>
                      <Plus size={14} /> Agregar
                    </button>
                  </div>
                  {beneficiarios.map((b, i) => (
                    <div key={i} className="pre-beneficiary-row">
                      <input className="pre-input" placeholder="Nombre completo" value={b.nombre}
                        onChange={e => changeBenef(i, 'nombre', e.target.value)} />
                      <input className="pre-input" placeholder="Parentesco" value={b.parentesco}
                        onChange={e => changeBenef(i, 'parentesco', e.target.value)} />
                      <input className="pre-input" type="number" placeholder="%" value={b.porcentaje}
                        onChange={e => changeBenef(i, 'porcentaje', e.target.value)} />
                      <button type="button" className="pre-btn-remove" onClick={() => removeBenef(i)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  {beneficiarios.length === 0 && (
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Sin beneficiarios agregados.</span>
                  )}
                </div>
              </>
            ) : (
              <div className="pre-section-block">
                <h3 className="pre-section-title">Datos del AFORE</h3>
                
                <div className="pre-form-group">
                  <label className="pre-label">Institución de seguridad social *</label>
                  <div className="vault-toggle-pair" style={{ marginTop: '8px', marginBottom: '16px', flexWrap: 'wrap', gap: '6px' }}>
                    {['IMSS', 'ISSSTE', 'AMBOS', 'VOLUNTARIA'].map(opt => (
                      <button
                        key={opt}
                        type="button"
                        disabled={isEditMode}
                        className={`vault-toggle-btn ${formAfo.institucion_seguridad_social === opt ? 'active' : ''}`}
                        onClick={() => setFormAfo({ ...formAfo, institucion_seguridad_social: opt })}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pre-form-group">
                  <label className="pre-label">Nombre de la Administradora *</label>
                  <input className="pre-input" placeholder="Ej. AFORE XXI Banorte"
                    value={formAfo.nombre_administradora}
                    onChange={e => setFormAfo({ ...formAfo, nombre_administradora: e.target.value })} />
                </div>

                {(formAfo.institucion_seguridad_social === 'IMSS' || formAfo.institucion_seguridad_social === 'AMBOS') && (
                  <div className="pre-form-group">
                    <label className="pre-label">NSS (Número de Seguridad Social) *</label>
                    <input className="pre-input" placeholder="11 dígitos" value={formAfo.nss}
                      onChange={e => setFormAfo({ ...formAfo, nss: e.target.value })} />
                  </div>
                )}

                {(formAfo.institucion_seguridad_social === 'ISSSTE' || formAfo.institucion_seguridad_social === 'AMBOS') && (
                  <div className="pre-form-group">
                    <label className="pre-label">Número de Expediente *</label>
                    <input className="pre-input" placeholder="Número de expediente ISSSTE" value={formAfo.numero_expediente}
                      onChange={e => setFormAfo({ ...formAfo, numero_expediente: e.target.value })} />
                  </div>
                )}

                <div className="pre-form-row">
                  <div className="pre-form-group">
                    <label className="pre-label">Número de cuenta individual</label>
                    <input className="pre-input" placeholder="Cuenta AFORE" value={formAfo.cuenta_individual}
                      onChange={e => setFormAfo({ ...formAfo, cuenta_individual: e.target.value })} />
                  </div>
                  <div className="pre-form-group">
                    <label className="pre-label">Clínica / UMF</label>
                    <input className="pre-input" placeholder="Número de clínica" value={formAfo.clinica_umf}
                      onChange={e => setFormAfo({ ...formAfo, clinica_umf: e.target.value })} />
                  </div>
                </div>
              </div>
            )}

            {/* Archivo */}
            {filesState.length > 0 && <hr className="pre-upload-divider" />}

            {/* Lista de archivos ya cargados */}
            {filesState.length > 0 && (
              <div className="pre-files-list">
                {filesState.map(f => (
                  <div key={f.id} className="pre-file-row">
                    <span className="pre-file-icon">📄</span>
                    <div className="pre-file-info">
                      <span className="pre-file-name" title={f.nombre}>{f.nombre}</span>
                      <span className="pre-file-tipo">
                        {docTypeOptions.find(opt => opt.id === f.tipo_doc)?.label || f.tipo_doc}
                      </span>
                    </div>
                    <div className="pre-file-actions">
                      <button type="button" className="pre-file-btn pre-file-btn--delete"
                        title="Eliminar" onClick={e => handleDeleteFile(e, f)}>
                        <Trash2 size={14} />
                      </button>
                      <button type="button" className="pre-file-btn"
                        title="Vista previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={14} />
                      </button>
                      <button type="button" className="pre-file-btn pre-file-btn--replace"
                        title="Reemplazar" onClick={e => triggerReplace(e, f.id)}>
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {filesState.length > 0 && <hr className="pre-upload-divider" />}

            {/* Selector de tipo + dropzone */}
            <div className="pre-form-group" style={{ marginTop: '4px' }}>
              <label className="pre-label">Tipo de documento</label>
              <select className="pre-input" value={documentType}
                onChange={e => setDocumentType(e.target.value)}>
                <option value="">Selecciona una opción…</option>
                {docTypeOptions.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            {documentType === '' ? (
              <div className="pre-dropzone-area disabled" style={{ marginTop: '10px' }}>
                <CloudUpload size={28} className="pre-dropzone-icon" />
                <p className="pre-dropzone-text-main">Haz clic para cargar</p>
                <p className="pre-dropzone-text-sub">Primero selecciona el tipo de documento</p>
              </div>
            ) : (
              <div className="pre-dropzone-area" style={{ marginTop: '10px' }}
                onClick={() => fileInputRef.current.click()}>
                <CloudUpload size={28} className="pre-dropzone-icon" />
                <p className="pre-dropzone-text-main">Haz clic para cargar</p>
                <p className="pre-dropzone-text-sub">PDF, JPG o PNG (máx. 10 MB)</p>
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
          <div className="pre-right">
            <div>
              <p className="pre-right-title">TU ARCHIVERO</p>
              <p className="pre-right-subtitle">Estado del registro de previsión</p>
              <ul className="pre-checklist">
                {requisitos.map((r, i) => (
                  <li key={i} className="pre-check-item">
                    <span className={`pre-check-circle ${r.done ? 'done' : 'pending'}`}>{r.done ? '✓' : ''}</span>
                    <div className="pre-check-info">
                      <span className="pre-check-label">{r.label}</span>
                      {r.estado && <span className={`pre-check-badge ${r.done ? 'subido' : 'pendiente'}`}>{r.estado}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {listaSidebar.length > 0 && (
              <div className="pre-sidebar-section">
                <p className="pre-right-title">{subTipo === 'Seguro' ? 'PÓLIZAS' : 'AFOREs'} REGISTRADAS</p>
                {listaSidebar.slice(0, 4).map((r, i) => (
                  <div key={i} className="pre-sidebar-card">
                    <span className="pre-sidebar-card-title">
                      {r.aseguradora || r.nombre_administradora || '—'}
                    </span>
                    <span className="pre-sidebar-card-sub">
                      {r.numero_poliza || r.institucion_seguridad_social || ''}
                    </span>
                    <span className={`pre-sidebar-badge ${r.publicado ? 'publicado' : 'borrador'}`}>
                      {r.publicado ? 'Publicado' : 'Borrador'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="pre-footer">
          {errorMsg && (
            <div className="pre-error-banner" role="alert">
              <AlertCircle size={15} /><span>{errorMsg}</span>
            </div>
          )}
          <div className="pre-footer-actions">
            <button className="pre-btn-draft"   onClick={() => handleSave('draft')}>Guardar como Borrador</button>
            <button className="pre-btn-publish" onClick={() => handleSave('published')}>Publicar documento</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrevisionFormModal;
