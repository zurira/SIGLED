import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { RecuerdosProvider } from './context/RecuerdosContext';
import { NotificacionesProvider } from './context/NotificacionesContext';

// Páginas
import LoginPage           from './pages/LoginPage';
import RegisterPage        from './pages/RegisterPage';
import VerifyAccountPage   from './pages/VerifyAccountPage';
import Verify2FAPage       from './pages/Verify2FAPage';
import RecoverPage         from './pages/RecoverPage';
import VerifyRecoveryPage  from './pages/VerifyRecoveryPage';
import ResetPasswordPage   from './pages/ResetPasswordPage';
import DashboardPage       from './pages/DashboardPage';
import RecuerdosPage       from './pages/RecuerdosPage';
import ContactoPage        from './pages/ContactoPage';
import PerfilPage          from './pages/PerfilPage';
import DocumentosPage      from './pages/DocumentosPage';
import MatrizAccesosPage   from './pages/MatrizAccesosPage';
import NotificacionesPage  from './pages/NotificacionesPage';

// ── Guardia de rutas privadas ──────────────────────────────────
const PrivateRoute = ({ children }) => {
  const { autenticado, cargando } = useAuth();
  if (cargando) {
    return (
      <div style={{ display:'flex', minHeight:'100vh', justifyContent:'center',
                    alignItems:'center', backgroundColor:'#ffffff', color:'#101828',
                    fontFamily:'sans-serif' }}>
        <h3>Cargando sesión segura...</h3>
      </div>
    );
  }
  return autenticado ? children : <Navigate to="/login" replace />;
};

// ── Guardia de rutas públicas ──────────────────────────────────
const PublicRoute = ({ children }) => {
  const { autenticado, cargando } = useAuth();
  if (cargando) {
    return (
      <div style={{ display:'flex', minHeight:'100vh', justifyContent:'center',
                    alignItems:'center', backgroundColor:'#ffffff', color:'#101828',
                    fontFamily:'sans-serif' }}>
        <h3>Cargando sesión segura...</h3>
      </div>
    );
  }
  return !autenticado ? children : <Navigate to="/dashboard" replace />;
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
              <Route path="/login"                element={<PublicRoute><LoginPage /></PublicRoute>} />
              <Route path="/registro"             element={<PublicRoute><RegisterPage /></PublicRoute>} />
              <Route path="/verificar-cuenta"     element={<PublicRoute><VerifyAccountPage /></PublicRoute>} />
              <Route path="/verificar-2fa"        element={<PublicRoute><Verify2FAPage /></PublicRoute>} />
              <Route path="/recuperar"            element={<PublicRoute><RecoverPage /></PublicRoute>} />
              <Route path="/verificar-recuperacion" element={<PublicRoute><VerifyRecoveryPage /></PublicRoute>} />
              <Route path="/resetear-contrasena"  element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />

              {/* Privadas */}
              <Route path="/dashboard"        element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
              <Route path="/recuerdos"        element={<PrivateRoute><RecuerdosPage /></PrivateRoute>} />
              <Route path="/contactos"        element={<PrivateRoute><ContactoPage /></PrivateRoute>} />
              <Route path="/perfil"           element={<PrivateRoute><PerfilPage /></PrivateRoute>} />
              <Route path="/documentos"       element={<PrivateRoute><DocumentosPage /></PrivateRoute>} />
              <Route path="/matriz-permisos"  element={<PrivateRoute><MatrizAccesosPage /></PrivateRoute>} />
              <Route path="/notificaciones"   element={<PrivateRoute><NotificacionesPage /></PrivateRoute>} />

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
