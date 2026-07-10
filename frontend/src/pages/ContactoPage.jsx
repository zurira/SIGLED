import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Search, Plus, Shield, Mail, Phone, MoreVertical, Edit2, Trash2, Eye } from 'lucide-react';
import '../css/contactos.css';

const ContactosPage = () => {
  const { usuario } = useAuth() || {};
  const { showToast } = useToast();
  
  const [contactos, setContactos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeDropdown, setActiveDropdown] = useState(null);

  // Datos mockeados de prueba para ver el diseño estilo Figma
  useEffect(() => {
    const mockContactos = [
      {
        id: 1,
        nombre_contacto: "María Fernanda Pérez",
        correo_contacto1: "maria.perez@example.com",
        telefono_contacto: "555-123-4567",
        curp_rfc: "PERM950714HDFRRN01",
        parentesco: "Esposa",
        es_guardian: true,
        usuario_registrado_id: 102
      },
      {
        id: 2,
        nombre_contacto: "Juan Carlos Mendoza",
        correo_contacto1: "juan.mendoza@example.com",
        telefono_contacto: "555-987-6543",
        curp_rfc: "MENJ880312HDFRRS02",
        parentesco: "Hermano",
        es_guardian: false,
        usuario_registrado_id: null
      }
    ];
    setContactos(mockContactos);
  }, []);

  useEffect(() => {
    const closeDropdowns = () => setActiveDropdown(null);
    window.addEventListener('click', closeDropdowns);
    return () => window.removeEventListener('click', closeDropdowns);
  }, []);

  const toggleDropdown = (e, id) => {
    e.stopPropagation();
    setActiveDropdown(activeDropdown === id ? null : id);
  };

  const contactosFiltrados = contactos.filter(c =>
    c.nombre_contacto.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.correo_contacto1.toLowerCase().includes(searchTerm.toLowerCase())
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
            placeholder="Buscar" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="figma-search-input"
          />
        </div>
        <button className="figma-btn-primary">
          <span className="btn-icon-plus">＋</span> Nuevo contacto
        </button>
      </div>

      <div className="contactos-table-wrapper">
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
                <td colSpan="5" className="empty-table-state">No se encontraron contactos en el directorio.</td>
              </tr>
            ) : (
              contactosFiltrados.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="contact-info-cell">
                      <div className="contact-avatar">
                        {c.nombre_contacto.charAt(0).toUpperCase()}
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
                          <button className="dropdown-item text-danger"><Trash2 size={14} /> Eliminar</button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ContactosPage;