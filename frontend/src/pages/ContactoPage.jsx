import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import contactoService from '../services/contactos.services';
import FormContactoModal from '../components/contactos/FormContactoModal';
import DetalleContactoModal from '../components/contactos/DetalleContactoModal';
import Sidebar from '../components/navigation/Sidebar';
import { Search, Edit2, Trash2, RefreshCw, Eye, User, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import '../css/contactos.css';

const ContactoPage = () => {
  const { usuario, logoutUser } = useAuth() || {};
  const { showToast } = useToast();
  const navigate = useNavigate();
  
  const [contactos, setContactos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Estados de Modales
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [contactoSeleccionado, setContactoSeleccionado] = useState(null);

  const obtenerContactos = async () => {
    try {
      setCargando(true);
      const data = await contactoService.listar();
      setContactos(data);
    } catch (error) {
      showToast('error', 'No se pudieron cargar los contactos.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    obtenerContactos();
  }, []);

  const handleOpenCrear = () => {
    setContactoSeleccionado(null);
    setIsFormOpen(true);
  };

  const handleOpenEditar = (contacto) => {
    setContactoSeleccionado(contacto);
    setIsFormOpen(true);
  };

  const handleOpenConsultar = (contacto) => {
    setContactoSeleccionado(contacto);
    setIsDetailOpen(true);
  };

  const handleGuardarContacto = async (formData) => {
    if (contactoSeleccionado) {
      // Editar
      const respuesta = await contactoService.actualizar(contactoSeleccionado.id, formData);
      showToast('success', 'Contacto actualizado.');
      setContactos(prev => prev.map(c => c.id === contactoSeleccionado.id ? { ...c, ...formData } : c));
    } else {
      // Crear nuevo
      const respuesta = await contactoService.crear(formData);
      showToast('success', 'Contacto agregado.');
      setContactos(prev => [{ ...formData, id: respuesta.contactoId }, ...prev]);
    }
  };

  const handleEliminarContacto = async (id, nombre) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar a ${nombre}?`)) {
      try {
        await contactoService.eliminar(id);
        showToast('success', 'Contacto eliminado.');
        setContactos(prev => prev.filter(c => c.id !== id));
      } catch (error) {
        showToast('error', 'No se pudo eliminar.');
      }
    }
  };

  const contactosFiltrados = contactos.filter(c =>
    c.nombre_contacto?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.correo_contacto1?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} />
      <div className="documentos-main-content">
        <header className="doc-header">
          <h1>Contactos</h1>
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
          <div className="doc-card">
            
            <div className="doc-toolbar">
              <div className="search-input-wrapper">
                <Search className="search-icon" size={18} />
                <input 
                  type="text" 
                  placeholder="Buscar" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>
              <button className="gestionar-acceso-btn">Gestionar acceso</button>
              <button className="upload-global-btn" onClick={handleOpenCrear}>
                ＋ Añadir contacto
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
                    <th style={{ width: '20%' }}>Correo Electrónico</th>
                    <th style={{ width: '20%' }}>Teléfono</th>
                    <th style={{ width: '20%' }}>CURP / RFC</th>
                    <th style={{ width: '15%', textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {contactosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="table-empty">No se encontraron contactos.</td>
                    </tr>
                  ) : (
                    contactosFiltrados.map((c, idx) => (
                      <tr key={c.id || idx} className="doc-row">
                        <td>
                          <div className="contact-profile-cell">
                            
                            {/* Nombre y teléfono apilados */}
                            <div className="contact-details">
                              <span className="contact-main-name">{c.nombre_contacto}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="parentesco-cell-text">{c.telefono_contacto || 'Sin correo registrado'}</span>
                        </td>
                        <td>
                          <span className="parentesco-cell-text">{c.correo_contacto1 || 'Sin correo registrado'}</span>
                        </td>
                        <td>
                          <span className="parentesco-cell-text monospace-font">
                            {c.curp_rfc || 'No registrado'}
                          </span>
                        </td>
                        <td>
                          <div className="actions-wrapper">
                            <button className="action-btn" onClick={() => handleOpenConsultar(c)} title="Consultar">
                              <Eye size={18} />
                            </button>
                            <button className="action-btn" onClick={() => handleOpenEditar(c)} title="Editar">
                              <Edit2 size={18} />
                            </button>
                            <button 
                              className="action-btn delete" 
                              onClick={() => handleEliminarContacto(c.id, c.nombre_contacto)}
                              title="Eliminar"
                            >
                              <Trash2 size={18} />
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

      {/* Modales Modularizados */}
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