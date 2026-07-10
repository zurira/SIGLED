import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import contactoService from '../services/contactos.services.js'; // Asegurando extensión por Vite
import { Search, Shield, Mail, MoreVertical, Edit2, Trash2, Eye, RefreshCw, X } from 'lucide-react';
import '../css/contactos.css';

const ContactosPage = () => {
  const { usuario } = useAuth() || {};
  const { showToast } = useToast();
  
  // Estados principales
  const [contactos, setContactos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [enviando, setEnviando] = useState(false);

  // Estado del Formulario para Nuevo Contacto
  const [formData, setFormData] = useState({
    nombre_contacto: '',
    correo_contacto1: '',
    telefono_contacto: '',
    curp_rfc: '',
    parentesco: '',
    es_guardian: false
  });

  // 1. Cargar contactos reales desde tu backend
  const obtenerContactos = async () => {
    try {
      setCargando(true);
      const data = await contactoService.listar();
      setContactos(data);
    } catch (error) {
      const msg = error.response?.data?.message || 'No se pudieron cargar los contactos.';
      showToast('error', msg);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    obtenerContactos();
  }, []);

  // Cerrar menús contextuales al hacer clic fuera
  useEffect(() => {
    const closeDropdowns = () => setActiveDropdown(null);
    window.addEventListener('click', closeDropdowns);
    return () => window.removeEventListener('click', closeDropdowns);
  }, []);

  const toggleDropdown = (e, id) => {
    e.stopPropagation();
    setActiveDropdown(activeDropdown === id ? null : id);
  };

  // 2. Manejar cambios en los inputs del formulario
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // 3. Enviar Formulario al Backend (Crear Contacto)
  const handleAgregarContacto = async (e) => {
    e.preventDefault();

    // Validaciones básicas preventivas antes de golpear la API
    if (!formData.nombre_contacto.trim() || !formData.correo_contacto1.trim()) {
      return showToast('error', 'El nombre y el correo electrónico son obligatorios.');
    }

    try {
      setEnviando(true);
      // Mandamos los datos limpios a tu servicio de Axios
      const nuevoContacto = await contactoService.crear(formData);
      
      showToast('success', 'Contacto agregado exitosamente al directorio seguro.');
      
      // Concatenamos el nuevo registro al estado para que aparezca en la tabla de inmediato
      setContactos(prev => [nuevoContacto, ...prev]);
      
      // Reseteamos el formulario y cerramos la ventana modal
      setFormData({
        nombre_contacto: '',
        correo_contacto1: '',
        telefono_contacto: '',
        curp_rfc: '',
        parentesco: '',
        es_guardian: false
      });
      setShowModal(false);
    } catch (error) {
      const msg = error.response?.data?.message || 'Ocurrió un error al guardar el contacto.';
      showToast('error', msg);
    } finally {
      setEnviando(false);
    }
  };

  // 4. Función funcional para Eliminar un Contacto
  const handleEliminarContacto = async (id, nombre) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar a ${nombre} de tus contactos de confianza?`)) {
      try {
        await contactoService.eliminar(id);
        showToast('success', 'Contacto eliminado de forma segura.');
        setContactos(prev => prev.filter(c => c.id !== id));
      } catch (error) {
        const msg = error.response?.data?.message || 'No se pudo eliminar el contacto.';
        showToast('error', msg);
      }
    }
  };

  // 5. Filtrado reactivo en la barra de búsqueda
  const contactosFiltrados = contactos.filter(c =>
    c.nombre_contacto?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.correo_contacto1?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="contactos-page-container">
      <div className="contactos-header">
        <h2 className="figma-page-title">Directorio de contactos</h2>
        <p className="figma-page-subtitle">Gestiona las personas de confianza que tendrán acceso o recibirán tus legados seguros.</p>
      </div>

      <div className="contactos-action-bar">
        <div className="search-input-wrapper">
          <Search className="search-lucide-icon" size={18} />
          <input 
            type="text" 
            placeholder="Buscar contacto..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="figma-search-input"
          />
        </div>
        <button className="figma-btn-primary" onClick={() => setShowModal(true)}>
          <span className="btn-icon-plus">＋</span> Nuevo contacto
        </button>
      </div>

      <div className="contactos-table-wrapper">
        {cargando ? (
          <div className="empty-table-state" style={{ display: 'flex', gap: '8px', justifyContent: 'center', alignItems: 'center' }}>
            <RefreshCw className="animate-spin" size={18} /> Cargando directorio seguro...
          </div>
        ) : (
          <table className="contactos-table">
            <thead>
              <tr>
                <th>Nombre completo</th>
                <th>Parentesco</th>
                <th>Tipo de contacto</th>
                <th>Estado de cuenta</th>
                <th className="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {contactosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="5" className="empty-table-state">No se encontraron contactos en tu directorio.</td>
                </tr>
              ) : (
                contactosFiltrados.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="contact-info-cell">
                        <div className="contact-avatar">
                          {c.nombre_contacto ? c.nombre_contacto.charAt(0).toUpperCase() : 'C'}
                        </div>
                        <div>
                          <div className="contact-name">{c.nombre_contacto}</div>
                          <div className="contact-sub text-muted"><Mail size={12} /> {c.correo_contacto1}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="parentesco-text">{c.parentesco || 'No especificado'}</span>
                    </td>
                    <td>
                      {c.es_guardian ? (
                        <span className="contact-badge badge-guardian">
                          <Shield size={12} /> Guardián (Acceso)
                        </span>
                      ) : (
                        <span className="contact-badge badge-notif">
                          Solo Notificación
                        </span>
                      )}
                    </td>
                    <td>
                      {c.usuario_registrado_id ? (
                        <span className="status-pill pill-verified">Cuenta Verificada</span>
                      ) : (
                        <span className="status-pill pill-pending">Invitación Pendiente</span>
                      )}
                    </td>
                    <td className="text-center">
                      <div className="actions-dropdown-container">
                        <button className="btn-icon-actions" onClick={(e) => toggleDropdown(e, c.id)}>
                          <MoreVertical size={16} />
                        </button>
                        
                        {activeDropdown === c.id && (
                          <div className="actions-dropdown-menu">
                            <button className="dropdown-item"><Eye size={14} /> Consultar</button>
                            <button className="dropdown-item"><Edit2 size={14} /> Editar</button>
                            <button 
                              className="dropdown-item text-danger"
                              onClick={() => handleEliminarContacto(c.id, c.nombre_contacto)}
                            >
                              <Trash2 size={14} /> Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* ==================== INTERFAZ DEL MODAL (NUEVO CONTACTO) ==================== */}
      {showModal && (
        <div className="modal-backdrop fade-in">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Registrar Contacto de Confianza</h3>
              <button className="modal-close-btn" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleAgregarContacto} className="modal-form">
              <div className="form-group">
                <label>Nombre Completo *</label>
                <input 
                  type="text" 
                  name="nombre_contacto"
                  value={formData.nombre_contacto}
                  onChange={handleInputChange}
                  placeholder="Ej. María Carmen Pérez" 
                  required
                />
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label>Correo Electrónico *</label>
                  <input 
                    type="email" 
                    name="correo_contacto1"
                    value={formData.correo_contacto1}
                    onChange={handleInputChange}
                    placeholder="correo@ejemplo.com" 
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Teléfono Movil</label>
                  <input 
                    type="tel" 
                    name="telefono_contacto"
                    value={formData.telefono_contacto}
                    onChange={handleInputChange}
                    placeholder="5512345678" 
                  />
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label>Parentesco / Relación</label>
                  <input 
                    type="text" 
                    name="parentesco"
                    value={formData.parentesco}
                    onChange={handleInputChange}
                    placeholder="Ej. Hermana, Esposo, Abogado" 
                  />
                </div>
                <div className="form-group">
                  <label>CURP o Identificación (Opcional)</label>
                  <input 
                    type="text" 
                    name="curp_rfc"
                    value={formData.curp_rfc}
                    onChange={handleInputChange}
                    placeholder="Clave de identidad" 
                  />
                </div>
              </div>

              <div className="form-checkbox-group">
                <label className="checkbox-container">
                  <input 
                    type="checkbox" 
                    name="es_guardian"
                    checked={formData.es_guardian}
                    onChange={handleInputChange}
                  />
                  <span className="checkbox-checkmark"></span>
                  <div className="checkbox-label-text">
                    <strong>Asignar como Contacto Guardián</strong>
                    <p>Esta persona tendrá autorización regulada para solicitar acceso a tus legados en caso de imprevistos.</p>
                  </div>
                </label>
              </div>

              <div className="modal-footer-actions">
                <button 
                  type="button" 
                  className="figma-btn-secondary" 
                  onClick={() => setShowModal(false)}
                  disabled={enviando}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="figma-btn-primary" 
                  disabled={enviando}
                >
                  {enviando ? 'Guardando...' : 'Guardar Contacto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactosPage;