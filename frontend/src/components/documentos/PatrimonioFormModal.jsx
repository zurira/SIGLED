// ============================================================
// PatrimonioFormModal — Agregar / Editar bienes inmuebles y muebles
// Dos paneles: izquierdo formulario + dropzone, derecho checklist
// Diseño VaultForms con soporte para inmuebles/muebles, copropiedad y arrendamiento
// ============================================================
import React, { useRef, useState, useEffect } from 'react';
import { X, CloudUpload, Trash2, Eye, RefreshCw, AlertCircle, EyeOff } from 'lucide-react';
import { getBienes } from '../../services/documentos.service';
import { buildFileUrl } from '../../utils/fileUtils';
import '../../css/ModalesVault.css';

const TIPOS_INMUEBLE = [
  { id: 'RESIDENCIAL',          label: 'Residencial' },
  { id: 'COMERCIAL_INDUSTRIAL', label: 'Comercial e Industrial' },
  { id: 'TERRENOS_PARCELAS',    label: 'Terrenos y Parcelas' },
  { id: 'CONSTRUCCION_PROCESO', label: 'Construcción en proceso' },
];

const TIPOS_DUENO = [
  { id: 'UNICO',       label: 'Único dueño' },
  { id: 'COPROPIEDAD', label: 'Copropiedad' },
];

const DOC_TYPES_PATRIMONIO_INMUEBLE = [
  { id: 'TITULO_PROPIEDAD', label: 'Título de propiedad' },
  { id: 'CONSTANCIA_POSESION', label: 'Constancia de posesión' },
  { id: 'CERTIFICADO_PARCELARIO', label: 'Certificado parcelario' },
  { id: 'FACTURA', label: 'Factura' },
  { id: 'ESCRITURAS', label: 'Escrituras' },
  { id: 'OTRO', label: 'Otro' },
];

const DOC_TYPES_PATRIMONIO_MUEBLE = [
  { id: 'FACTURA', label: 'Factura' },
  { id: 'COMPROBANTE_COMPRA', label: 'Comprobante de compra' },
  { id: 'DOCUMENTACION_VEHICULO', label: 'Documentación de vehículo' },
  { id: 'OTRO', label: 'Otro' },
];

const INITIAL_INMUEBLE = {
  tipo_bien: 'INMUEBLE',
  tipo_bienes_inmuebles: 'RESIDENCIAL',
  titulo_propiedad: '',
  estado: '',
  localidad: '',
  calle: '',
  numero: '',
  tipo_dueno: 'UNICO',
  nombre_copropietario: '',
  numero_copropietario: '',
  arrendada: false,
  nombre_arrendador: '',
  telefono_arrendador: '',
  email_arrendador: '',
  servicio_agua: false,
  servicio_luz: false,
  servicio_internet_tel: false,
  servicio_predial: false,
  servicio_gas: false,
};

const INITIAL_MUEBLE = {
  tipo_bien: 'MUEBLE',
  tipo_bienes_muebles: 'VEHICULO',
  marca: '',
  modelo_anio: '',
  placas: '',
  numero_serie: '',
  funcion: '',
};

const PatrimonioFormModal = ({ isOpen, onClose, onSave, bienInicial = null, onPreviewCustom }) => {
  const fileInputRef    = useRef(null);
  const replaceInputRef = useRef(null);

  const [tipoBien, setTipoBien]       = useState('INMUEBLE');
  const [formInm, setFormInm]         = useState(INITIAL_INMUEBLE);
  const [formMue, setFormMue]         = useState(INITIAL_MUEBLE);
  const [filesState, setFilesState]   = useState([]);
  const [filesToDelete, setFilesToDelete] = useState([]);
  const [documentType, setDocumentType]   = useState('');
  const [replacingId, setReplacingId]     = useState(null);
  const [errorMsg, setErrorMsg]       = useState('');
  const [registros, setRegistros]     = useState([]);

  const isEditMode = !!bienInicial;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    if (isEditMode && bienInicial) {
      const tb = bienInicial.tipo_bien || 'INMUEBLE';
      setTipoBien(tb);
      if (tb === 'INMUEBLE') {
        setFormInm({
          tipo_bien: 'INMUEBLE',
          tipo_bienes_inmuebles: bienInicial.tipo_inmueble || 'RESIDENCIAL',
          titulo_propiedad: bienInicial.titulo_propiedad || '',
          estado: bienInicial.estado || '',
          localidad: bienInicial.localidad || '',
          calle: bienInicial.calle || '',
          numero: bienInicial.numero || '',
          tipo_dueno: bienInicial.tipo_dueno || 'UNICO',
          nombre_copropietario: bienInicial.nombre_copropietario || '',
          numero_copropietario: bienInicial.numero_copropietario || '',
          arrendada: !!bienInicial.arrendada,
          nombre_arrendador: bienInicial.nombre_arrendador || '',
          telefono_arrendador: bienInicial.telefono_arrendador || '',
          email_arrendador: bienInicial.email_arrendador || '',
          servicio_agua: !!bienInicial.servicio_agua,
          servicio_luz: !!bienInicial.servicio_luz,
          servicio_internet_tel: !!bienInicial.servicio_internet_tel,
          servicio_predial: !!bienInicial.servicio_predial,
          servicio_gas: !!bienInicial.servicio_gas,
        });
        setFormMue(INITIAL_MUEBLE);
      } else {
        setFormMue({
          tipo_bien: 'MUEBLE',
          tipo_bienes_muebles: bienInicial.tipo_mueble || 'VEHICULO',
          marca: bienInicial.marca || '',
          modelo_anio: bienInicial.modelo_anio || '',
          placas: bienInicial.placas || '',
          numero_serie: bienInicial.numero_serie || '',
          funcion: bienInicial.funcion || '',
        });
        setFormInm(INITIAL_INMUEBLE);
      }
      setFilesState((bienInicial.archivos || []).map(a => ({
        id: a.id || a.archivo_id || Math.random(),
        nombre: a.nombre_archivo || a.nombre || 'Documento adjunto',
        tipo_doc: a.tipo_doc || 'Documento',
        ruta_almacenamiento: a.ruta_almacenamiento || a.archivo_path || '',
        fileObj: null,
      })));
    } else {
      setTipoBien('INMUEBLE');
      setFormInm(INITIAL_INMUEBLE);
      setFormMue(INITIAL_MUEBLE);
      setFilesState([]);
    }

    setFilesToDelete([]);
    setDocumentType('');
    setReplacingId(null);

    getBienes()
      .then(res => {
        const inm = res?.inmuebles || [];
        const mue = res?.muebles || [];
        setRegistros([...inm, ...mue]);
      })
      .catch(() => setRegistros([]));
  }, [isOpen, bienInicial]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  const form = tipoBien === 'INMUEBLE' ? formInm : formMue;
  const docTypeOptions = tipoBien === 'INMUEBLE' ? DOC_TYPES_PATRIMONIO_INMUEBLE : DOC_TYPES_PATRIMONIO_MUEBLE;

  // ── Checklist ─────────────────────────────────────────────────────────────
  const requisitos = tipoBien === 'INMUEBLE'
    ? [
        { label: 'Título de la propiedad', done: !!formInm.titulo_propiedad },
        { label: 'Estado / Entidad',       done: !!formInm.estado },
        { label: 'Localidad',              done: !!formInm.localidad },
        { label: 'Calle y número',         done: !!formInm.calle && !!formInm.numero },
        { label: 'Documento de propiedad', done: filesState.length > 0 },
        { label: 'Al menos un servicio',   done: formInm.servicio_agua || formInm.servicio_luz || formInm.servicio_internet_tel || formInm.servicio_predial || formInm.servicio_gas },
      ]
    : [
        { label: 'Marca',                  done: !!formMue.marca },
        { label: 'Modelo / Año',           done: !!formMue.modelo_anio },
        { label: tipoBien === 'MUEBLE' && formMue.tipo_bienes_muebles === 'VEHICULO' ? 'Número de serie (NIV)' : 'Función/descripción', done: formMue.tipo_bienes_muebles === 'VEHICULO' ? !!formMue.numero_serie : !!formMue.funcion },
        { label: 'Documento / Factura',    done: filesState.length > 0 },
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
    if (tipoBien === 'INMUEBLE') {
      if (!formInm.titulo_propiedad) { setErrorMsg('El título de la propiedad es obligatorio.'); return; }
      if (!formInm.estado)           { setErrorMsg('El estado/entidad es obligatorio.'); return; }
      if (!formInm.localidad)        { setErrorMsg('La localidad es obligatoria.'); return; }
      if (!formInm.calle)            { setErrorMsg('La calle es obligatoria.'); return; }
      if (!formInm.numero)           { setErrorMsg('El número es obligatorio.'); return; }
      if (estado === 'published' && filesState.length === 0) { setErrorMsg('Es obligatorio subir el documento de propiedad para publicar.'); return; }
    } else {
      if (!formMue.marca)       { setErrorMsg('La marca es obligatoria.'); return; }
      if (!formMue.modelo_anio) { setErrorMsg('El modelo/año es obligatorio.'); return; }
      if (formMue.tipo_bienes_muebles === 'VEHICULO' && formMue.numero_serie && formMue.numero_serie.length !== 17) {
        setErrorMsg('El NIV del vehículo debe tener exactamente 17 caracteres.'); return;
      }
      if (estado === 'published' && filesState.length === 0) { setErrorMsg('Es obligatorio subir el documento/factura para publicar.'); return; }
    }
    onSave({ tipoBien, formInm, formMue, filesState, filesToDelete, estado });
  };

  const bool = (v) => v ? 'true' : 'false';

  return (
    <div className="mv-overlay">
      <div className="mv-container">

        {/* HEADER */}
        <div className="mv-header">
          <h2 className="mv-title">
            {isEditMode
              ? `Editar ${tipoBien === 'INMUEBLE' ? 'bien inmueble' : 'bien mueble'}`
              : 'Nuevo bien patrimonial'}
          </h2>
          <button className="mv-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* SUB-TIPO (solo en modo agregar) */}
        {!isEditMode && (
          <div className="mv-subtipo-row">
            <button className={`mv-subtipo-btn ${tipoBien === 'INMUEBLE' ? 'active' : ''}`}
              type="button" onClick={() => setTipoBien('INMUEBLE')}>Inmueble</button>
            <button className={`mv-subtipo-btn ${tipoBien === 'MUEBLE' ? 'active' : ''}`}
              type="button" onClick={() => setTipoBien('MUEBLE')}>Mueble / Vehículo</button>
          </div>
        )}

        <div className="mv-body">
          {/* ── PANEL IZQUIERDO ── */}
          <div className="mv-left">

            {tipoBien === 'INMUEBLE' ? (
              <>
                <div className="mv-section-block">
                  <h3 className="mv-section-title">Datos del inmueble</h3>
                  
                  <div className="mv-form-group">
                    <label className="mv-label">Tipo de inmueble *</label>
                    <select className="mv-input" value={formInm.tipo_bienes_inmuebles}
                      disabled={isEditMode}
                      onChange={e => setFormInm({ ...formInm, tipo_bienes_inmuebles: e.target.value })}>
                      {TIPOS_INMUEBLE.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                    </select>
                  </div>

                  <div className="mv-form-group">
                    <label className="mv-label">Título / nombre de la propiedad *</label>
                    <input className="mv-input" placeholder="Ej. Casa principal"
                      value={formInm.titulo_propiedad}
                      onChange={e => setFormInm({ ...formInm, titulo_propiedad: e.target.value })} />
                  </div>

                  <div className="mv-form-row">
                    <div className="mv-form-group">
                      <label className="mv-label">Estado / Entidad *</label>
                      <input className="mv-input" placeholder="Ej. Morelos"
                        value={formInm.estado}
                        disabled={isEditMode}
                        onChange={e => setFormInm({ ...formInm, estado: e.target.value })} />
                    </div>
                    <div className="mv-form-group">
                      <label className="mv-label">Localidad *</label>
                      <input className="mv-input" placeholder="Ej. Cuernavaca"
                        value={formInm.localidad}
                        disabled={isEditMode}
                        onChange={e => setFormInm({ ...formInm, localidad: e.target.value })} />
                    </div>
                  </div>

                  <div className="mv-form-row">
                    <div className="mv-form-group">
                      <label className="mv-label">Calle *</label>
                      <input className="mv-input" placeholder="Nombre de la calle"
                        value={formInm.calle}
                        disabled={isEditMode}
                        onChange={e => setFormInm({ ...formInm, calle: e.target.value })} />
                    </div>
                    <div className="mv-form-group">
                      <label className="mv-label">Número *</label>
                      <input className="mv-input" placeholder="Ej. 24"
                        value={formInm.numero}
                        disabled={isEditMode}
                        onChange={e => setFormInm({ ...formInm, numero: e.target.value })} />
                    </div>
                  </div>

                  {/* Tipo de dueño + Arrendada toggle pair */}
                  <div className="mv-form-group">
                    <label className="mv-label">Tipo de dueño *</label>
                    <div className="vault-toggle-pair">
                      <button type="button" className={`vault-toggle-btn ${formInm.tipo_dueno === 'UNICO' ? 'active' : ''}`}
                        onClick={() => setFormInm({ ...formInm, tipo_dueno: 'UNICO' })}>
                        Único dueño
                      </button>
                      <button type="button" className={`vault-toggle-btn ${formInm.tipo_dueno === 'COPROPIEDAD' ? 'active' : ''}`}
                        onClick={() => setFormInm({ ...formInm, tipo_dueno: 'COPROPIEDAD' })}>
                        Copropiedad
                      </button>
                    </div>
                  </div>

                  {/* Toggle Arrendada */}
                  <div className="mv-form-group">
                    <label className="mv-label">Propiedad arrendada</label>
                    <div className="vault-toggle-pair">
                      <button type="button" className={`vault-toggle-btn ${!formInm.arrendada ? 'active' : ''}`}
                        onClick={() => setFormInm({ ...formInm, arrendada: false })}>
                        No
                      </button>
                      <button type="button" className={`vault-toggle-btn ${formInm.arrendada ? 'active' : ''}`}
                        onClick={() => setFormInm({ ...formInm, arrendada: true })}>
                        Sí
                      </button>
                    </div>
                  </div>
                </div>

                {/* ── CAMPOS CONDICIONALES: COPROPIEDAD ── */}
                {formInm.tipo_dueno === 'COPROPIEDAD' && (
                  <div className="mv-section-block" style={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '14px', marginTop: '12px' }}>
                    <h3 className="mv-section-title" style={{ fontSize: '12px', marginBottom: '12px' }}>Datos del copropietario</h3>
                    <div className="mv-form-row">
                      <div className="mv-form-group">
                        <label className="mv-label">Nombre del copropietario</label>
                        <input className="mv-input" placeholder="Nombre completo"
                          value={formInm.nombre_copropietario}
                          onChange={e => setFormInm({ ...formInm, nombre_copropietario: e.target.value })} />
                      </div>
                      <div className="mv-form-group">
                        <label className="mv-label">% de propiedad</label>
                        <input className="mv-input" type="number" placeholder="Ej. 50" min="0" max="100"
                          value={formInm.numero_copropietario}
                          onChange={e => setFormInm({ ...formInm, numero_copropietario: e.target.value })} />
                      </div>
                    </div>
                  </div>
                )}

                {/* ── CAMPOS CONDICIONALES: ARRENDADA ── */}
                {formInm.arrendada && (
                  <div className="mv-section-block" style={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '14px', marginTop: '12px' }}>
                    <h3 className="mv-section-title" style={{ fontSize: '12px', marginBottom: '12px' }}>Datos del arrendador</h3>
                    <div className="mv-form-group">
                      <label className="mv-label">Nombre del arrendador</label>
                      <input className="mv-input" placeholder="Nombre completo"
                        value={formInm.nombre_arrendador}
                        onChange={e => setFormInm({ ...formInm, nombre_arrendador: e.target.value })} />
                    </div>
                    <div className="mv-form-row">
                      <div className="mv-form-group">
                        <label className="mv-label">Teléfono</label>
                        <input className="mv-input" type="tel" placeholder="Ej. +52 1234567890"
                          value={formInm.telefono_arrendador}
                          onChange={e => setFormInm({ ...formInm, telefono_arrendador: e.target.value })} />
                      </div>
                      <div className="mv-form-group">
                        <label className="mv-label">Email</label>
                        <input className="mv-input" type="email" placeholder="correo@ejemplo.com"
                          value={formInm.email_arrendador}
                          onChange={e => setFormInm({ ...formInm, email_arrendador: e.target.value })} />
                      </div>
                    </div>
                  </div>
                )}

                {/* ── SERVICIOS DISPONIBLES ── */}
                <div className="mv-section-block">
                  <h3 className="mv-section-title">Servicios disponibles *</h3>
                  <div className="mv-checkbox-grid">
                    {[
                      ['servicio_agua',         'Agua'],
                      ['servicio_luz',          'Luz'],
                      ['servicio_internet_tel', 'Internet / Telefonía'],
                      ['servicio_predial',      'Predial'],
                      ['servicio_gas',          'Gas'],
                    ].map(([key, label]) => (
                      <label key={key} className="mv-checkbox-item">
                        <input type="checkbox" checked={formInm[key]}
                          onChange={e => setFormInm({ ...formInm, [key]: e.target.checked })} />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="mv-section-block">
                <h3 className="mv-section-title">Datos del bien mueble</h3>
                
                <div className="mv-form-group">
                  <label className="mv-label">Tipo de bien *</label>
                  <select className="mv-input" value={formMue.tipo_bienes_muebles}
                    disabled={isEditMode}
                    onChange={e => setFormMue({ ...formMue, tipo_bienes_muebles: e.target.value })}>
                    <option value="VEHICULO">Vehículo</option>
                    <option value="NO_VEHICULO">No vehículo</option>
                  </select>
                </div>

                <div className="mv-form-row">
                  <div className="mv-form-group">
                    <label className="mv-label">Marca *</label>
                    <input className="mv-input" placeholder="Ej. Toyota"
                      value={formMue.marca} disabled={isEditMode}
                      onChange={e => setFormMue({ ...formMue, marca: e.target.value })} />
                  </div>
                  <div className="mv-form-group">
                    <label className="mv-label">Modelo / Año *</label>
                    <input className="mv-input" placeholder="Ej. Corolla 2020"
                      value={formMue.modelo_anio} disabled={isEditMode}
                      onChange={e => setFormMue({ ...formMue, modelo_anio: e.target.value })} />
                  </div>
                </div>

                {formMue.tipo_bienes_muebles === 'VEHICULO' ? (
                  <div className="mv-form-row">
                    <div className="mv-form-group">
                      <label className="mv-label">Placas</label>
                      <input className="mv-input" placeholder="Ej. ABC-123"
                        value={formMue.placas}
                        onChange={e => setFormMue({ ...formMue, placas: e.target.value })} />
                    </div>
                    <div className="mv-form-group">
                      <label className="mv-label">Número de serie (NIV, 17 car.) *</label>
                      <input className="mv-input" maxLength={17} placeholder="17 caracteres"
                        value={formMue.numero_serie} disabled={isEditMode}
                        onChange={e => setFormMue({ ...formMue, numero_serie: e.target.value })} />
                    </div>
                  </div>
                ) : (
                  <div className="mv-form-group">
                    <label className="mv-label">Función / Descripción *</label>
                    <input className="mv-input" placeholder="Ej. Maquinaria agrícola"
                      value={formMue.funcion}
                      onChange={e => setFormMue({ ...formMue, funcion: e.target.value })} />
                  </div>
                )}
              </div>
            )}

            {/* ── ZONA DE ARCHIVO ── */}
            {filesState.length > 0 && <hr className="mv-upload-divider" />}

            {/* Lista de archivos ya cargados */}
            {filesState.length > 0 && (
              <div className="mv-files-list">
                {filesState.map(f => (
                  <div key={f.id} className="mv-file-row">
                    <span className="mv-file-icon">📄</span>
                    <div className="mv-file-info">
                      <span className="mv-file-name" title={f.nombre}>{f.nombre}</span>
                      <span className="mv-file-tipo">
                        {docTypeOptions.find(opt => opt.id === f.tipo_doc)?.label || f.tipo_doc}
                      </span>
                    </div>
                    <div className="mv-file-actions">
                      <button type="button" className="mv-file-btn mv-file-btn--delete"
                        title="Eliminar" onClick={e => handleDeleteFile(e, f)}>
                        <Trash2 size={14} />
                      </button>
                      <button type="button" className="mv-file-btn"
                        title="Vista previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={14} />
                      </button>
                      <button type="button" className="mv-file-btn mv-file-btn--replace"
                        title="Reemplazar" onClick={e => triggerReplace(e, f.id)}>
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {filesState.length > 0 && <hr className="mv-upload-divider" />}

            {/* Selector de tipo + dropzone */}
            <div className="mv-form-group" style={{ marginTop: '4px' }}>
              <label className="mv-label">Tipo de documento</label>
              <select className="mv-input" value={documentType}
                onChange={e => setDocumentType(e.target.value)}>
                <option value="">Selecciona una opción…</option>
                {docTypeOptions.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            {documentType === '' ? (
              <div className="mv-dropzone-area disabled" style={{ marginTop: '10px' }}>
                <CloudUpload size={28} className="mv-dropzone-icon" />
                <p className="mv-dropzone-text-main">Haz clic para cargar</p>
                <p className="mv-dropzone-text-sub">Primero selecciona el tipo de documento</p>
              </div>
            ) : (
              <div className="mv-dropzone-area" style={{ marginTop: '10px' }}
                onClick={() => fileInputRef.current.click()}>
                <CloudUpload size={28} className="mv-dropzone-icon" />
                <p className="mv-dropzone-text-main">Haz clic para cargar</p>
                <p className="mv-dropzone-text-sub">PDF, JPG o PNG (máx. 10 MB)</p>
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
          <div className="mv-right">
            <div>
              <p className="mv-right-title">TU ARCHIVERO</p>
              <p className="mv-right-subtitle">Estado del registro patrimonial</p>
              <ul className="mv-checklist">
                {requisitos.map((r, i) => (
                  <li key={i} className="mv-check-item">
                    <span className={`mv-check-circle ${r.done ? 'done' : 'pending'}`}>{r.done ? '✓' : ''}</span>
                    <div className="mv-check-info">
                      <span className="mv-check-label">{r.label}</span>
                      {r.estado && (
                        <span className={`mv-check-badge ${r.done ? 'subido' : 'pendiente'}`}>{r.estado}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {registros.length > 0 && (
              <div className="mv-sidebar-section">
                <p className="mv-right-title">BIENES REGISTRADOS</p>
                {registros.slice(0, 5).map((r, i) => (
                  <div key={i} className="mv-sidebar-card">
                    <span className="mv-sidebar-card-title">{r.titulo_propiedad || r.marca || r.titulo || 'Bien'}</span>
                    <span className="mv-sidebar-card-sub">{r.tipo_inmueble || r.tipo_mueble || ''}</span>
                    <span className={`mv-sidebar-badge ${r.publicado ? 'publicado' : 'borrador'}`}>
                      {r.publicado ? 'Publicado' : 'Borrador'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* FOOTER */}
        <div className="mv-footer">
          {errorMsg && (
            <div className="mv-error-banner" role="alert">
              <AlertCircle size={15} /><span>{errorMsg}</span>
            </div>
          )}
          <div className="mv-footer-actions">
            <button className="mv-btn-draft"   onClick={() => handleSave('draft')}>Guardar como Borrador</button>
            <button className="mv-btn-publish" onClick={() => handleSave('published')}>Publicar documento</button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PatrimonioFormModal;
