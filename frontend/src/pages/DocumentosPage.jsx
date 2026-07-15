import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/navigation/Sidebar';
import IdentidadFormModal from '../components/documentos/IdentidadFormModal';
import IdentidadConsultaModal from '../components/documentos/IdentidadConsultaModal';
import VaultFormModal from '../components/documentos/VaultFormModal';
import { Search, Upload, Edit3, Eye, Trash2, ChevronLeft, ChevronRight, Bell, User, Plus } from 'lucide-react';
import {
  getIdentidad,
  addIdentidad,
  updateIdentidad,
  deleteIdentidad,
  getFinanzas,
  deleteFinanza,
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

/* ═══════════════════════════════════════════════════════════
   COMPONENTE PRINCIPAL
═══════════════════════════════════════════════════════════ */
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

  // Generic vault modal
  const [isVaultOpen, setIsVaultOpen] = useState(false);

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

      // Normalizar respuesta (puede ser array, { data: [] } o { documentos: [] })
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
          await addIdentidad(fd);
        } else {
          const fd = new FormData();
          fd.append('estado_documento', targetState);
          if (String(doc.tipo_documento_id) === '2') {
            fd.append('curp_texto', curpTexto || '');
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

  /* ── Identidad: eliminar expediente completo ── */
  const handleDeleteExpediente = async () => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar por completo tu expediente de identidad? Esta acción no se puede deshacer.')) return;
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
    }
  };

  /* ── Eliminar registro genérico ── */
  const handleDeleteRegistro = async (id) => {
    if (!window.confirm('¿Eliminar este registro? Esta acción no se puede deshacer.')) return;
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
    }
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

  /* ── Botón "Agregar" según pestaña ── */
  const handleAgregar = () => {
    if (activeTab === 'Identidad') {
      setFormMode('add');
      setIsFormOpen(true);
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

              <button
                onClick={handleAgregar}
                className="upload-global-btn"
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
                    // Identidad: fila única representativa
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
                    // Otras categorías: una fila por registro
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
                            <button className="action-btn" title="Eliminar" onClick={() => handleDeleteRegistro(doc.id)}>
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

        {/* MODALES */}
        <IdentidadConsultaModal
          isOpen={isConsultaOpen}
          onClose={() => setIsConsultaOpen(false)}
          documentos={documentos}
          onEdit={() => {
            setIsConsultaOpen(false);
            setIsFormOpen(true);
          }}
        />

        <IdentidadFormModal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          documentosIniciales={formMode === 'edit' ? documentos : []}
          documentosExistentes={documentos}
          onSave={handleSaveExpediente}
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

      </div>
    </div>
  );
};

export default DocumentosPage;