import React, { useRef, useState, useEffect } from 'react';
import { X, CloudUpload, Folder, Trash2, Eye, Copy, Upload, ArrowRight, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getPerfil } from '../../services/perfil.service';
import '../../css/IdentidadFormModal.css';

// Mapeo de tipos de documentos de identidad con IDs del backend
const TIPOS_DOC = [
  { id: 1, label: 'Acta de nacimiento', key: 'ACTA_NACIMIENTO' },
  { id: 2, label: 'CURP', key: 'CURP' },
  { id: 3, label: 'Identificación oficial (INE)', key: 'INE' },
  { id: 4, label: 'Pasaporte', key: 'PASAPORTE' },
  { id: 5, label: 'Cédula profesional', key: 'CEDULA' },
  { id: 6, label: 'Visa', key: 'VISA' },
  { id: 7, label: 'Cartilla militar', key: 'CARTILLA' },
  { id: 8, label: 'Otro', key: 'OTRO' }
];

const IdentidadFormModal = ({ isOpen, onClose, onSave, documentosIniciales = [], documentosExistentes = [] }) => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Selector en modo creación
  const [documentType, setDocumentType] = useState('');

  // Estado general de archivos: combinación de existentes y en cola para subir
  const [filesState, setFilesState] = useState([]);
  // IDs de documentos a eliminar
  const [filesToDelete, setFilesToDelete] = useState([]);
  // Texto de la CURP
  const [curpTexto, setCurpTexto] = useState('');

  // Nombres de los padres cargados del perfil
  const [padreNombre, setPadreNombre] = useState('No registrado');
  const [madreNombre, setMadreNombre] = useState('No registrado');

  // Inicializar estados al abrir la modal
  useEffect(() => {
    if (isOpen) {
      // Mapear documentos iniciales a nuestro estado unificado
      const iniciales = documentosIniciales.map(doc => ({
        id: doc.id,
        nombre: doc.nombre_archivo || doc.titulo,
        tipo_documento_id: doc.tipo_documento_id,
        ruta_almacenamiento: doc.archivo_path || doc.ruta_almacenamiento,
        creado_en: doc.creado_en
      }));
      setFilesState(iniciales);
      setFilesToDelete([]);

      // Buscar CURP texto existente
      const curpDoc = documentosIniciales.find(d => d.curp_texto) || documentosExistentes.find(d => d.curp_texto);
      setCurpTexto(curpDoc ? curpDoc.curp_texto : '');

      // Cargar nombres de padres desde el perfil
      getPerfil()
        .then(data => {
          if (data?.perfil?.nombre_padres) {
            const partes = data.perfil.nombre_padres.split(/ y\s+|,/i);
            setPadreNombre(partes[0] ? partes[0].trim() : 'No registrado');
            setMadreNombre(partes[1] ? partes[1].trim() : 'No registrado');
          } else {
            setPadreNombre('No registrado');
            setMadreNombre('No registrado');
          }
        })
        .catch(err => {
          console.error('Error al obtener perfil:', err);
        });
    }
  }, [isOpen, documentosIniciales, documentosExistentes]);

  if (!isOpen) return null;

  // Determinar modo
  const isEditMode = documentosIniciales.length > 0;

  // Requisitos estáticos para el checklist "TU ARCHIVERO"
  const requisitos = [
    { 
      label: 'Acta de nacimiento', 
      completado: documentosExistentes.some(f => String(f.tipo_documento_id) === '1') || filesState.some(f => String(f.tipo_documento_id) === '1') 
    },
    { 
      label: 'CURP', 
      completado: !!curpTexto || documentosExistentes.some(f => String(f.tipo_documento_id) === '2') || filesState.some(f => String(f.tipo_documento_id) === '2') 
    },
    { 
      label: 'Identificación oficial', 
      completado: documentosExistentes.some(f => ['3', '4', '5', '6', '7', '8'].includes(String(f.tipo_documento_id))) || filesState.some(f => ['3', '4', '5', '6', '7', '8'].includes(String(f.tipo_documento_id))) 
    }
  ];

  // Agregar archivo en cola
  const addFileToQueue = (file, tipoId) => {
    const nuevo = {
      id: `queue-${Date.now()}-${Math.random()}`,
      nombre: file.name,
      tipo_documento_id: tipoId,
      fileObj: file
    };
    setFilesState(prev => [...prev, nuevo]);
  };

  // Manejo de carga en modo creación (Dropdown + Drag & Drop)
  const handleFileChangeAddMode = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!documentType) {
      alert('Por favor, selecciona primero qué tipo de archivo vas a subir.');
      return;
    }
    addFileToQueue(file, Number(documentType));
    setDocumentType('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Manejo de eliminación de archivo (tanto existente como en cola)
  const handleRemoveFile = (doc) => {
    if (!doc.fileObj && doc.id) {
      // Es un archivo existente, agregamos su id real a eliminados
      setFilesToDelete(prev => [...prev, doc.id]);
    }
    setFilesState(prev => prev.filter(f => f.id !== doc.id));
  };

  // Copiar nombre de archivo
  const handleCopyFilename = async (doc) => {
    try {
      await navigator.clipboard.writeText(doc.nombre);
      alert('¡Nombre del archivo copiado al portapapeles!');
    } catch (e) {
      console.error(e);
    }
  };

  // Vista previa de archivo (local o remota)
  const handlePreviewFile = (doc) => {
    if (doc.fileObj) {
      const url = URL.createObjectURL(doc.fileObj);
      window.open(url, '_blank');
    } else if (doc.ruta_almacenamiento) {
      window.open(`http://localhost:4000${doc.ruta_almacenamiento}`, '_blank');
    }
  };

  // Redirigir a completar perfil
  const handleGoToProfile = () => {
    onClose();
    navigate('/perfil', { state: { editMode: true } });
  };

  // Guardar decisiones
  const handleSaveDraft = () => {
    onSave(filesState, curpTexto, filesToDelete, 'draft');
  };

  const handlePublish = () => {
    onSave(filesState, curpTexto, filesToDelete, 'published');
  };

  // Separar archivos por categorías para modo Edición
  const actas = filesState.filter(f => String(f.tipo_documento_id) === '1');
  const curps = filesState.filter(f => String(f.tipo_documento_id) === '2');
  const idsOficiales = filesState.filter(f => ['3', '4', '5', '6', '7', '8'].includes(String(f.tipo_documento_id)));

  // FileRow Component
  const FileRow = ({ doc }) => (
    <div className="ident-file-row">
      <span className="ident-file-icon-wrap">📄</span>
      <div className="ident-file-info">
        <span className="ident-file-name" title={doc.nombre}>{doc.nombre}</span>
      </div>
      <div className="ident-file-actions">
        <button type="button" className="ident-file-btn" onClick={() => handleCopyFilename(doc)} title="Copiar nombre">
          <Copy size={14} />
        </button>
        <button type="button" className="ident-file-btn ident-file-btn--delete" onClick={() => handleRemoveFile(doc)} title="Eliminar">
          <Trash2 size={14} />
        </button>
        <button type="button" className="ident-file-btn" onClick={() => handlePreviewFile(doc)} title="Ver archivo">
          <Eye size={14} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        
        {/* Cabecera */}
        <div className="modal-header">
          <h2 className="modal-title">Documentos de identidad</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Cuerpo Dividido */}
        <div className="modal-body">
          
          {/* Panel Izquierdo */}
          <div className="modal-left-panel">
            
            {!isEditMode ? (
              // ─── MODO CREACIÓN (Subir nuevo expediente) ───
              <>
                <div className="form-group">
                  <label className="form-label">Archivo a subir*</label>
                  <select 
                    className="form-select"
                    value={documentType}
                    onChange={(e) => setDocumentType(e.target.value)}
                  >
                    <option value="">Selecciona una opción...</option>
                    {TIPOS_DOC.map(t => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div 
                  className="dropzone-area"
                  onClick={() => {
                    if (!documentType) {
                      alert('Por favor, selecciona primero el tipo de archivo.');
                      return;
                    }
                    fileInputRef.current.click();
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!documentType) {
                      alert('Por favor, selecciona primero el tipo de archivo.');
                      return;
                    }
                    const file = e.dataTransfer.files[0];
                    if (file) addFileToQueue(file, Number(documentType));
                    setDocumentType('');
                  }}
                >
                  <div className="dropzone-content">
                    <div className="upload-icon-wrapper">
                      <CloudUpload size={24} className="upload-icon" />
                    </div>
                    <p className="dropzone-text-main">Haz clic para subir un archivo</p>
                    <p className="dropzone-text-sub">Soporta PDF, JPG, PNG (máx. 10MB)</p>
                  </div>
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileChangeAddMode}
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden-file-input"
                  />
                </div>
              </>
            ) : (
              // ─── MODO EDICIÓN (Expediente Existente) ───
              <div className="ident-edit-form-scroll">
                
                {/* 1. Acta de Nacimiento */}
                <div className="ident-edit-section">
                  <label className="ident-edit-label">Acta de Nacimiento*</label>
                  <div className="ident-files-box">
                    {actas.map(doc => <FileRow key={doc.id} doc={doc} />)}
                    
                    <label className="ident-add-file-btn">
                      <Upload size={14} /> Subir Acta de Nacimiento
                      <input 
                        type="file" 
                        accept=".pdf,.jpg,.jpeg,.png"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) addFileToQueue(file, 1);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* 2. CURP */}
                <div className="ident-edit-section">
                  <label className="ident-edit-label">CURP*</label>
                  <input 
                    type="text"
                    maxLength={18}
                    className="ident-curp-text-input"
                    placeholder="Ingresa los 18 caracteres de la CURP"
                    value={curpTexto}
                    onChange={(e) => setCurpTexto(e.target.value.toUpperCase())}
                  />
                  <div className="ident-files-box" style={{ marginTop: '8px' }}>
                    {curps.map(doc => <FileRow key={doc.id} doc={doc} />)}
                    
                    <label className="ident-add-file-btn">
                      <Upload size={14} /> Subir archivo CURP
                      <input 
                        type="file" 
                        accept=".pdf,.jpg,.jpeg,.png"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) addFileToQueue(file, 2);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* 3. Identificación Oficial */}
                <div className="ident-edit-section">
                  <label className="ident-edit-label">Identificación oficial (INE, Pasaporte, Visa)*</label>
                  <div className="ident-files-box">
                    {idsOficiales.map(doc => <FileRow key={doc.id} doc={doc} />)}
                    
                    {/* Selector de tipo + botón para agregar */}
                    <div className="ident-add-official-row">
                      <select 
                        className="ident-mini-select"
                        defaultValue=""
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          
                          // Trigger file input
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.accept = '.pdf,.jpg,.jpeg,.png';
                          input.onchange = (evt) => {
                            const file = evt.target.files[0];
                            if (file) addFileToQueue(file, Number(val));
                          };
                          input.click();
                          e.target.value = '';
                        }}
                      >
                        <option value="">+ Agregar otra identificación...</option>
                        <option value="3">INE</option>
                        <option value="4">Pasaporte</option>
                        <option value="5">Cédula profesional</option>
                        <option value="6">Visa</option>
                        <option value="7">Cartilla militar</option>
                        <option value="8">Otro</option>
                      </select>
                    </div>
                  </div>
                </div>

              </div>
            )}

          </div>

          {/* Panel Derecho */}
          <div className="modal-right-panel">
            
            {/* Estatus "TU ARCHIVERO" */}
            <div className="status-section">
              <h3 className="section-title">TU ARCHIVERO</h3>
              <p className="archivero-subtitle">Guarda tus recibos y pagos para llevar un mejor control</p>
              <ul className="requirements-list">
                {requisitos.map((req, idx) => (
                  <li key={idx} className="requirement-item">
                    <span className={`status-circle ${req.completado ? 'completed' : 'pending'}`}>
                      {req.completado && <span className="checkmark">✓</span>}
                    </span>
                    <span className="requirement-label">{req.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Listado de Documentos en Lote (Solo visible en Modo Creación) */}
            {!isEditMode && (
              <div className="documents-section">
                <div className="documents-section-header">
                  <Folder size={18} className="folder-icon" />
                  <span className="documents-section-title">Documentos</span>
                </div>

                <div className="documents-list">
                  {filesState.map((doc) => (
                    <div key={doc.id} className="document-item-card">
                      <div className="document-item-info">
                        <span className="pdf-badge">PDF</span>
                        <span className="document-filename" title={doc.nombre}>{doc.nombre}</span>
                      </div>
                      <div className="document-item-actions">
                        <button 
                          className="action-icon-btn" 
                          onClick={() => handleRemoveFile(doc)}
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                        <button 
                          className="action-icon-btn" 
                          onClick={() => handlePreviewFile(doc)}
                          title="Visualizar"
                        >
                          <Eye size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Datos de filiación y Botón a Perfil */}
            <div className="filiacion-profile-card">
              <h4 className="filiacion-card-title">DATOS DE FILIACIÓN</h4>
              <div className="filiacion-info-box">
                <div className="filiacion-field">
                  <span className="filiacion-label">Nombre del Padre:</span>
                  <span className="filiacion-val">{padreNombre}</span>
                </div>
                <div className="filiacion-field">
                  <span className="filiacion-label">Nombre de la Madre:</span>
                  <span className="filiacion-val">{madreNombre}</span>
                </div>
              </div>
              <button 
                type="button" 
                className="btn-go-profile"
                onClick={handleGoToProfile}
              >
                <span>Completar en Perfil</span>
                <ArrowRight size={14} />
              </button>
            </div>

          </div>

        </div>

        {/* Footer de Decisiones */}
        <div className="modal-footer">
          <button className="btn-draft" onClick={handleSaveDraft}>
            Guardar como Borrador
          </button>
          <button className="btn-publish" onClick={handlePublish}>
            Publicar documento
          </button>
        </div>

      </div>
    </div>
  );
};

export default IdentidadFormModal;