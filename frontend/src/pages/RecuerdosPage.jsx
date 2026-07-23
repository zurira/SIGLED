import React, { useEffect, useState } from 'react';
import { useRecuerdos } from '../context/RecuerdosContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
// Iconos vectoriales que hacen match perfecto con tu Dashboard
import { Eye, Edit3, Trash2, AlertTriangle, X, Search, User, Bell } from 'lucide-react';
import Sidebar from '../components/navigation/Sidebar';
import { useNavigate } from 'react-router-dom';
import '../css/recuerdos.css';

const RecuerdosPage = () => {
  // Sincronizado con tu AuthContext: Usamos 'usuario' en vez de 'user'
  const { usuario, logoutUser } = useAuth() || {};
  const usuarioId = usuario?.id || usuario?.id_usuario;

  const { recuerdos = [], cargarRecuerdos, crearRecuerdo, actualizarRecuerdo, eliminarRecuerdo } = useRecuerdos();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Estados del modal principal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'view' | 'edit'
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({ id: null, titulo: '', descripcion: '', enlace: '', estado: 'borrador' });

  // Estados para el nuevo modal de eliminación estilizado
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [recuerdoToDelete, setRecuerdoToDelete] = useState(null);

  // Carga inicial de datos vinculada al ID del usuario real
  useEffect(() => {
    if (usuarioId && cargarRecuerdos) {
      cargarRecuerdos(usuarioId);
    }
  }, [usuarioId, cargarRecuerdos]);

  const openModal = (mode, recuerdo = null) => {
    setModalMode(mode);
    if (recuerdo) {
      setFormData({
        id: recuerdo.id,
        titulo: recuerdo.titulo || '',
        descripcion: recuerdo.mensaje_cifrado || recuerdo.descripcion || recuerdo.mensaje || '',
        enlace: recuerdo.enlace || '',
        estado: recuerdo.estado || 'borrador'
      });
    } else {
      setFormData({ id: null, titulo: '', descripcion: '', enlace: '', estado: 'borrador' });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (estadoPublicacion) => {
    if (!formData.titulo.trim()) {
      showToast('error', 'El título es obligatorio');
      return;
    }
    if (!formData.descripcion.trim()) {
      showToast('error', 'El mensaje es obligatorio');
      return;
    }

    try {
      const payload = {
        titulo: formData.titulo.trim(),
        mensaje_cifrado: formData.descripcion.trim(),
        enlace: formData.enlace.trim() || null,
        estado: estadoPublicacion,
        usuario_id: usuarioId
      };

      if (modalMode === 'create') {
        await crearRecuerdo(payload);
        showToast('success', 'Recuerdo guardado correctamente');
      } else {
        await actualizarRecuerdo(formData.id, payload);
        showToast('success', 'Recuerdo actualizado correctamente');
      }
      setModalOpen(false);
    } catch (error) {
      console.error("Error al procesar la petición:", error);
      const mensajeError = error.response?.data?.error || 'Ocurrió un error al procesar el recuerdo';
      showToast('error', mensajeError);
    }
  };

  // Manejadores de eliminación usando el nuevo modal interactivo
  const handleDeleteClick = (e, recuerdo) => {
    e.stopPropagation();
    setRecuerdoToDelete(recuerdo);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!recuerdoToDelete) return;
    try {
      await eliminarRecuerdo(recuerdoToDelete.id, usuarioId);
      showToast('success', 'Recuerdo eliminado de forma segura');
      setDeleteConfirmOpen(false);
      setRecuerdoToDelete(null);
    } catch {
      showToast('error', 'Error al eliminar el recuerdo');
    }
  };

  const recuerdosFiltrados = recuerdos.filter(r =>
    r.titulo?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleLogout = () => {
    logoutUser && logoutUser();
    navigate('/login');
  };

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} />

      <div className="documentos-main-content">
        <header className="doc-header">
          <h1>Recuerdos</h1>
          <div className="header-actions">
            <button className="notification-btn">
              <Bell size={20} />
              <span className="notification-badge"></span>
            </button>
            <div className="topbar-avatar" onClick={() => navigate('/perfil')} title="Ver Perfil" style={{ cursor: 'pointer' }}>
              <User size={20} />
            </div>
          </div>
        </header>

        <main className="doc-main-panel">
          <div className="recuerdos-page-container" style={{ minHeight: 'auto', padding: '0', background: 'transparent' }}>

            {/* Barra de Acciones */}
            <div className="figma-action-bar">
              <div className="search-input-wrapper">
                <Search className="search-lucide-icon" size={18} />
                <input
                  type="text"
                  placeholder="Buscar"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="figma-search-input"
                />
              </div>
              <button className="figma-btn-primary" onClick={() => openModal('create')}>
                <span className="btn-icon-plus">＋</span> Nuevo recuerdo
              </button>
            </div>

            {/* Cuadrícula de Tarjetas */}
            <div className="figma-recuerdos-grid">
              {recuerdosFiltrados.length === 0 ? (
                <div className="empty-grid-state">No tienes recuerdos registrados todavía.</div>
              ) : (
                recuerdosFiltrados.map((r) => (
                  <div key={r.id} className="figma-card" onClick={() => openModal('view', r)}>
                    <div className="card-top-row">
                      <div className="card-type-icon-box">
                        <span className="type-icon">📄</span>
                      </div>
                      <span className={`figma-pill ${r.estado === 'publicado' ? 'pill-blue' : 'pill-grey'}`}>
                        {r.estado === 'publicado' ? 'Publicado' : 'Borrador'}
                      </span>
                    </div>

                    <h3 className="card-recuerdo-title">{r.titulo}</h3>
                    <p className="card-recuerdo-date">
                      {r.fecha_creacion ? new Date(r.fecha_creacion).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Hace un momento'}
                    </p>

                    {/* Acciones de la Tarjeta con Iconos Lucide */}
                    <div className="card-actions-footer">
                      <button className="card-action-btn" title="Editar" onClick={(e) => { e.stopPropagation(); openModal('edit', r); }}>
                        <Edit3 size={15} style={{ color: '#4b5563' }} />
                      </button>
                      <button className="card-action-btn" title="Consultar" onClick={(e) => { e.stopPropagation(); openModal('view', r); }}>
                        <Eye size={15} style={{ color: '#4b5563' }} />
                      </button>
                      <button className="card-action-btn btn-delete-red" title="Eliminar" onClick={(e) => handleDeleteClick(e, r)}>
                        <Trash2 size={15} style={{ color: '#ef4444' }} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      </div>

      {/* ═══ MODAL REUTILIZABLE PRINCIPAL ═══ */}
      {modalOpen && (
        <div className="figma-modal-overlay">
          <div className={`figma-modal-box ${modalMode === 'view' ? 'modal-view-mode' : 'modal-form-mode'}`}>

            <div className="figma-modal-header">
              <h3>{modalMode === 'view' ? 'Consulta de Recuerdo' : 'Cartas y legados'}</h3>
              <button className="figma-modal-close" onClick={() => setModalOpen(false)}><X size={18} /></button>
            </div>

            <div className="figma-modal-layout">
              {/* Columna Izquierda */}
              <div className="modal-main-column">
                <div className="figma-form-group">
                  <label>Título del recuerdo*</label>
                  {modalMode === 'view' ? (
                    <div className="view-text-bold">{formData.titulo}</div>
                  ) : (
                    <input
                      type="text"
                      placeholder="Ej. Historia de nuestro primer viaje"
                      value={formData.titulo}
                      onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                    />
                  )}
                </div>

                <div className="figma-form-group">
                  <label>{modalMode === 'view' ? 'Contenido Protegido' : 'Mensaje*'}</label>
                  {modalMode === 'view' ? (
                    <div className="view-text-box">{formData.descripcion}</div>
                  ) : (
                    <textarea
                      placeholder="Escribe aquí tu mensaje personal..."
                      rows="6"
                      value={formData.descripcion}
                      onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                    />
                  )}
                </div>

                <div className="figma-form-group">
                  <label>{modalMode === 'view' ? 'Enlace adjunto' : 'Enlace privado para tus destinatarios'}</label>
                  {modalMode === 'view' ? (
                    formData.enlace ? (
                      <div className="view-link-card">
                        <span className="link-icon">🔗</span>
                        <div>
                          <div className="link-url">{formData.enlace}</div>
                          <div className="link-meta">LINK • Seguro</div>
                        </div>
                      </div>
                    ) : <span className="no-link-text">Sin enlaces privados adjuntos.</span>
                  ) : (
                    <input
                      type="text"
                      placeholder="Pega aquí tu enlace ..."
                      value={formData.enlace}
                      onChange={(e) => setFormData({ ...formData, enlace: e.target.value })}
                    />
                  )}
                </div>
              </div>

              {/* Columna Derecha */}
              {modalMode !== 'view' && (
                <div className="modal-help-column">
                  <h4>AYUDA PARA INSERTAR ENLACES PRIVADOS</h4>
                  <p>Para compartir archivos o videos de manera segura con tus destinatarios, utiliza enlaces privados de plataformas como Google Drive o YouTube.</p>

                  <h4>VIDEOS</h4>
                  <p className="help-example">Ej. https://drive.google.com/...</p>
                </div>
              )}
            </div>

            {/* Acciones del Footer */}
            <div className="figma-modal-footer">
              {modalMode === 'view' ? (
                <button className="btn-figma-close-view" onClick={() => setModalOpen(false)}>Cerrar</button>
              ) : (
                <>
                  <button className="btn-figma-cancel" onClick={() => setModalOpen(false)}>Cancelar</button>
                  <div className="footer-save-actions">
                    <button className="btn-figma-draft" onClick={() => handleSubmit('borrador')}>Guardar como Borrador</button>
                    <button className="btn-figma-publish" onClick={() => handleSubmit('publicado')}>Publicar</button>
                  </div>
                </>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ═══ MODAL CONFIRMAR ELIMINACIÓN ESTILIZADO ═══ */}
      {deleteConfirmOpen && (
        <div className="figma-modal-overlay" style={{ zIndex: 1100 }}>
          <div className="figma-modal-box" style={{ maxWidth: '440px', padding: '24px', borderRadius: '12px' }}>

            <div className="figma-modal-header" style={{ marginBottom: '16px', borderBottom: 'none', padding: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ backgroundColor: '#fef2f2', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={20} style={{ color: '#ef4444' }} />
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#111827', margin: 0 }}>¿Eliminar recuerdo?</h3>
              </div>
              <button className="figma-modal-close" onClick={() => setDeleteConfirmOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <p style={{ color: '#4b5563', fontSize: '14px', lineHeight: '1.5', marginBottom: '20px', marginLeft: '40px' }}>
              Esta acción es permanente, se borrará de los servidores seguros y no se podrá deshacer.
            </p>

            {/* Advertencia dinámica si el recuerdo ya está publicado */}
            {recuerdoToDelete?.estado === 'publicado' && (
              <div style={{ color: '#b91c1c', fontSize: '13px', marginBottom: '20px', backgroundColor: '#fef2f2', padding: '10px 14px', borderRadius: '8px', border: '1px solid #fee2e2', display: 'flex', gap: '8px', marginLeft: '40px' }}>
                <span>⚠️</span>
                <span>Los recuerdos publicados requieren confirmación estricta para ser removidos de los legados activos.</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
              <button type="button" className="btn-figma-cancel" style={{ margin: 0, padding: '8px 16px' }} onClick={() => setDeleteConfirmOpen(false)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn-figma-publish"
                style={{ backgroundColor: '#ef4444', borderColor: '#ef4444', color: '#ffffff', padding: '8px 16px' }}
                onClick={confirmDelete}
              >
                Eliminar permanentemente
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default RecuerdosPage;