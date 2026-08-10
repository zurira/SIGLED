import React, { useRef, useState, useEffect } from 'react';
import { X, CloudUpload, Folder, Trash2, Eye, RefreshCw, Upload, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { getPerfil } from '../../services/perfil.service';
import { requiereVencimiento } from '../../services/documentos.service';
import { buildFileUrl } from '../../utils/fileUtils';
import '../../css/IdentidadFormModal.css';

const TIPOS_DOC = [
  { id: 1, label: 'Acta de nacimiento', key: 'ACTA_NACIMIENTO' },
  { id: 2, label: 'CURP', key: 'CURP' },
  { id: 9, label: 'CURP biométrica', key: 'CURP_BIOMETRICA' },
  { id: 3, label: 'Identificación oficial (INE)', key: 'INE' },
  { id: 6, label: 'Visa', key: 'VISA' },
  { id: 4, label: 'Pasaporte', key: 'PASAPORTE' },
  { id: 10, label: 'Licencias', key: 'LICENCIAS' },
  { id: 7, label: 'Cartilla militar', key: 'CARTILLA' },
  { id: 5, label: 'Cédula profesional', key: 'CEDULA' },
  { id: 11, label: 'Documentos de identificación extranjera', key: 'DOC_EXTRANJERA' },
  { id: 8, label: 'Otro', key: 'OTRO' }
];

const IdentidadFormModal = ({ isOpen, onClose, onSave, expedienteInicial = null, onPreviewCustom }) => {
  const fileInputRef = useRef(null);
  const editFileInputRef = useRef(null);
  const replaceFileInputRef = useRef(null);

  const [documentType, setDocumentType] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [expedienteTitulo, setExpedienteTitulo] = useState(''); // TITLE DEL EXPEDIENTE
  const [tempExpirationDate, setTempExpirationDate] = useState('');
  const [filesState, setFilesState] = useState([]);
  const [filesToDelete, setFilesToDelete] = useState([]);
  const [deletedTypes, setDeletedTypes] = useState([]);
  const [replacingDocId, setReplacingDocId] = useState(null);
  const [curpTexto, setCurpTexto] = useState('');
  const [uploadingType, setUploadingType] = useState(null);
  const [padreNombre, setPadreNombre] = useState('No registrado');
  const [madreNombre, setMadreNombre] = useState('No registrado');
  const [alertMessage, setAlertMessage] = useState(null);

  const isEditMode = !!expedienteInicial;

  useEffect(() => {
    if (isOpen) {
      if (isEditMode) {
        setExpedienteTitulo(expedienteInicial.titulo || '');
        // Si el expediente tiene los nombres, usarlos; si no, cargar del perfil
        const tieneNombres = expedienteInicial.nombre_padre || expedienteInicial.nombre_madre;
        if (tieneNombres) {
          setPadreNombre(expedienteInicial.nombre_padre || 'No registrado');
          setMadreNombre(expedienteInicial.nombre_madre || 'No registrado');
        } else {
          // Fallback: cargar del perfil del usuario
          getPerfil().then(data => {
            if (data?.perfil) {
              const p = data.perfil;
              const padre = p.nombre_padre || (p.nombre_padres ? p.nombre_padres.split(/ y\s+|,/i)[0]?.trim() : '') || '';
              const madre = p.nombre_madre || (p.nombre_padres ? p.nombre_padres.split(/ y\s+|,/i)[1]?.trim() : '') || '';
              setPadreNombre(padre || 'No registrado');
              setMadreNombre(madre || 'No registrado');
            }
          }).catch(err => console.error(err));
        }

        const iniciales = (expedienteInicial.archivos || []).map(doc => ({
          id: doc.id,
          nombre: doc.nombre_archivo,
          tipo_documento_id: Number(doc.tipo_documento_id),
          ruta_almacenamiento: doc.ruta_almacenamiento,
          fecha_vencimiento: doc.fecha_vencimiento ? doc.fecha_vencimiento.substring(0, 10) : ''
        }));
        setFilesState(iniciales);

        const curpDoc = (expedienteInicial.archivos || []).find(d => d.curp_texto);
        setCurpTexto(curpDoc ? curpDoc.curp_texto : '');
      } else {
        setFilesState([]);
        setExpedienteTitulo('');
        setCurpTexto('');
        // Fetch real names if adding new
        getPerfil().then(data => {
          if (data?.perfil) {
            const p = data.perfil;
            // Primero intentar los campos individuales (nuevo), luego el campo legacy
            const padre = p.nombre_padre || (p.nombre_padres ? p.nombre_padres.split(/ y\s+|,/i)[0]?.trim() : '') || '';
            const madre = p.nombre_madre || (p.nombre_padres ? p.nombre_padres.split(/ y\s+|,/i)[1]?.trim() : '') || '';
            setPadreNombre(padre || 'No registrado');
            setMadreNombre(madre || 'No registrado');
          }
        }).catch(err => console.error(err));
      }
      setFilesToDelete([]);
      setDeletedTypes([]);
      setDocumentType('');
      setDocumentTitle('');
      setTempExpirationDate('');
      setUploadingType(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, expedienteInicial]);

  if (!isOpen) return null;

  const getTipoLabel = (tipoId) => {
    const t = TIPOS_DOC.find(x => x.id === Number(tipoId));
    return t ? t.label : 'documento';
  };

  const requisitos = [
    {
      label: 'Acta de nacimiento',
      completado: filesState.some(f => Number(f.tipo_documento_id) === 1)
    },
    {
      label: 'CURP',
      completado: /^[A-Z0-9]{18}$/i.test(curpTexto) && filesState.some(f => Number(f.tipo_documento_id) === 2)
    },
    {
      label: 'Identificación oficial',
      completado: filesState.some(f => [3, 4, 6, 7, 8, 9, 10, 11].includes(Number(f.tipo_documento_id)))
    }
  ];

  const addFileToQueue = (file, tipoId, vencimiento = '', customTitle = '') => {
    const nuevo = {
      id: `queue-${Date.now()}-${Math.random()}`,
      nombre: customTitle.trim() !== '' ? customTitle.trim() : file.name,
      tipo_documento_id: Number(tipoId),
      fileObj: file,
      fecha_vencimiento: vencimiento
    };
    setFilesState(prev => [...prev, nuevo]);
  };

  const handleDeleteFile = (e, doc) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!String(doc.id).startsWith('queue-')) {
      setFilesToDelete(prev => [...prev, doc.id]);
      setDeletedTypes(prev => {
        if (!prev.includes(doc.tipo_documento_id)) {
          return [...prev, doc.tipo_documento_id];
        }
        return prev;
      });
    }
    setFilesState(prev => {
      const updated = prev.filter(f => f.id !== doc.id);
      const remainsCurp = updated.some(f => Number(f.tipo_documento_id) === 2);
      if (!remainsCurp) {
        setCurpTexto('');
      }
      return updated;
    });
  };

  const handleUpdateFileDate = (docId, dateValue) => {
    setFilesState(prev => prev.map(f => {
      if (f.id === docId) {
        return { ...f, fecha_vencimiento: dateValue };
      }
      return f;
    }));
  };

  const handlePreviewFile = (e, doc) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (doc.fileObj) {
      onPreviewCustom({ nombre_archivo: doc.nombre, url: URL.createObjectURL(doc.fileObj) });
    } else {
      onPreviewCustom({ nombre_archivo: doc.nombre, url: buildFileUrl(doc.ruta_almacenamiento) });
    }
  };

  const triggerReplaceFile = (e, docId) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setReplacingDocId(docId);
    replaceFileInputRef.current.click();
  };

  const executeReplaceFile = (file) => {
    if (!file || !replacingDocId) return;

    const docToReplace = filesState.find(f => f.id === replacingDocId);
    if (!docToReplace) return;

    const tipoId = docToReplace.tipo_documento_id;
    const vencimiento = docToReplace.fecha_vencimiento || '';

    if (!String(replacingDocId).startsWith('queue-')) {
      setFilesToDelete(prev => [...prev, replacingDocId]);
    }

    const nuevo = {
      id: `queue-${Date.now()}-${Math.random()}`,
      nombre: file.name,
      tipo_documento_id: Number(tipoId),
      fileObj: file,
      fecha_vencimiento: vencimiento
    };

    setFilesState(prev => prev.map(f => f.id === replacingDocId ? nuevo : f));
    setReplacingDocId(null);
  };

  const handleSave = (estado) => {
    const isDraft = estado === 'draft';
    setAlertMessage(null);

    // ── BORRADOR: solo exige que haya al menos un archivo subido ──
    if (isDraft) {
      if (filesState.length === 0) {
        setAlertMessage({ type: 'error', text: 'Debes subir al menos un documento antes de guardar el borrador.' });
        return;
      }
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      for (const doc of filesState) {
        if (requiereVencimiento(doc.tipo_documento_id) && doc.fecha_vencimiento) {
          const expDate = new Date(doc.fecha_vencimiento + 'T00:00:00');
          if (!isNaN(expDate.getTime()) && expDate <= today) {
            setAlertMessage({ type: 'error', text: `La fecha de vencimiento para ${getTipoLabel(doc.tipo_documento_id)} debe ser mayor a la fecha actual.` });
            return;
          }
        }
      }
      // Mismo formato que published para que handleSaveExpediente funcione
      const form = {
        titulo: expedienteTitulo || 'Expediente de Identidad',
        nombre_padre: padreNombre !== 'No registrado' ? padreNombre : '',
        nombre_madre: madreNombre !== 'No registrado' ? madreNombre : '',
        curpTexto
      };
      onSave({ form, filesState, curpTexto, filesToDelete, estado });
      return;
    }

    // ── PUBLICAR: validación completa ──

    // 1. Documentos obligatorios
    const hasActa = filesState.some(f => Number(f.tipo_documento_id) === 1);
    const hasCurpFile = filesState.some(f => Number(f.tipo_documento_id) === 2);
    const hasIdOficial = filesState.some(f =>
      [3, 4, 6, 7, 8, 9, 10, 11].includes(Number(f.tipo_documento_id))
    );

    if (!hasActa) {
      setAlertMessage({ type: 'error', text: '❌ El Acta de Nacimiento es obligatoria para publicar.' });
      return;
    }
    if (!hasCurpFile || !curpTexto) {
      setAlertMessage({ type: 'error', text: '❌ La CURP es obligatoria para publicar: sube el archivo e ingresa los 18 caracteres.' });
      return;
    }
    if (!hasIdOficial) {
      setAlertMessage({ type: 'error', text: '❌ Debes subir al menos una identificación oficial (INE, Pasaporte, Visa, etc.) para publicar.' });
      return;
    }

    // 2. Formato CURP
    const curpRegex = /^[A-Z0-9]{18}$/i;
    if (!curpRegex.test(curpTexto)) {
      setAlertMessage({ type: 'error', text: '❌ La CURP debe tener exactamente 18 caracteres alfanuméricos.' });
      return;
    }

    // 3. Fechas de vencimiento
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (const doc of filesState) {
      if (requiereVencimiento(doc.tipo_documento_id)) {
        if (!doc.fecha_vencimiento) {
          setAlertMessage({ type: 'error', text: `❌ La fecha de vencimiento es obligatoria para: ${getTipoLabel(doc.tipo_documento_id)}` });
          return;
        }
        const expDate = new Date(doc.fecha_vencimiento + 'T00:00:00');
        if (isNaN(expDate.getTime()) || expDate <= today) {
          setAlertMessage({ type: 'error', text: `❌ La fecha de vencimiento para ${getTipoLabel(doc.tipo_documento_id)} debe ser mayor a la fecha actual.` });
          return;
        }
      }
    }
    const form = {
      titulo: expedienteTitulo || 'Expediente de Identidad',
      nombre_padre: padreNombre !== 'No registrado' ? padreNombre : '',
      nombre_madre: madreNombre !== 'No registrado' ? madreNombre : '',
      curpTexto
    };

    onSave({ form, filesState, filesToDelete, estado, curpTexto });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        <div className="modal-header">
          <h2 className="modal-title">Documentos de identidad</h2>
          <button className="modal-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body">
          {/* PANEL IZQUIERDO */}
          <div className="modal-left-panel">
            {/* Título del Expediente */}
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="form-label">Nombre del expediente*</label>
              <input
                type="text"
                className="form-select"
                placeholder="Ej. Expediente de mi hijo"
                value={expedienteTitulo}
                onChange={(e) => setExpedienteTitulo(e.target.value)}
              />
            </div>

            {isEditMode && filesState.length > 0 && (
              <div className="ident-edit-form-scroll">
                {[...new Set(filesState.map(f => Number(f.tipo_documento_id)))].sort((a, b) => a - b).map(tipoId => {
                  const docs = filesState.filter(f => Number(f.tipo_documento_id) === tipoId);
                  if (docs.length === 0) return null;

                  return (
                    <div className="ident-edit-section" key={tipoId}>
                      <label className="ident-edit-label">{getTipoLabel(tipoId)}*</label>
                      <div className="ident-files-box">
                        {tipoId === 2 && (
                          <input
                            type="text"
                            maxLength={18}
                            className="ident-curp-text-input ident-curp-inline"
                            placeholder="Ingresa los 18 caracteres de la CURP"
                            value={curpTexto}
                            onChange={(e) => setCurpTexto(e.target.value.toUpperCase())}
                          />
                        )}
                        {docs.map(doc => (
                          <div
                            key={doc.id}
                            className={requiereVencimiento(doc.tipo_documento_id)
                              ? 'ident-file-row--with-expiry'
                              : undefined}
                          >
                            <div className={`ident-file-row${requiereVencimiento(doc.tipo_documento_id) ? ' ident-file-row--bare' : ''}`}>
                              <span className="ident-file-icon-wrap">📄</span>
                              <div className="ident-file-info">
                                <span className="ident-file-name" title={doc.nombre}>{doc.nombre}</span>
                              </div>
                              <div className="ident-file-actions">
                                <button
                                  type="button"
                                  className="ident-file-btn ident-file-btn--delete"
                                  onClick={(e) => handleDeleteFile(e, doc)}
                                >
                                  <Trash2 size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="ident-file-btn"
                                  onClick={(e) => handlePreviewFile(e, doc)}
                                >
                                  <Eye size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="ident-file-btn ident-file-btn--replace"
                                  onClick={(e) => triggerReplaceFile(e, doc.id)}
                                >
                                  <RefreshCw size={14} />
                                </button>
                              </div>
                            </div>
                            {requiereVencimiento(doc.tipo_documento_id) && (
                              <div className="ident-expiry-row">
                                <label className="ident-expiry-label">Fecha de vencimiento*</label>
                                <input
                                  type="date"
                                  className="ident-expiry-input"
                                  min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                                  value={doc.fecha_vencimiento || ''}
                                  onChange={(e) => handleUpdateFileDate(doc.id, e.target.value)}
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ZONA DE CARGA PARA AMBOS MODOS (ADD / EDIT) */}
            {isEditMode && filesState.length > 0 && <hr className="ident-upload-divider" />}

            {/* ZONA DE DOCUMENTOS */}
            <div className="form-group">
              <label className="form-label">{isEditMode ? 'Agregar más documentos' : 'Archivo a subir*'}</label>
              <select
                className="form-select"
                value={documentType}
                onChange={(e) => {
                  setDocumentType(e.target.value);
                  setTempExpirationDate('');
                  setDocumentTitle('');
                }}
              >
                <option value="">Selecciona una opción...</option>
                {TIPOS_DOC.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>



            {/* Campo de CURP: solo si el tipo seleccionado es CURP (id=2) */}
            {documentType === '2' && (
              <div className="form-group" style={{ marginTop: '12px' }}>
                <label className="form-label">CURP (18 caracteres)*</label>
                <input
                  type="text"
                  maxLength={18}
                  className="ident-curp-text-input"
                  placeholder="Ingresa los 18 caracteres de la CURP"
                  value={curpTexto}
                  onChange={(e) => setCurpTexto(e.target.value.toUpperCase())}
                />
                {curpTexto && !/^[A-Z0-9]{18}$/i.test(curpTexto) && (
                  <p style={{ fontSize: '0.78rem', color: '#dc2626', marginTop: '6px', margin: '6px 0 0 0' }}>
                    ⚠️ La CURP debe tener exactamente 18 caracteres alfanuméricos
                  </p>
                )}
              </div>
            )}

            {documentType !== '' && requiereVencimiento(documentType) && (
              <div className="form-group" style={{ marginTop: '12px' }}>
                <label className="form-label">Fecha de vencimiento*</label>
                <input
                  type="date"
                  className="form-select"
                  min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                  value={tempExpirationDate}
                  onChange={(e) => setTempExpirationDate(e.target.value)}
                />
              </div>
            )}

            {/* Dropzone: bloqueado si tipo=CURP y texto no válido aún */}
            {documentType === '' ? (
              <div
                className="dropzone-area"
                onClick={() => alert('Selecciona el tipo primero')}
                style={{ marginTop: '16px', opacity: 0.6 }}
              >
                <div className="dropzone-content">
                  <div className="upload-icon-wrapper">
                    <CloudUpload size={24} className="upload-icon" />
                  </div>
                  <p className="dropzone-text-main">Haz clic para cargar</p>
                  <p className="dropzone-text-sub">Soporta PDF, JPG, PNG (máx. 10MB)</p>
                </div>
              </div>
            ) : documentType === '2' && !/^[A-Z0-9]{18}$/i.test(curpTexto) ? (
              <div
                className="dropzone-area"
                style={{ marginTop: '16px', opacity: 0.5, cursor: 'not-allowed' }}
                onClick={() => alert('Ingresa los 18 caracteres de tu CURP antes de subir el archivo.')}
              >
                <div className="dropzone-content">
                  <div className="upload-icon-wrapper">
                    <CloudUpload size={24} className="upload-icon" />
                  </div>
                  <p className="dropzone-text-main">Completa la CURP primero</p>
                  <p className="dropzone-text-sub">Escribe los 18 caracteres de la CURP para habilitar la carga</p>
                </div>
              </div>
            ) : (
              <div
                className="dropzone-area"
                onClick={() => {
                  if (requiereVencimiento(documentType) && !tempExpirationDate) {
                    alert('Por favor, ingresa la fecha de vencimiento antes de subir el archivo.');
                    return;
                  }
                  fileInputRef.current.click();
                }}
                style={{ marginTop: '16px' }}
              >
                <div className="dropzone-content">
                  <div className="upload-icon-wrapper">
                    <CloudUpload size={24} className="upload-icon" />
                  </div>
                  <p className="dropzone-text-main">Haz clic para cargar</p>
                  <p className="dropzone-text-sub">Soporta PDF, JPG, PNG (máx. 10MB)</p>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => {
                    if (e.target.files[0]) {
                      addFileToQueue(e.target.files[0], documentType, tempExpirationDate, documentTitle);
                      setDocumentType('');
                      setTempExpirationDate('');
                      setDocumentTitle('');
                      e.target.value = null;
                    }
                  }}
                />
              </div>
            )}

            {/* Input oculto para reemplazar archivos */}
            <input
              type="file"
              ref={replaceFileInputRef}
              style={{ display: 'none' }}
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => {
                if (e.target.files[0]) {
                  executeReplaceFile(e.target.files[0]);
                  e.target.value = null;
                }
              }}
            />
          </div>

          {/* PANEL DERECHO */}
          <div className="modal-right-panel">
            <div className="status-section">
              <h3 className="section-title">ESTADO DE COMPLETITUD</h3>
              <p className="archivero-subtitle">Verificar qué documentos se han agregado</p>
              <ul className="requirements-list">
                {requisitos.map((req, idx) => (
                  <li key={idx} className="requirement-item">
                    <span className={`status-circle ${req.completado ? 'completed' : 'pending'}`}>
                      {req.completado ? '✓' : ''}
                    </span>
                    <span className="requirement-label">{req.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {!isEditMode && filesState.length > 0 && (
              <div className="documents-section">
                <div className="documents-section-header">
                  <Folder size={18} className="folder-icon" />
                  <span className="documents-section-title">Documentos</span>
                </div>
                <div className="documents-list">
                  {filesState.map(f => {
                    const isPdf = f.nombre.toLowerCase().endsWith('.pdf');
                    return (
                      <div key={f.id} className="document-item-card">
                        <div className="document-item-info">
                          {isPdf ? (
                            <span className="pdf-badge">PDF</span>
                          ) : (
                            <span style={{ fontSize: '14px' }}>📄</span>
                          )}
                          <span className="document-filename" title={f.nombre}>{f.nombre}</span>
                        </div>
                        <div className="document-item-actions">
                          <button type="button" className="action-icon-btn delete" onClick={(e) => handleDeleteFile(e, f)}>
                            <Trash2 size={14} />
                          </button>
                          <button type="button" className="action-icon-btn" onClick={(e) => handlePreviewFile(e, f)}>
                            <Eye size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="filiacion-profile-card">
              <h4 className="filiacion-card-title">DATOS DE FILIACIÓN</h4>
              <div className="filiacion-info-box">
                <div className="filiacion-field">
                  <span className="filiacion-label">Padre</span>
                  <span className="filiacion-val">{padreNombre}</span>
                </div>
                <div className="filiacion-field">
                  <span className="filiacion-label">Madre</span>
                  <span className="filiacion-val">{madreNombre}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          {alertMessage && (
            <div className={`ident-alert-banner ${alertMessage.type}`}>
              <span className="ident-alert-banner-icon">
                {alertMessage.type === 'error' && <AlertCircle size={18} />}
                {alertMessage.type === 'warning' && <AlertCircle size={18} />}
                {alertMessage.type === 'success' && <CheckCircle size={18} />}
                {alertMessage.type === 'info' && <Info size={18} />}
              </span>
              <span>{alertMessage.text}</span>
            </div>
          )}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn-draft" onClick={() => handleSave('draft')}>Guardar como Borrador</button>
            <button className="btn-publish" onClick={() => handleSave('published')}>Publicar documento</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IdentidadFormModal;