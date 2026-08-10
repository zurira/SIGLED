import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { RecuerdosProvider } from './context/RecuerdosContext';
import { NotificacionesProvider } from './context/NotificacionesContext';

// Páginas
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyAccountPage from './pages/VerifyAccountPage';
import Verify2FAPage from './pages/Verify2FAPage';
import RecoverPage from './pages/RecoverPage';
import VerifyRecoveryPage from './pages/VerifyRecoveryPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import RecuerdosPage from './pages/RecuerdosPage';
import ContactoPage from './pages/ContactoPage';
import PerfilPage from './pages/PerfilPage';
import DocumentosPage from './pages/DocumentosPage';
import MatrizAccesosPage from './pages/MatrizAccesosPage';
import NotificacionesPage from './pages/NotificacionesPage';
import SolicitarLiberacionPage from './pages/SolicitarLiberacionPage';
import GuardianPage from './pages/GuardianPage';
import CancelarLiberacionPage from './pages/CancelarLiberacionPage';
import CambiarContrasenaPage from './pages/CambiarContrasenaPage';
import ActivarAccesoPage from './pages/ActivarAccesoPage';
import LegadoPage from './pages/LegadoPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsuariosPage from './pages/admin/AdminUsuariosPage';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminProfile from './pages/admin/AdminProfile';

// ── Guardia de rutas privadas ──────────────────────────────────
const PrivateRoute = ({ children }) => {
  const { usuario, autenticado, cargando } = useAuth();
  if (cargando) {
    return (
      <div style={{
        display: 'flex', minHeight: '100vh', justifyContent: 'center',
        alignItems: 'center', backgroundColor: '#ffffff', color: '#101828',
        fontFamily: 'sans-serif'
      }}>
        <h3>Cargando sesión segura...</h3>
      </div>
    );
  }

  if (!autenticado) return <Navigate to="/login" replace />;
  if (usuario?.rolId === 3 || usuario?.rol_id === 3) return <Navigate to="/admin" replace />;

  return children;
};

// ── Guardia de rutas públicas ──────────────────────────────────
const PublicRoute = ({ children }) => {
  const { usuario, autenticado, cargando } = useAuth();
  if (cargando) {
    return (
      <div style={{
        display: 'flex', minHeight: '100vh', justifyContent: 'center',
        alignItems: 'center', backgroundColor: '#ffffff', color: '#101828',
        fontFamily: 'sans-serif'
      }}>
        <h3>Cargando sesión segura...</h3>
      </div>
    );
  }

  if (autenticado) {
    if (usuario?.rolId === 3 || usuario?.rol_id === 3) {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// ── Guardia de rutas de admin ──────────────────────────────────
const AdminRoute = ({ children }) => {
  const { usuario, autenticado, cargando } = useAuth();
  if (cargando) return (
    <div style={{
      display: 'flex', minHeight: '100vh', justifyContent: 'center',
      alignItems: 'center', fontFamily: 'sans-serif'
    }}>
      <h3>Cargando...</h3>
    </div>
  );
  if (!autenticado) return <Navigate to="/login" replace />;
  if (usuario?.rolId !== 3 && usuario?.rol_id !== 3) return <Navigate to="/dashboard" replace />;
  return children;
};
function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        {/* NotificacionesProvider dentro de AuthProvider para acceder al token */}
        <NotificacionesProvider>
          <RecuerdosProvider>
            <Routes>
              {/* Públicas */}
              <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />

              <Route path="/verificar-cuenta" element={<PublicRoute><VerifyAccountPage /></PublicRoute>} />
              <Route path="/verificar-2fa" element={<PublicRoute><Verify2FAPage /></PublicRoute>} />
              <Route path="/recuperar" element={<PublicRoute><RecoverPage /></PublicRoute>} />
              <Route path="/verificar-recuperacion" element={<PublicRoute><VerifyRecoveryPage /></PublicRoute>} />
              <Route path="/resetear-contrasena" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />

              {/* Módulo 8 — rutas completamente públicas (sin auth) */}
              <Route path="/solicitar-liberacion" element={<SolicitarLiberacionPage />} />
              <Route path="/guardian/:token" element={<GuardianPage />} />
              <Route path="/cancelar-liberacion/:token" element={<CancelarLiberacionPage />} />
              <Route path="/activar-acceso/:token" element={<ActivarAccesoPage />} />
              <Route path="/legado/:token" element={<LegadoPage />} />

              {/* Cambio de contraseña (autenticado — forzado si es temporal) */}
              <Route path="/cambiar-contrasena" element={<PrivateRoute><CambiarContrasenaPage /></PrivateRoute>} />

              {/* Privadas — Titular */}
              <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
              <Route path="/recuerdos" element={<PrivateRoute><RecuerdosPage /></PrivateRoute>} />
              <Route path="/contactos" element={<PrivateRoute><ContactoPage /></PrivateRoute>} />
              <Route path="/perfil" element={<PrivateRoute><PerfilPage /></PrivateRoute>} />
              <Route path="/documentos" element={<PrivateRoute><DocumentosPage /></PrivateRoute>} />
              <Route path="/matriz-permisos" element={<PrivateRoute><MatrizAccesosPage /></PrivateRoute>} />
              <Route path="/notificaciones" element={<PrivateRoute><NotificacionesPage /></PrivateRoute>} />

              {/* Privadas — Admin */}
              <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              <Route path="/admin/usuarios" element={<AdminRoute><AdminUsuariosPage /></AdminRoute>} />
              <Route path="/admin/notificaciones" element={<AdminRoute><AdminNotifications /></AdminRoute>} />
              <Route path="/admin/perfil" element={<AdminRoute><AdminProfile /></AdminRoute>} />

              {/* Default */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </RecuerdosProvider>
        </NotificacionesProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
