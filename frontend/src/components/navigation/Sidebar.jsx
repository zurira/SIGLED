import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FileText, Heart, Users, LogOut, ShieldCheck } from 'lucide-react';
import '../../css/Sidebar.css';

const Sidebar = ({ onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = [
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
      comingSoon: true,
    },
    {
      name: 'Contactos',
      path: '/contactos',
      icon: Users,
      comingSoon: true,
    },
  ];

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
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <button
                key={item.name}
                onClick={() => {
                  if (item.comingSoon) {
                    // Acción para módulos no listos si lo deseas, o simplemente navegar
                    navigate(item.path);
                  } else {
                    navigate(item.path);
                  }
                }}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.name}</span>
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