import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/navigation/Sidebar';
import IdentidadFormModal from '../components/documentos/IdentidadFormModal';
import IdentidadConsultaModal from '../components/documentos/IdentidadConsultaModal';
import FinanzasFormModal from '../components/documentos/FinanzasFormModal';
import FinanzasConsultaModal from '../components/documentos/FinanzasConsultaModal';
import VaultFormModal from '../components/documentos/VaultFormModal';
import FilePreviewModal from '../components/documentos/FilePreviewModal'; // <-- Importamos tu nuevo visor separado
import { Search, Upload, Edit3, Eye, Trash2, ChevronLeft, ChevronRight, Bell, User, Plus } from 'lucide-react';
import {
  getIdentidad,
  addIdentidad,
  updateIdentidad,
  deleteIdentidad,
  getFinanzas,
  addFinanza,
  updateFinanza,
  getFinanzaDetail,
  deleteFinanza,
  addFinanzaArchivo,
  deleteFinanzaArchivo,
  getBienes,
  deleteBien,
  getFiscales,
  deleteFiscal,
  getInformativos,
  deleteInformativo,
  getPrevision,
  deletePrevision,
  getTestamentos,
  deleteTestamento,
} from '../services/documentos.service';

import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import '../css/DocumentosPage.css';

/* ── Config de categorías ── */
const categorias = [
  { id: 'Identidad',    label: 'Identidad' },
  { id: 'Finanzas',     label: 'Finanzas' },
  { id: 'Patrimonio',   label: 'Patrimonio' },
  { id: 'Fiscal',       label: 'Fiscal' },
  { id: 'Informativos', label: 'Informativos' },
  { id: 'Proteccion',   label: 'Protección y previsión' },
  { id: 'Testamento',   label: 'Testamento' },
];

/* ── Helpers para etiquetas de tabla por categoría ── */
const getNombreRegistro = (doc, tab) => {
  switch (tab) {
    case 'Finanzas':
      return doc.banco ? `${doc.banco} — ${doc.numero_cuenta || ''}` : doc.titulo || 'Cuenta financiera';
    case 'Patrimonio':
      return doc.nombre || doc.descripcion || (doc.tipo_bien === 'INMUEBLE' ? 'Inmueble' : 'Bien mueble');
    case 'Fiscal':
      return doc.rfc ? `RFC: ${doc.rfc}` : 'Registro fiscal';
    case 'Informativos':
      return doc.titulo || doc.url_acceso || 'Acceso digital';
    case 'Proteccion':
      return doc.aseguradora
        ? `Seguro — ${doc.aseguradora}`
        : doc.afore_nombre
        ? `AFORE — ${doc.afore_nombre}`
        : 'Previsión';
    case 'Testamento':
      return `Testamento ${doc.tipo_testamento || ''} — ${doc.lugar_firma || ''}`;
    default:
      return doc.titulo || doc.nombre || 'Registro';
  }
};

const getEstadoBadge = (doc) => {
  const est = doc.estado_documento || doc.estado || 'borrador';
  return est === 'publicado' ? 'published' : 'draft';
};

const getEstadoLabel = (doc) => {
  const est = doc.estado_documento || doc.estado || 'borrador';
  return est === 'publicado' ? 'Publicado' : 'Borrador';
};

const DocumentosPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { logoutUser } = useAuth();

  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('Identidad');
  const [documentos, setDocumentos] = useState([]);

  // Identidad modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isConsultaOpen, setIsConsultaOpen] = useState(false);
  const [formMode, setFormMode] = useState('add');

  // Finanzas modals
  const [isFinFormOpen, setIsFinFormOpen] = useState(false);
  const [isFinConsultaOpen, setIsFinConsultaOpen] = useState(false);
  const [finFormMode, setFinFormMode] = useState('add');
  const [finTargetCuenta, setFinTargetCuenta] = useState(null);
  const [finDetalleCuenta, setFinDetalleCuenta] = useState(null);

  // Custom Confirmation Modal
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
  });

  // Generic vault modal
  const [isVaultOpen, setIsVaultOpen] = useState(false);


  // ── NUEVOS ESTADOS: Control del Visor Interno Embebido ──
  const [previewData, setPreviewData] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // ── NUEVA VALIDACIÓN: Verifica si ya existe un expediente de Identidad cargado ──
  const tieneExpediente = activeTab === 'Identidad' && documentos.length > 0;

  const handleOpenInternalPreview = (fileInfo) => {
    setPreviewData(fileInfo);
    setIsPreviewOpen(true);
  };

  /* ── Fetch según pestaña ── */
  const fetchDocumentos = async () => {
    try {
      setLoading(true);
      let respuesta;
      switch (activeTab) {
        case 'Identidad':    respuesta = await getIdentidad();    break;
        case 'Finanzas':     respuesta = await getFinanzas();     break;
        case 'Patrimonio':   respuesta = await getBienes();       break;
        case 'Fiscal':       respuesta = await getFiscales();     break;
        case 'Informativos': respuesta = await getInformativos(); break;
        case 'Proteccion':   respuesta = await getPrevision();    break;
        case 'Testamento':   respuesta = await getTestamentos();  break;
        default: respuesta = [];
      }

      if (Array.isArray(respuesta)) {
        setDocumentos(respuesta);
      } else if (respuesta && Array.isArray(respuesta.data)) {
        setDocumentos(respuesta.data);
      } else if (respuesta && Array.isArray(respuesta.documentos)) {
        setDocumentos(respuesta.documentos);
      } else if (respuesta && Array.isArray(respuesta.registros)) {
        setDocumentos(respuesta.registros);
      } else {
        setDocumentos([]);
      }
    } catch (error) {
      console.error('Error al cargar documentos:', error);
      setDocumentos([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocumentos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  /* ── Identidad: guardar expediente ── */
  const handleSaveExpediente = async (filesState, curpTexto, filesToDelete, estado) => {
    try {
      setLoading(true);
      const targetState = estado === 'published' ? 'publicado' : 'borrador';

      for (const docId of filesToDelete) {
        try { await deleteIdentidad(docId); } catch (e) { console.error(e); }
      }

      for (const doc of filesState) {
        if (doc.fileObj) {
          const fd = new FormData();
          fd.append('archivo', doc.fileObj);
          fd.append('titulo', doc.nombre || doc.fileObj.name);
          fd.append('tipo_documento_id', doc.tipo_documento_id);
          fd.append('estado_documento', targetState);
          if (String(doc.tipo_documento_id) === '2' && curpTexto) {
            fd.append('curp_texto', curpTexto);
          }
          if (doc.fecha_vencimiento) {
            fd.append('fecha_vencimiento', doc.fecha_vencimiento);
          }
          await addIdentidad(fd);
        } else {
          const fd = new FormData();
          fd.append('estado_documento', targetState);
          if (String(doc.tipo_documento_id) === '2') {
            fd.append('curp_texto', curpTexto || '');
          }
          if (doc.fecha_vencimiento !== undefined) {
            fd.append('fecha_vencimiento', doc.fecha_vencimiento);
          }
          await updateIdentidad(doc.id, fd);
        }
      }

      const tieneCurp = filesState.some(doc => String(doc.tipo_documento_id) === '2');
      if (curpTexto && !tieneCurp) {
        const fd = new FormData();
        fd.append('titulo', 'CURP');
        fd.append('tipo_documento_id', 2);
        fd.append('estado_documento', targetState);
        fd.append('curp_texto', curpTexto);
        await addIdentidad(fd);
      }

      showToast('success', estado === 'published' ? '¡Expediente de identidad publicado!' : 'Borrador guardado exitosamente.');
      setIsFormOpen(false);
      fetchDocumentos();
    } catch (err) {
      console.error('Error al guardar expediente:', err);
      showToast('error', 'Ocurrió un error al sincronizar con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Finanzas: guardar expediente (Agregar / Editar) ── */
  const handleSaveFinanzas = async ({ form, beneficiarios, inversiones, filesState, filesToDelete, estado }) => {
    try {
      setLoading(true);
      const targetState = estado === 'published' ? 'publicado' : 'borrador';

      if (finFormMode === 'edit' && finTargetCuenta) {
        const docId = finTargetCuenta.finanza.documento_id;

        // 1. Eliminar archivos seleccionados
        for (const fileId of filesToDelete) {
          try { await deleteFinanzaArchivo(docId, fileId); } catch (e) { console.error(e); }
        }

        // 2. Construir FormData principal para actualizar cuenta
        const fd = new FormData();
        fd.append('tipo_cuenta_id', form.tipo_cuenta_id);
        fd.append('banco', form.banco);
        fd.append('numero_cuenta', form.numero_cuenta);
        fd.append('clabe', form.clabe);
        fd.append('correo_asociado', form.correo_asociado);
        fd.append('telefono_asociado', form.telefono_asociado);
        fd.append('usuario_movil', form.usuario_movil);
        fd.append('contrasena_movil', form.contrasena_movil);
        fd.append('usuario_pc', form.usuario_pc);
        fd.append('contrasena_pc', form.contrasena_pc);
        fd.append('tarjeta_debito_num', form.tarjeta_debito_num);
        fd.append('tarjeta_debito_vence', form.tarjeta_debito_vence);
        fd.append('tarjeta_credito_num', form.tarjeta_credito_num);
        fd.append('tarjeta_credito_vence', form.tarjeta_credito_vence);
        fd.append('beneficiarios', JSON.stringify(beneficiarios));
        fd.append('inversiones', JSON.stringify(inversiones));
        fd.append('estado_documento', targetState);

        const queued = filesState.filter(f => f.fileObj);
        if (queued.length > 0) {
          fd.append('archivo', queued[0].fileObj);
          fd.append('tipo_doc_archivo', queued[0].tipo_doc);
        }

        await updateFinanza(docId, fd);

        // 3. Subir el resto de archivos en cola
        for (let i = 1; i < queued.length; i++) {
          const fileFd = new FormData();
          fileFd.append('archivo', queued[i].fileObj);
          fileFd.append('tipo_doc', queued[i].tipo_doc);
          await addFinanzaArchivo(docId, fileFd);
        }

        showToast('success', estado === 'published' ? 'Cuenta bancaria publicada correctamente.' : 'Borrador de cuenta bancaria actualizado.');
      } else {
        // Modo agregar
        const fd = new FormData();
        fd.append('tipo_cuenta_id', form.tipo_cuenta_id);
        fd.append('banco', form.banco);
        fd.append('numero_cuenta', form.numero_cuenta);
        fd.append('clabe', form.clabe);
        fd.append('correo_asociado', form.correo_asociado);
        fd.append('telefono_asociado', form.telefono_asociado);
        fd.append('usuario_movil', form.usuario_movil);
        fd.append('contrasena_movil', form.contrasena_movil);
        fd.append('usuario_pc', form.usuario_pc);
        fd.append('contrasena_pc', form.contrasena_pc);
        fd.append('tarjeta_debito_num', form.tarjeta_debito_num);
        fd.append('tarjeta_debito_vence', form.tarjeta_debito_vence);
        fd.append('tarjeta_credito_num', form.tarjeta_credito_num);
        fd.append('tarjeta_credito_vence', form.tarjeta_credito_vence);
        fd.append('beneficiarios', JSON.stringify(beneficiarios));
        fd.append('inversiones', JSON.stringify(inversiones));
        fd.append('estado_documento', targetState);

        const queued = filesState.filter(f => f.fileObj);
        if (queued.length > 0) {
          fd.append('archivo', queued[0].fileObj);
          fd.append('tipo_doc_archivo', queued[0].tipo_doc);
        }

        const res = await addFinanza(fd);
        const newDocId = res.documento_id;

        // Subir los archivos restantes
        for (let i = 1; i < queued.length; i++) {
          const fileFd = new FormData();
          fileFd.append('archivo', queued[i].fileObj);
          fileFd.append('tipo_doc', queued[i].tipo_doc);
          await addFinanzaArchivo(newDocId, fileFd);
        }

        showToast('success', estado === 'published' ? 'Cuenta bancaria publicada correctamente.' : 'Borrador de cuenta bancaria guardado.');
      }

      setIsFinFormOpen(false);
      fetchDocumentos();
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.error || 'Ocurrió un error al guardar la cuenta bancaria.';
      showToast('error', errMsg);
    } finally {
      setLoading(false);
    }
  };

  /* ── Identidad: eliminar expediente completo con confirmación visual ── */
  const handleDeleteExpediente = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Eliminar Expediente de Identidad',
      message: '¿Estás completamente seguro de que deseas eliminar tu expediente de identidad? Esta acción es irreversible.',
      onConfirm: async () => {
        try {
          setLoading(true);
          for (const doc of documentos) {
            await deleteIdentidad(doc.id);
          }
          showToast('success', 'Expediente de identidad eliminado por completo.');
          fetchDocumentos();
        } catch (err) {
          showToast('error', 'Ocurrió un error al eliminar el expediente.');
        } finally {
          setLoading(false);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  /* ── Eliminar registro genérico con confirmación visual ── */
  const handleDeleteRegistro = (id) => {
    setConfirmModal({
      isOpen: true,
      title: 'Confirmar Eliminación',
      message: '¿Estás seguro de que deseas eliminar este registro? Esta acción no se puede deshacer.',
      onConfirm: async () => {
        try {
          setLoading(true);
          switch (activeTab) {
            case 'Finanzas':     await deleteFinanza(id);      break;
            case 'Patrimonio':   await deleteBien(id);         break;
            case 'Fiscal':       await deleteFiscal(id);       break;
            case 'Informativos': await deleteInformativo(id);  break;
            case 'Proteccion':   await deletePrevision(id);    break;
            case 'Testamento':   await deleteTestamento(id);   break;
            default: break;
          }
          showToast('success', 'Registro eliminado correctamente.');
          fetchDocumentos();
        } catch (err) {
          console.error('Error al eliminar registro:', err);
          showToast('error', 'Ocurrió un error al eliminar el registro.');
        } finally {
          setLoading(false);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };


  /* ── Logout ── */
  const handleLogout = async () => {
    await logoutUser();
    showToast('success', 'Sesión cerrada de forma segura.');
    navigate('/login');
  };

  /* ── Filtrar documentos por búsqueda ── */
  const documentosFiltrados = documentos.filter(doc => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const nombre = getNombreRegistro(doc, activeTab).toLowerCase();
    return nombre.includes(term);
  });

  const isExpedientePublicado =
    documentos.length > 0 &&
    documentos.every(doc => doc.publicado === true || doc.publicado === 'true' || doc.estado_documento === 'publicado');

  const handleVerFinanza = async (id) => {
    try {
      setLoading(true);
      const detail = await getFinanzaDetail(id);
      setFinDetalleCuenta(detail);
      setIsFinConsultaOpen(true);
    } catch (err) {
      console.error(err);
      showToast('error', 'Ocurrió un error al obtener el detalle de la cuenta bancaria.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditarFinanza = async (id) => {
    try {
      setLoading(true);
      const detail = await getFinanzaDetail(id);
      setFinTargetCuenta(detail);
      setFinFormMode('edit');
      setIsFinFormOpen(true);
    } catch (err) {
      console.error(err);
      showToast('error', 'Ocurrió un error al obtener el detalle de la cuenta bancaria.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Botón "Agregar" según pestaña ── */
  const handleAgregar = () => {
    if (activeTab === 'Identidad') {
      if (tieneExpediente) return; // Salvaguarda extra por si acaso
      setFormMode('add');
      setIsFormOpen(true);
    } else if (activeTab === 'Finanzas') {
      setFinFormMode('add');
      setFinTargetCuenta(null);
      setIsFinFormOpen(true);
    } else {
      setIsVaultOpen(true);
    }
  };

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} />

      <div className="documentos-main-content">

        {/* HEADER SUPERIOR */}
        <header className="doc-header">
          <h1>Documentos</h1>
          <div className="header-actions">
            <button className="notification-btn">
              <Bell size={20} />
              <span className="notification-badge"></span>
            </button>
            <div className="topbar-avatar" onClick={() => navigate('/perfil')}>
              <User size={20} />
            </div>
          </div>
        </header>

        {/* CONTENEDOR PRINCIPAL */}
        <main className="doc-main-panel">
          <div className="doc-card">

            {/* BUSCADOR Y BOTÓN AGREGAR */}
            <div className="doc-toolbar">
              <div className="search-input-wrapper">
                <Search size={18} className="search-icon" />
                <input
                  type="text"
                  placeholder="Buscar"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>

              {/* Botón dinámico bloqueable si ya existe un expediente cargado */}
              <button
                onClick={handleAgregar}
                className={`upload-global-btn ${tieneExpediente ? 'disabled-btn' : ''}`}
                disabled={tieneExpediente}
                style={tieneExpediente ? { opacity: 0.5, cursor: 'not-allowed', backgroundColor: '#94a3b8' } : {}}
              >
                {activeTab === 'Identidad'
                  ? <><Upload size={16} /> Subir documento</>
                  : <><Plus size={16} /> Agregar</>
                }
              </button>
            </div>

            {/* SUBMENÚ DE CATEGORÍAS */}
            <div className="tabs-container">
              {categorias.map(cat => {
                const isActive = activeTab === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveTab(cat.id)}
                    className={`tab-btn ${isActive ? 'active' : ''}`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* TABLA */}
            <div className="table-wrapper">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Nombre del Documento</th>
                    <th>Categoría</th>
                    <th>Estado</th>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>
                        Cargando...
                      </td>
                    </tr>
                  ) : activeTab === 'Identidad' && documentos.length > 0 ? (
                    <tr className="doc-row">
                      <td className="doc-name">Expediente de Identidad</td>
                      <td className="doc-category">Identidad</td>
                      <td>
                        <span className={`status-badge ${isExpedientePublicado ? 'published' : 'draft'}`}>
                          {isExpedientePublicado ? 'Publicado' : 'Borrador'}
                        </span>
                      </td>
                      <td>
                        <div className="actions-wrapper">
                          <button
                            onClick={() => { setFormMode('edit'); setIsFormOpen(true); }}
                            className="action-btn"
                            title="Editar"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button onClick={() => setIsConsultaOpen(true)} className="action-btn" title="Ver Expediente">
                            <Eye size={16} />
                          </button>
                          <button onClick={handleDeleteExpediente} className="action-btn delete" title="Eliminar Expediente Completo">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : activeTab !== 'Identidad' && documentosFiltrados.length > 0 ? (
                    documentosFiltrados.map((doc, idx) => (
                      <tr key={doc.id || idx} className="doc-row">
                        <td className="doc-name">{getNombreRegistro(doc, activeTab)}</td>
                        <td className="doc-category">{categorias.find(c => c.id === activeTab)?.label || activeTab}</td>
                        <td>
                          <span className={`status-badge ${getEstadoBadge(doc)}`}>
                            {getEstadoLabel(doc)}
                          </span>
                        </td>
                        <td>
                          <div className="actions-wrapper">
                            {activeTab === 'Finanzas' && (
                              <>
                                <button className="action-btn" title="Editar" onClick={() => handleEditarFinanza(doc.id)}>
                                  <Edit3 size={16} />
                                </button>
                                <button className="action-btn" title="Ver Detalle" onClick={() => handleVerFinanza(doc.id)}>
                                  <Eye size={16} />
                                </button>
                              </>
                            )}
                            <button className="action-btn delete" title="Eliminar" onClick={() => handleDeleteRegistro(doc.id)}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', padding: '48px', color: '#94a3b8' }}>
                        No se encontraron registros de {categorias.find(c => c.id === activeTab)?.label || activeTab}.
                        {activeTab === 'Identidad' && ' Haz clic en "Subir documento" para iniciar.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINACIÓN */}
            <div className="pagination-container">
              <button className="pagination-arrow">
                <ChevronLeft size={18} />
              </button>
              <button className="page-btn active">1</button>
              <button className="pagination-arrow">
                <ChevronRight size={18} />
              </button>
            </div>

          </div>
        </main>

        {/* MODALES CONFIGURADOS CON MANEJADORES DE VISTA PREVIA INTERNA */}
        <IdentidadConsultaModal
          isOpen={isConsultaOpen}
          onClose={() => setIsConsultaOpen(false)}
          documentos={documentos}
          onPreviewCustom={handleOpenInternalPreview} // <-- Envía el interceptor
          onEdit={() => {
            setIsConsultaOpen(false);
            setFormMode('edit');
            setIsFormOpen(true);
          }}
        />

        <IdentidadFormModal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          documentosIniciales={formMode === 'edit' ? documentos : []}
          onSave={handleSaveExpediente}
          onPreviewCustom={handleOpenInternalPreview} // <-- Envía el interceptor al modo edición
        />

        <VaultFormModal
          isOpen={isVaultOpen}
          onClose={() => setIsVaultOpen(false)}
          categoria={activeTab}
          documentosExistentes={documentos}
          onSaved={() => {
            showToast('success', 'Registro guardado correctamente.');
            fetchDocumentos();
          }}
        />

        {/* VISOR SUB-MODAL GENÉRICO EMBEBIDO */}
        <FilePreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          fileData={previewData}
        />

        {/* MODALES DE FINANZAS */}
        <FinanzasFormModal
          isOpen={isFinFormOpen}
          onClose={() => setIsFinFormOpen(false)}
          cuentaInicial={finTargetCuenta}
          onSave={handleSaveFinanzas}
          onPreviewCustom={handleOpenInternalPreview}
        />

        <FinanzasConsultaModal
          isOpen={isFinConsultaOpen}
          onClose={() => setIsFinConsultaOpen(false)}
          cuentaDetalle={finDetalleCuenta}
          onPreviewCustom={handleOpenInternalPreview}
        />

        {/* MODAL DE CONFIRMACIÓN ESTILIZADO */}
        {confirmModal.isOpen && (
          <div className="fin-c-overlay" style={{ zIndex: 1200 }}>
            <div className="fin-c-container" style={{ width: '420px', padding: '24px', gap: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
                  {confirmModal.title}
                </h3>
                <button
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#94a3b8' }}
                >
                  <X size={18} />
                </button>
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
                {confirmModal.message}
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  className="fin-btn-draft"
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                >
                  Cancelar
                </button>
                <button
                  className="fin-btn-publish"
                  onClick={confirmModal.onConfirm}
                  style={{ padding: '8px 16px', fontSize: '0.85rem', backgroundColor: '#ef4444' }}
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        )}


      </div>
    </div>
  );
};

export default DocumentosPage;