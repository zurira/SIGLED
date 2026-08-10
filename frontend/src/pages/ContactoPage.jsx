import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import contactoService from '../services/contactos.services';
import FormContactoModal from '../components/contactos/FormContactoModal';
import DetalleContactoModal from '../components/contactos/DetalleContactoModal';
import Sidebar from '../components/navigation/Sidebar';
import NotificacionesBell from '../components/common/NotificacionesBell';
import { Search, Edit2, Trash2, RefreshCw, Eye, User, KeySquare, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import '../css/contactos.css';

const ContactoPage = () => {
  const { logoutUser }  = useAuth() || {};
  const { showToast }   = useToast();
  const navigate        = useNavigate();

  const [contactos,            setContactos]            = useState([]);
  const [cargando,             setCargando]             = useState(true);
  const [searchTerm,           setSearchTerm]           = useState('');
  const [isFormOpen,           setIsFormOpen]           = useState(false);
  const [isDetailOpen,         setIsDetailOpen]         = useState(false);
  const [contactoSeleccionado, setContactoSeleccionado] = useState(null);
  const [sidebarOpen,          setSidebarOpen]          = useState(false);

  const obtenerContactos = async () => {
    try {
      setCargando(true);
      setContactos(await contactoService.listar());
    } catch {
      showToast('error', 'No se pudieron cargar los contactos.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { obtenerContactos(); }, []);

  const handleOpenCrear     = ()          => { setContactoSeleccionado(null);      setIsFormOpen(true); };
  const handleOpenEditar    = (contacto)  => { setContactoSeleccionado(contacto);  setIsFormOpen(true); };
  const handleOpenConsultar = (contacto)  => { setContactoSeleccionado(contacto);  setIsDetailOpen(true); };

  const handleGuardarContacto = async (formData) => {
    if (contactoSeleccionado) {
      await contactoService.actualizar(contactoSeleccionado.id, formData);
      showToast('success', 'Contacto actualizado.');
      setContactos(prev => prev.map(c => c.id === contactoSeleccionado.id ? { ...c, ...formData } : c));
    } else {
      const res = await contactoService.crear(formData);
      showToast('success', 'Contacto agregado.');
      setContactos(prev => [{ ...formData, id: res.contactoId }, ...prev]);
    }
  };

  const handleEliminarContacto = async (id, nombre) => {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar a ${nombre}?`)) return;
    try {
      await contactoService.eliminar(id);
      showToast('success', 'Contacto eliminado.');
      setContactos(prev => prev.filter(c => c.id !== id));
    } catch {
      showToast('error', 'No se pudo eliminar.');
    }
  };

  const contactosFiltrados = contactos.filter(c =>
    c.nombre_contacto?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.correo_contacto1?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleLogout = () => { logoutUser(); navigate('/login'); };

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="documentos-main-content">
        <header className="doc-header">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <Menu size={22} />
            </button>
            <h1>Contactos</h1>
          </div>
          <div className="header-actions">
            <NotificacionesBell />
            <div
              className="topbar-avatar"
              onClick={() => navigate('/perfil')}
              title="Ver Perfil"
              style={{ cursor: 'pointer' }}
            >
              <User size={20} />
            </div>
          </div>
        </header>

        <main className="doc-main-panel">
          <div className="doc-card">

            <div className="doc-toolbar">
              <div className="search-input-wrapper">
                <Search className="search-icon" size={18} />
                <input
                  type="text"
                  placeholder="Buscar"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>

              <button
                className="gestionar-acceso-btn"
                onClick={() => navigate('/matriz-permisos')}
                title="Configurar matriz de permisos"
              >
                <KeySquare size={16} />
                Matriz de Permisos
              </button>

              <button className="upload-global-btn" onClick={handleOpenCrear}>
                + Añadir contacto
              </button>
            </div>

            <div className="table-wrapper">
              {cargando ? (
                <div className="table-loading">
                  <RefreshCw className="animate-spin" size={18} /> Cargando...
                </div>
              ) : (
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th style={{ width: '25%' }}>Nombre</th>
                      <th style={{ width: '20%' }}>Teléfono</th>
                      <th style={{ width: '20%' }}>Correo Electrónico</th>
                      <th style={{ width: '20%' }}>CURP / RFC</th>
                      <th style={{ width: '15%', textAlign: 'right' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contactosFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="table-empty">No se encontraron contactos.</td>
                      </tr>
                    ) : (
                      contactosFiltrados.map((c) => (
                        <tr key={c.id} className="doc-row">
                          <td>
                            <div className="contact-details">
                              <span className="contact-main-name">{c.nombre_contacto}</span>
                            </div>
                          </td>
                          <td>
                            <span className="parentesco-cell-text">
                              {c.telefono_contacto || '—'}
                            </span>
                          </td>
                          <td>
                            <span className="parentesco-cell-text">
                              {c.correo_contacto1 || '—'}
                            </span>
                          </td>
                          <td>
                            <span className="parentesco-cell-text monospace-font">
                              {c.curp_rfc || '—'}
                            </span>
                          </td>
                          <td>
                            <div className="actions-wrapper">
                              <button className="action-btn" onClick={() => handleOpenConsultar(c)} title="Consultar">
                                <Eye size={16} />
                              </button>
                              <button className="action-btn" onClick={() => handleOpenEditar(c)} title="Editar">
                                <Edit2 size={16} />
                              </button>
                              <button
                                className="action-btn delete"
                                onClick={() => handleEliminarContacto(c.id, c.nombre_contacto)}
                                title="Eliminar"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>

          </div>
        </main>
      </div>

      <FormContactoModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={handleGuardarContacto}
        contactoParaEditar={contactoSeleccionado}
      />

      <DetalleContactoModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        contacto={contactoSeleccionado}
      />
    </div>
  );
};

export default ContactoPage;
