// ============================================================
// MatrizAccesosPage — Página dedicada para la Matriz de Permisos
// ============================================================
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Menu } from 'lucide-react';
import Sidebar from '../components/navigation/Sidebar';
import MatrizAccesos from '../components/contactos/MatrizAccesos';
import NotificacionesBell from '../components/common/NotificacionesBell';
import { useAuth } from '../context/AuthContext';

const MatrizAccesosPage = () => {
  const { logoutUser } = useAuth() || {};
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="documentos-main-content">
        {/* Header */}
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

        {/* Contenido */}
        <main className="doc-main-panel">
          <div className="doc-card" style={{ padding: 0, overflow: 'hidden' }}>
            <MatrizAccesos />
          </div>
        </main>
      </div>
    </div>
  );
};

export default MatrizAccesosPage;
