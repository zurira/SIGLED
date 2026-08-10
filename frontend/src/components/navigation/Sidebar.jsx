import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FileText, Heart,
  Users, LogOut, ShieldCheck, KeySquare,
  BarChart2, X,
} from 'lucide-react';
import '../../css/Sidebar.css';

const MENU_TITULAR = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Documentos', path: '/documentos', icon: FileText },
  { name: 'Recuerdos', path: '/recuerdos', icon: Heart },
  { name: 'Contactos', path: '/contactos', icon: Users },
  { name: 'Matriz de Permisos', path: '/matriz-permisos', icon: KeySquare },
];

const MENU_ADMIN = [
  { name: 'Dashboard', path: '/admin', icon: BarChart2 },
  { name: 'Titulares', path: '/admin/usuarios', icon: Users },
];

const Sidebar = ({ onLogout, esAdmin = false, isOpen = false, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const items = esAdmin ? MENU_ADMIN : MENU_TITULAR;

  const handleNavClick = (path) => {
    navigate(path);
    if (onClose) onClose();
  };

  return (
    <>
      {/* Overlay oscuro en móvil */}
      {isOpen && (
        <div
          className="sidebar-overlay"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar-container ${isOpen ? 'sidebar-open' : ''}`}>
        <div>
          {/* Botón cerrar visible sólo en móvil */}
          <div className="sidebar-mobile-close">
            <button
              className="sidebar-close-btn"
              onClick={onClose}
              aria-label="Cerrar menú"
            >
              <X size={20} />
            </button>
          </div>

          <div className="sidebar-logo-section">
            <div className="sidebar-logo-square">
              <ShieldCheck size={18} />
            </div>
            <span className="sidebar-brand-name">SecureLegacy</span>
          </div>

          <nav className="sidebar-nav">
            {items.map(({ name, path, icon: Icon }) => {
              const isActive = location.pathname === path;
              return (
                <button
                  key={path}
                  onClick={() => handleNavClick(path)}
                  className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon size={18} />
                  <span>{name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <button onClick={onLogout} className="sidebar-btn-logout">
            <LogOut size={18} />
            <span>Salir</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

