import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Heart,
  Users,
  LogOut,
  ShieldCheck,
  KeySquare,
} from 'lucide-react';
import '../../css/Sidebar.css';

const MENU_ITEMS = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'Documentos',
    path: '/documentos',
    icon: FileText,
  },
  {
    name: 'Recuerdos',
    path: '/recuerdos',
    icon: Heart,
  },
  {
    name: 'Contactos',
    path: '/contactos',
    icon: Users,
  },
  {
    name: 'Matriz de Permisos',
    path: '/matriz-permisos',
    icon: KeySquare,
  },
];

const Sidebar = ({ onLogout }) => {
  const location = useLocation();
  const navigate  = useNavigate();

  return (
    <aside className="sidebar-container">
      <div>
        {/* Logo */}
        <div className="sidebar-logo-section">
          <div className="sidebar-logo-square">
            <ShieldCheck size={18} />
          </div>
          <span className="sidebar-brand-name">SecureLegacy</span>
        </div>

        {/* Menú */}
        <nav className="sidebar-nav">
          {MENU_ITEMS.map(({ name, path, icon: Icon }) => {
            const isActive = location.pathname === path;
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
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

      {/* Footer */}
      <div className="sidebar-footer">
        <button onClick={onLogout} className="sidebar-btn-logout">
          <LogOut size={18} />
          <span>Salir</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
