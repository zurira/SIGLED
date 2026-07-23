// ============================================================
// FinanzasFormModal — Modal Agregar / Editar cuentas bancarias
// Sigue el mismo patrón de IdentidadFormModal:
//   · Panel izquierdo: formulario + dropzone de documentos
//   · Panel derecho: checklist + cuentas registradas
// ============================================================
import React, { useRef, useState, useEffect } from 'react';
import {
  X, CloudUpload, Trash2, Eye, RefreshCw, Plus, EyeOff, Folder, AlertCircle
} from 'lucide-react';
import {
  getFinanzas,
} from '../../services/documentos.service';
import AlertBanner from '../common/AlertBanner';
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
  const [showInversionPasswords, setShowInversionPasswords] = useState({}); // { [invId]: boolean }

  // Mensaje de error inline (reemplaza alert())
  const [errorMsg, setErrorMsg] = useState('');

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
    setShowInversionPasswords({});
    setErrorMsg('');

    // Cargar cuentas existentes para el sidebar
    getFinanzas()
      .then(res => setCuentasExistentes(res?.documentos || []))
      .catch(() => setCuentasExistentes([]));

  }, [isOpen, cuentaInicial]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  // ── Checklist — cada ítem incluye tipo, estado y fecha cuando aplica ─────
  const archivoContrato = filesState.find(f => f.tipo_doc === 'CONTRATO');
  const requisitos = [
    {
      label:  'Banco registrado',
      done:   !!form.banco,
      detalle: form.banco || null,
    },
    {
      label:  'Número de Cuenta',
      done:   !!form.numero_cuenta,
      detalle: form.numero_cuenta || null,
    },
    {
      label:  'CLABE (18 dígitos)',
      done:   /^\d{18}$/.test(form.clabe),
      detalle: form.clabe || null,
    },
    {
      label:  'Correo asociado',
      done:   !!form.correo_asociado,
      detalle: form.correo_asociado || null,
    },
    {
      label:  'Teléfono asociado',
      done:   !!form.telefono_asociado,
      detalle: form.telefono_asociado || null,
    },
    {
      label:  'Contrato',
      tipo:   'CONTRATO',
      done:   !!archivoContrato,
      estado: archivoContrato ? (archivoContrato.fileObj ? 'Nuevo' : 'Subido') : 'Pendiente',
      detalle: archivoContrato?.nombre || null,
    },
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
    beneficiarios: [],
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
      const storageBase = import.meta.env.VITE_STORAGE_URL || 'http://localhost:4000';
      onPreviewCustom({ nombre_archivo: f.nombre, url: `${storageBase}${f.ruta_almacenamiento}` });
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
    setErrorMsg('');
    const isDraft = estado === 'draft';

    if (isDraft) {
      if (!form.banco) {
        setErrorMsg('El nombre del banco es obligatorio para guardar el borrador.');
        return;
      }
    } else {
      // Validaciones publicar
      if (!form.banco) {
        setErrorMsg('El nombre del banco es obligatorio.');
        return;
      }
      if (!/^\d{18}$/.test(form.clabe)) {
        setErrorMsg('La CLABE debe tener exactamente 18 dígitos numéricos.');
        return;
      }
      if (!form.correo_asociado) {
        setErrorMsg('El correo electrónico asociado es obligatorio.');
        return;
      }
      if (!form.telefono_asociado) {
        setErrorMsg('El número de teléfono asociado es obligatorio.');
        return;
      }
      if (beneficiarios.filter(b => b.nombre?.trim()).length === 0) {
        setErrorMsg('Agrega al menos un beneficiario para publicar.');
        return;
      }
      if (!filesState.some(f => f.tipo_doc === 'CONTRATO')) {
        setErrorMsg('Es obligatorio subir al menos un Contrato para publicar.');
        return;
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
                <div className="vault-toggle-pair">
                  {TIPOS_CUENTA.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      className={`vault-toggle-btn ${form.tipo_cuenta_id === t.id ? 'active' : ''}`}
                      onClick={() => setForm({ ...form, tipo_cuenta_id: t.id })}
                      disabled={isEditMode}
                      style={{ opacity: isEditMode ? 0.5 : 1, cursor: isEditMode ? 'not-allowed' : 'pointer' }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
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

                  {/* Campos comunes a CETES y BURSATIL */}
                  <div className="fin-form-row">
                    <div className="fin-form-group">
                      <label className="fin-label">Usuario</label>
                      <input className="fin-input" placeholder="Usuario" value={inv.usuario}
                        onChange={e => changeInversion(i, 'usuario', e.target.value)} />
                    </div>
                    <div className="fin-form-group">
                      <label className="fin-label">Contraseña</label>
                      <div className="fin-input-wrap">
                        <input className="fin-input" type={showInversionPasswords[i] ? 'text' : 'password'}
                          placeholder="••••••••" value={inv.contrasena}
                          onChange={e => changeInversion(i, 'contrasena', e.target.value)} />
                        <button type="button" className="fin-eye-btn"
                          onClick={() => setShowInversionPasswords(p => ({ ...p, [i]: !p[i] }))}>
                          {showInversionPasswords[i] ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="fin-form-row">
                    <div className="fin-form-group">
                      <label className="fin-label">Correo asociado</label>
                      <input className="fin-input" type="email" placeholder="correo@ejemplo.com"
                        value={inv.correo_asociado}
                        onChange={e => changeInversion(i, 'correo_asociado', e.target.value)} />
                    </div>
                    <div className="fin-form-group">
                      <label className="fin-label">Teléfono asociado</label>
                      <input className="fin-input" type="tel" placeholder="Ej. 734 854 7584"
                        value={inv.telefono_asociado}
                        onChange={e => changeInversion(i, 'telefono_asociado', e.target.value)} />
                    </div>
                  </div>

                  {/* Campos específicos para CETES */}
                  {inv.tipo_registro === 'CETES' && (
                    <>
                      <div className="fin-form-group">
                        <label className="fin-label">Tarjeta asociada</label>
                        <select className="fin-select" value={inv.tarjeta_asociada}
                          onChange={e => changeInversion(i, 'tarjeta_asociada', e.target.value)}>
                          <option value="DEBITO">Tarjeta de Débito</option>
                          <option value="CREDITO">Tarjeta de Crédito</option>
                        </select>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', marginTop: '12px' }}>
                        <p className="fin-label" style={{ margin: 0 }}>Beneficiarios</p>
                        <button type="button" className="fin-btn-add" 
                          onClick={() => {
                            // Agregar beneficiario a la inversión actual
                            if (!inv.beneficiarios) inv.beneficiarios = [];
                            changeInversion(i, 'beneficiarios', [...(inv.beneficiarios || []), { nombre: '' }]);
                          }}>
                          <Plus size={14} /> Agregar
                        </button>
                      </div>
                      {(inv.beneficiarios || []).map((b, bi) => (
                        <div key={bi} className="fin-beneficiary-row">
                          <input className="fin-input" placeholder="Nombre completo"
                            value={b.nombre} onChange={e => {
                              const updatedBeneficiarios = [...(inv.beneficiarios || [])];
                              updatedBeneficiarios[bi] = { ...b, nombre: e.target.value };
                              changeInversion(i, 'beneficiarios', updatedBeneficiarios);
                            }} />
                          <button type="button" className="fin-btn-remove"
                            onClick={() => {
                              const updatedBeneficiarios = (inv.beneficiarios || []).filter((_, idx) => idx !== bi);
                              changeInversion(i, 'beneficiarios', updatedBeneficiarios);
                            }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </>
                  )}

                  {/* Campos específicos para BURSATIL */}
                  {inv.tipo_registro === 'BURSATIL' && (
                    <>
                      <div className="fin-form-row">
                        <div className="fin-form-group">
                          <label className="fin-label">Tipo de inversión</label>
                          <input className="fin-input" placeholder="Ej. Acciones, Fondos"
                            value={inv.tipo_inversion}
                            onChange={e => changeInversion(i, 'tipo_inversion', e.target.value)} />
                        </div>
                        <div className="fin-form-group">
                          <label className="fin-label">Clave de inversión</label>
                          <input className="fin-input" placeholder="Clave o código"
                            value={inv.clave_inversion}
                            onChange={e => changeInversion(i, 'clave_inversion', e.target.value)} />
                        </div>
                      </div>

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

                      <div className="fin-form-group">
                        <label className="fin-label">Tarjeta asociada</label>
                        <select className="fin-select" value={inv.tarjeta_asociada}
                          onChange={e => changeInversion(i, 'tarjeta_asociada', e.target.value)}>
                          <option value="DEBITO">Tarjeta de Débito</option>
                          <option value="CREDITO">Tarjeta de Crédito</option>
                        </select>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', marginTop: '12px' }}>
                        <p className="fin-label" style={{ margin: 0 }}>Beneficiarios</p>
                        <button type="button" className="fin-btn-add" 
                          onClick={() => {
                            if (!inv.beneficiarios) inv.beneficiarios = [];
                            changeInversion(i, 'beneficiarios', [...(inv.beneficiarios || []), { nombre: '' }]);
                          }}>
                          <Plus size={14} /> Agregar
                        </button>
                      </div>
                      {(inv.beneficiarios || []).map((b, bi) => (
                        <div key={bi} className="fin-beneficiary-row">
                          <input className="fin-input" placeholder="Nombre completo"
                            value={b.nombre} onChange={e => {
                              const updatedBeneficiarios = [...(inv.beneficiarios || [])];
                              updatedBeneficiarios[bi] = { ...b, nombre: e.target.value };
                              changeInversion(i, 'beneficiarios', updatedBeneficiarios);
                            }} />
                          <button type="button" className="fin-btn-remove"
                            onClick={() => {
                              const updatedBeneficiarios = (inv.beneficiarios || []).filter((_, idx) => idx !== bi);
                              changeInversion(i, 'beneficiarios', updatedBeneficiarios);
                            }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </>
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
              <div className="fin-dropzone-area disabled" style={{ marginTop: '10px' }}>
                <CloudUpload size={28} className="fin-dropzone-icon" />
                <p className="fin-dropzone-text-main">Haz clic para cargar</p>
                <p className="fin-dropzone-text-sub">Primero selecciona el tipo de documento</p>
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
              <p className="fin-right-title">ESTADO DE LA CUENTA</p>
              <p className="fin-right-subtitle">Requisitos completados</p>
              <ul className="fin-checklist">
                {requisitos.map((r, i) => (
                  <li key={i} className="fin-check-item">
                    <span className={`fin-check-circle ${r.done ? 'done' : 'pending'}`}>
                      {r.done ? '✓' : ''}
                    </span>
                    <div className="fin-check-info">
                      <span className="fin-check-label">{r.label}</span>
                      {r.estado !== undefined && (
                        <span className={`fin-check-badge ${r.done ? 'subido' : 'pendiente'}`}>
                          {r.estado}
                        </span>
                      )}
                      {r.detalle && (
                        <span className="fin-check-detalle" title={r.detalle}>{r.detalle}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Archivos cargados */}
            {filesState.length > 0 && (
              <div className="fin-sidebar-section">
                <p className="fin-right-title">ARCHIVOS CARGADOS</p>
                <p className="fin-right-subtitle">{filesState.length} archivo{filesState.length !== 1 ? 's' : ''} en el registro</p>
                {filesState.map((f, i) => (
                  <div key={f.id} className="fin-sidebar-card" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px' }}>
                    <span style={{ fontSize: '1.1rem' }}>📄</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span className="fin-sidebar-card-title" style={{ display: 'block', fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {f.nombre}
                      </span>
                      <span className="fin-sidebar-card-sub" style={{ display: 'block', fontSize: '0.75rem' }}>
                        {f.tipo_doc === 'CONTRATO' ? 'Contrato' : 'Otro'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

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

          </div>{/* fin panel derecho */}
        </div>{/* fin body */}

        {/* FOOTER */}
        <div className="fin-footer">
          <AlertBanner
            type="error"
            message={errorMsg}
            onClose={() => setErrorMsg('')}
            closeable={true}
          />
          <div className="fin-footer-actions">
            <button className="fin-btn-draft" onClick={() => handleSave('draft')}>
              Guardar como Borrador
            </button>
            <button className="fin-btn-publish" onClick={() => handleSave('published')}>
              Publicar documento
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default FinanzasFormModal;
