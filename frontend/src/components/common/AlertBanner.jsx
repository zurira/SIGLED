import React from 'react';
import { AlertCircle, CheckCircle, Info, AlertTriangle, X } from 'lucide-react';
import '../../css/AlertBanner.css';

/**
 * AlertBanner - Componente reutilizable para mostrar mensajes de alerta
 * Tipos: 'error', 'success', 'warning', 'info'
 */
const AlertBanner = ({
  type = 'info',
  message,
  onClose,
  icon: CustomIcon,
  closeable = true
}) => {
  if (!message) return null;

  const iconMap = {
    error: <AlertCircle size={18} />,
    success: <CheckCircle size={18} />,
    warning: <AlertTriangle size={18} />,
    info: <Info size={18} />
  };

  const icon = CustomIcon || iconMap[type] || iconMap.info;

  return (
    <div className={`alert-banner alert-banner--${type}`} role="alert">
      <div className="alert-banner-content">
        <span className="alert-banner-icon">{icon}</span>
        <span className="alert-banner-text">{message}</span>
      </div>
      {closeable && onClose && (
        <button
          type="button"
          className="alert-banner-close"
          onClick={onClose}
          aria-label="Cerrar alerta"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};

export default AlertBanner;
