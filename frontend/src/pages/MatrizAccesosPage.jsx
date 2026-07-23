// ============================================================
// MatrizAccesosPage — Página dedicada para la Matriz de Permisos
// ============================================================
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, User } from 'lucide-react';
import Sidebar from '../components/navigation/Sidebar';
import MatrizAccesos from '../components/contactos/MatrizAccesos';
import { useAuth } from '../context/AuthContext';

const MatrizAccesosPage = () => {
  const { logoutUser } = useAuth() || {};
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} />

      <div className="documentos-main-content">
        {/* Header */}
        <header className="doc-header">
          <h1>Contactos</h1>
          <div className="header-actions">
            <button className="notification-btn" aria-label="Notificaciones">
              <Bell size={20} />
            </button>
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
