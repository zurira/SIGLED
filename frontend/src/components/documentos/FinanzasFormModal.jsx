// ============================================================
// FinanzasFormModal — Modal Agregar / Editar cuentas bancarias
// Sigue el mismo patrón de IdentidadFormModal:
//   · Panel izquierdo: formulario + dropzone de documentos
//   · Panel derecho: checklist + cuentas registradas
// ============================================================
import React, { useRef, useState, useEffect } from 'react';
import {
  X, CloudUpload, Trash2, Eye, RefreshCw, Plus, EyeOff, Folder
} from 'lucide-react';
import {
  getFinanzas,
  addFinanzaArchivo,
  deleteFinanzaArchivo,
  replaceFinanzaArchivo,
} from '../../services/documentos.service';
import '../../css/FinanzasFormModal.css';

// ─── Constantes ───────────────────────────────────────────────────────────────

const TIPOS_DOC_FIN = [
  { id: 'CONTRATO', label: 'Contrato' },
  { id: 'OTRO',     label: 'Otro' },
];

const TIPOS_CUENTA = [
  { id: '1', label: 'Cuenta de Ahorro' },
  { id: '2', label: 'Cuenta de Nómina' },
  { id: '3', label: 'Cuenta de Cheques' },
  { id: '4', label: 'Tarjeta de Crédito' },
  { id: '5', label: 'Inversión' },
  { id: '6', label: 'Otra' },
];

const INITIAL_FORM = {
  tipo_cuenta_id: '1',
  banco: '',
  numero_cuenta: '',
  clabe: '',
  correo_asociado: '',
  telefono_asociado: '',
  usuario_movil: '',
  contrasena_movil: '',
  usuario_pc: '',
  contrasena_pc: '',
  tarjeta_debito_num: '',
  tarjeta_debito_vence: '',
  tarjeta_credito_num: '',
  tarjeta_credito_vence: '',
};

// ─── Componente ───────────────────────────────────────────────────────────────

const FinanzasFormModal = ({
  isOpen,
  onClose,
  onSave,
  cuentaInicial = null,   // objeto con datos de la cuenta a editar (null = agregar)
  onPreviewCustom,
}) => {
  const fileInputRef    = useRef(null);
  const replaceInputRef = useRef(null);

  const [form, setForm]               = useState(INITIAL_FORM);
  const [beneficiarios, setBeneficiarios] = useState([]);
  const [inversiones, setInversiones]     = useState([]);
  const [filesState, setFilesState]       = useState([]); // archivos en UI
  const [filesToDelete, setFilesToDelete] = useState([]); // IDs de archivos a borrar
  const [documentType, setDocumentType]   = useState(''); // tipo seleccionado en dropzone
  const [replacingId, setReplacingId]     = useState(null);

  // Passwords show/hide
  const [showMovil, setShowMovil] = useState(false);
  const [showPC, setShowPC]       = useState(false);

  // Cuentas existentes para el sidebar
  const [cuentasExistentes, setCuentasExistentes] = useState([]);

  const isEditMode = !!cuentaInicial;

  // ── Reset / pre-carga al abrir ─────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;

    if (isEditMode && cuentaInicial) {
      const fin = cuentaInicial.finanza || cuentaInicial;
      setForm({
        tipo_cuenta_id:     String(fin.tipo_cuenta_id || '1'),
        banco:              fin.banco || '',
        numero_cuenta:      fin.numero_cuenta || '',
        clabe:              fin.clabe || '',
        correo_asociado:    fin.correo_asociado || '',
        telefono_asociado:  fin.telefono_asociado || '',
        usuario_movil:      fin.usuario_movil || '',
        contrasena_movil:   fin.contrasena_movil || '',
        usuario_pc:         fin.usuario_pc || '',
        contrasena_pc:      fin.contrasena_pc || '',
        tarjeta_debito_num:    fin.tarjeta_debito_num || '',
        tarjeta_debito_vence:  fin.tarjeta_debito_vence || '',
        tarjeta_credito_num:   fin.tarjeta_credito_num || '',
        tarjeta_credito_vence: fin.tarjeta_credito_vence || '',
      });
      setBeneficiarios((cuentaInicial.beneficiarios || []).map(b => ({ ...b })));
      setInversiones((cuentaInicial.inversiones || []).map(i => ({ ...i })));
      setFilesState((cuentaInicial.archivos || []).map(a => ({
        id:                 a.id,
        nombre:             a.nombre_archivo,
        tipo_doc:           a.tipo_doc,
        ruta_almacenamiento: a.ruta_almacenamiento,
        fileObj:            null,
      })));
    } else {
      setForm(INITIAL_FORM);
      setBeneficiarios([]);
      setInversiones([]);
      setFilesState([]);
    }

    setFilesToDelete([]);
    setDocumentType('');
    setReplacingId(null);
    setShowMovil(false);
    setShowPC(false);

    // Cargar cuentas existentes para el sidebar
    getFinanzas()
      .then(res => setCuentasExistentes(res?.documentos || []))
      .catch(() => setCuentasExistentes([]));

  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  // ── Checklist ─────────────────────────────────────────────────────────────
  const requisitos = [
    { label: 'Banco registrado',   done: !!form.banco },
    { label: 'CLABE (18 dígitos)', done: /^\d{18}$/.test(form.clabe) },
    { label: 'Correo asociado',    done: !!form.correo_asociado },
    { label: 'Teléfono asociado',  done: !!form.telefono_asociado },
    { label: 'Contrato subido',    done: filesState.some(f => f.tipo_doc === 'CONTRATO') },
  ];

  // ── Beneficiarios ─────────────────────────────────────────────────────────
  const addBeneficiario    = () => setBeneficiarios(prev => [...prev, { nombre: '' }]);
  const removeBeneficiario = (i) => setBeneficiarios(prev => prev.filter((_, idx) => idx !== i));
  const changeBeneficiario = (i, val) => setBeneficiarios(prev =>
    prev.map((b, idx) => idx === i ? { ...b, nombre: val } : b)
  );

  // ── Inversiones ───────────────────────────────────────────────────────────
  const addInversion = () => setInversiones(prev => [...prev, {
    tipo_registro: 'CETES', tipo_inversion: '', nombre_portafolio: '',
    usuario: '', contrasena: '', valor_estimado: '', clave_inversion: '',
    correo_asociado: '', telefono_asociado: '', tarjeta_asociada: 'DEBITO',
  }]);
  const removeInversion  = (i) => setInversiones(prev => prev.filter((_, idx) => idx !== i));
  const changeInversion  = (i, field, val) => setInversiones(prev =>
    prev.map((inv, idx) => idx === i ? { ...inv, [field]: val } : inv)
  );

  // ── Archivos ─────────────────────────────────────────────────────────────

  const addFileToQueue = (file) => {
    if (!documentType) return;
    setFilesState(prev => [...prev, {
      id:       `queue-${Date.now()}-${Math.random()}`,
      nombre:   file.name,
      tipo_doc: documentType,
      fileObj:  file,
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
      onPreviewCustom({ nombre_archivo: f.nombre, url: `http://localhost:4000${f.ruta_almacenamiento}` });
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
      id:       `queue-${Date.now()}-${Math.random()}`,
      nombre:   file.name,
      tipo_doc: original.tipo_doc,
      fileObj:  file,
    };
    setFilesState(prev => prev.map(f => f.id === replacingId ? nuevo : f));
    setReplacingId(null);
  };

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleSave = (estado) => {
    const isDraft = estado === 'draft';

    if (isDraft) {
      if (!form.banco) {
        alert('El nombre del banco es obligatorio para guardar el borrador.');
        return;
      }
    } else {
      // Validaciones publicar
      if (!form.banco) { alert('El nombre del banco es obligatorio.'); return; }
      if (!/^\d{18}$/.test(form.clabe)) { alert('La CLABE debe tener exactamente 18 dígitos.'); return; }
      if (!form.correo_asociado) { alert('El correo asociado es obligatorio.'); return; }
      if (!form.telefono_asociado) { alert('El teléfono asociado es obligatorio.'); return; }
      if (beneficiarios.length === 0) { alert('Agrega al menos un beneficiario.'); return; }
      if (!filesState.some(f => f.tipo_doc === 'CONTRATO')) {
        alert('Es obligatorio subir al menos un Contrato para publicar.'); return;
      }
    }

    onSave({ form, beneficiarios, inversiones, filesState, filesToDelete, estado });
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="fin-overlay">
      <div className="fin-container">

        {/* HEADER */}
        <div className="fin-header">
          <h2 className="fin-title">
            {isEditMode ? 'Editar cuenta bancaria' : 'Nueva cuenta bancaria'}
          </h2>
          <button className="fin-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* BODY */}
        <div className="fin-body">

          {/* ── PANEL IZQUIERDO ── */}
          <div className="fin-left">

            {/* Tipo de cuenta */}
            <div className="fin-section-block">
              <p className="fin-section-title">Cuenta bancaria</p>

              <div className="fin-form-group">
                <label className="fin-label">Tipo de registro *</label>
                <select
                  className="fin-select"
                  value={form.tipo_cuenta_id}
                  onChange={e => setForm({ ...form, tipo_cuenta_id: e.target.value })}
                  disabled={isEditMode}
                >
                  {TIPOS_CUENTA.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>

              <div className="fin-form-row">
                <div className="fin-form-group">
                  <label className="fin-label">Nombre del Banco *</label>
                  <input className="fin-input" placeholder="Ej. J.P. Morgan Chase"
                    value={form.banco} disabled={isEditMode}
                    onChange={e => setForm({ ...form, banco: e.target.value })} />
                </div>
                <div className="fin-form-group">
                  <label className="fin-label">Número de Cuenta *</label>
                  <input className="fin-input" placeholder="**** **** **** 4590"
                    value={form.numero_cuenta} disabled={isEditMode}
                    onChange={e => setForm({ ...form, numero_cuenta: e.target.value })} />
                </div>
              </div>

              <div className="fin-form-group">
                <label className="fin-label">Número de CLABE (18 dígitos) *</label>
                <input className="fin-input" maxLength={18} placeholder="18 dígitos"
                  value={form.clabe} disabled={isEditMode}
                  onChange={e => setForm({ ...form, clabe: e.target.value })} />
              </div>

              <div className="fin-form-row">
                <div className="fin-form-group">
                  <label className="fin-label">Correo electrónico asociado *</label>
                  <input className="fin-input" type="email" placeholder="correo@ejemplo.com"
                    value={form.correo_asociado}
                    onChange={e => setForm({ ...form, correo_asociado: e.target.value })} />
                </div>
                <div className="fin-form-group">
                  <label className="fin-label">Número de teléfono asociado *</label>
                  <input className="fin-input" type="tel" placeholder="Ej. 734 854 7584"
                    value={form.telefono_asociado}
                    onChange={e => setForm({ ...form, telefono_asociado: e.target.value })} />
                </div>
              </div>
            </div>

            {/* Dispositivo Móvil */}
            <div className="fin-section-block">
              <p className="fin-section-title">Dispositivo Móvil</p>
              <div className="fin-form-row">
                <div className="fin-form-group">
                  <label className="fin-label">Usuario</label>
                  <input className="fin-input" placeholder="Usuario"
                    value={form.usuario_movil}
                    onChange={e => setForm({ ...form, usuario_movil: e.target.value })} />
                </div>
                <div className="fin-form-group">
                  <label className="fin-label">Contraseña de Seguridad</label>
                  <div className="fin-input-wrap">
                    <input className="fin-input" type={showMovil ? 'text' : 'password'}
                      placeholder="••••••••" value={form.contrasena_movil}
                      onChange={e => setForm({ ...form, contrasena_movil: e.target.value })} />
                    <button type="button" className="fin-eye-btn" onClick={() => setShowMovil(p => !p)}>
                      {showMovil ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Dispositivo PC */}
            <div className="fin-section-block">
              <p className="fin-section-title">Dispositivo PC</p>
              <div className="fin-form-row">
                <div className="fin-form-group">
                  <label className="fin-label">Usuario</label>
                  <input className="fin-input" placeholder="Usuario"
                    value={form.usuario_pc}
                    onChange={e => setForm({ ...form, usuario_pc: e.target.value })} />
                </div>
                <div className="fin-form-group">
                  <label className="fin-label">Contraseña de Seguridad</label>
                  <div className="fin-input-wrap">
                    <input className="fin-input" type={showPC ? 'text' : 'password'}
                      placeholder="••••••••" value={form.contrasena_pc}
                      onChange={e => setForm({ ...form, contrasena_pc: e.target.value })} />
                    <button type="button" className="fin-eye-btn" onClick={() => setShowPC(p => !p)}>
                      {showPC ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Tarjetas Asociadas */}
            <div className="fin-section-block">
              <p className="fin-section-title">Tarjetas Asociadas</p>
              <div className="fin-form-row">
                <div className="fin-form-group">
                  <p className="fin-card-label">Débito</p>
                  <input className="fin-input" placeholder="Número de tarjeta"
                    value={form.tarjeta_debito_num}
                    onChange={e => setForm({ ...form, tarjeta_debito_num: e.target.value })} />
                  <input className="fin-input" placeholder="Vencimiento (MM/AA)" style={{ marginTop: '8px' }}
                    value={form.tarjeta_debito_vence}
                    onChange={e => setForm({ ...form, tarjeta_debito_vence: e.target.value })} />
                </div>
                <div className="fin-form-group">
                  <p className="fin-card-label">Crédito</p>
                  <input className="fin-input" placeholder="Número de tarjeta"
                    value={form.tarjeta_credito_num}
                    onChange={e => setForm({ ...form, tarjeta_credito_num: e.target.value })} />
                  <input className="fin-input" placeholder="Vencimiento (MM/AA)" style={{ marginTop: '8px' }}
                    value={form.tarjeta_credito_vence}
                    onChange={e => setForm({ ...form, tarjeta_credito_vence: e.target.value })} />
                </div>
              </div>
            </div>

            {/* Beneficiarios */}
            <div className="fin-section-block">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <p className="fin-section-title" style={{ margin: 0 }}>Beneficiarios *</p>
                <button type="button" className="fin-btn-add" onClick={addBeneficiario}>
                  <Plus size={14} /> Agregar
                </button>
              </div>
              {beneficiarios.map((b, i) => (
                <div key={i} className="fin-beneficiary-row">
                  <input className="fin-input" placeholder="Nombre completo"
                    value={b.nombre} onChange={e => changeBeneficiario(i, e.target.value)} />
                  <button type="button" className="fin-btn-remove" onClick={() => removeBeneficiario(i)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {beneficiarios.length === 0 && (
                <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Sin beneficiarios agregados.</span>
              )}
            </div>

            {/* Inversiones */}
            <div className="fin-section-block">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <p className="fin-section-title" style={{ margin: 0 }}>Inversiones asociadas</p>
                <button type="button" className="fin-btn-add" onClick={addInversion}>
                  <Plus size={14} /> Añadir inversión
                </button>
              </div>
              {inversiones.map((inv, i) => (
                <div key={i} className="fin-inversion-block">
                  <div className="fin-inversion-header">
                    <select className="fin-select" value={inv.tipo_registro}
                      onChange={e => changeInversion(i, 'tipo_registro', e.target.value)}
                      style={{ width: '180px' }}>
                      <option value="CETES">CETES</option>
                      <option value="BURSATIL">Inversión bursátil</option>
                    </select>
                    <button type="button" className="fin-btn-remove" onClick={() => removeInversion(i)}
                      style={{ color: '#ef4444' }}>
                      <Trash2 size={14} /> Eliminar
                    </button>
                  </div>
                  <div className="fin-form-row">
                    <div className="fin-form-group">
                      <label className="fin-label">Usuario</label>
                      <input className="fin-input" placeholder="Usuario" value={inv.usuario}
                        onChange={e => changeInversion(i, 'usuario', e.target.value)} />
                    </div>
                    <div className="fin-form-group">
                      <label className="fin-label">Correo asociado</label>
                      <input className="fin-input" type="email" placeholder="correo@ejemplo.com"
                        value={inv.correo_asociado}
                        onChange={e => changeInversion(i, 'correo_asociado', e.target.value)} />
                    </div>
                  </div>
                  {inv.tipo_registro === 'BURSATIL' && (
                    <div className="fin-form-row">
                      <div className="fin-form-group">
                        <label className="fin-label">Nombre portafolio</label>
                        <input className="fin-input" placeholder="Portafolio Global A"
                          value={inv.nombre_portafolio}
                          onChange={e => changeInversion(i, 'nombre_portafolio', e.target.value)} />
                      </div>
                      <div className="fin-form-group">
                        <label className="fin-label">Valor estimado</label>
                        <input className="fin-input" type="number" placeholder="$0.00"
                          value={inv.valor_estimado}
                          onChange={e => changeInversion(i, 'valor_estimado', e.target.value)} />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* ─── ZONA DE ARCHIVOS (igual a Identidad) ─── */}
            {filesState.length > 0 && <hr className="fin-upload-divider" />}

            {/* Lista de archivos ya cargados */}
            {filesState.length > 0 && (
              <div className="fin-files-list">
                {filesState.map(f => (
                  <div key={f.id} className="fin-file-row">
                    <span className="fin-file-icon">📄</span>
                    <div className="fin-file-info">
                      <span className="fin-file-name" title={f.nombre}>{f.nombre}</span>
                      <span className="fin-file-tipo">{f.tipo_doc === 'CONTRATO' ? 'Contrato' : 'Otro'}</span>
                    </div>
                    <div className="fin-file-actions">
                      <button type="button" className="fin-file-btn fin-file-btn--delete"
                        title="Eliminar" onClick={e => handleDeleteFile(e, f)}>
                        <Trash2 size={14} />
                      </button>
                      <button type="button" className="fin-file-btn"
                        title="Vista previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={14} />
                      </button>
                      <button type="button" className="fin-file-btn fin-file-btn--replace"
                        title="Reemplazar" onClick={e => triggerReplace(e, f.id)}>
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {filesState.length > 0 && <hr className="fin-upload-divider" />}

            {/* Selector de tipo + dropzone */}
            <div className="fin-form-group" style={{ marginTop: '4px' }}>
              <label className="fin-label">Archivo a subir *</label>
              <select className="fin-select" value={documentType}
                onChange={e => setDocumentType(e.target.value)}>
                <option value="">Selecciona una opción…</option>
                {TIPOS_DOC_FIN.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            {documentType === '' ? (
              <div className="fin-dropzone-area disabled" style={{ marginTop: '10px' }}
                onClick={() => alert('Selecciona el tipo de documento primero.')}>
                <CloudUpload size={28} className="fin-dropzone-icon" />
                <p className="fin-dropzone-text-main">Haz clic para cargar</p>
                <p className="fin-dropzone-text-sub">Soporta PDF, JPG, PNG (máx. 10 MB)</p>
              </div>
            ) : (
              <div className="fin-dropzone-area" style={{ marginTop: '10px' }}
                onClick={() => fileInputRef.current.click()}>
                <CloudUpload size={28} className="fin-dropzone-icon" />
                <p className="fin-dropzone-text-main">Haz clic para cargar</p>
                <p className="fin-dropzone-text-sub">Soporta PDF, JPG, PNG (máx. 10 MB)</p>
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

          </div>{/* fin panel izquierdo */}

          {/* ── PANEL DERECHO ── */}
          <div className="fin-right">

            {/* Checklist */}
            <div>
              <p className="fin-right-title">TU ARCHIVERO</p>
              <p className="fin-right-subtitle">Estado actual de tu cuenta bancaria</p>
              <ul className="fin-checklist">
                {requisitos.map((r, i) => (
                  <li key={i} className="fin-check-item">
                    <span className={`fin-check-circle ${r.done ? 'done' : 'pending'}`}>
                      {r.done ? '✓' : ''}
                    </span>
                    <span className="fin-check-label">{r.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Cuentas ya registradas */}
            {cuentasExistentes.length > 0 && (
              <div className="fin-sidebar-section">
                <p className="fin-right-title">CUENTAS REGISTRADAS</p>
                {cuentasExistentes.map(c => (
                  <div key={c.id} className="fin-cuenta-card">
                    <span className="fin-cuenta-banco">{c.banco}</span>
                    <span className="fin-cuenta-num">{c.numero_cuenta_masked || '****'}</span>
                    <span className={`fin-cuenta-badge ${c.estado_documento === 'publicado' ? 'publicado' : 'borrador'}`}>
                      {c.estado_documento === 'publicado' ? 'Verificado' : 'Borrador'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Documentos subidos en esta sesión */}
            {filesState.length > 0 && (
              <div className="fin-sidebar-section">
                <p className="fin-right-title" style={{ marginBottom: '10px' }}>
                  <Folder size={14} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
                  Documentos
                </p>
                <div className="fin-sidebar-docs">
                  {filesState.map(f => (
                    <div key={f.id} className="fin-sidebar-doc-row">
                      <span style={{ fontSize: '1rem' }}>📄</span>
                      <span className="fin-sidebar-doc-name" title={f.nombre}>{f.nombre}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>{/* fin panel derecho */}
        </div>{/* fin body */}

        {/* FOOTER */}
        <div className="fin-footer">
          <button className="fin-btn-draft" onClick={() => handleSave('draft')}>
            Guardar como Borrador
          </button>
          <button className="fin-btn-publish" onClick={() => handleSave('published')}>
            Publicar documento
          </button>
        </div>

      </div>
    </div>
  );
};

export default FinanzasFormModal;
