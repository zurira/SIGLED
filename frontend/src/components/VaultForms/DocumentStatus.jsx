/**
 * DocumentStatus.jsx — Badge/componente para mostrar estado de documento
 */
import React from 'react';
import { Check, AlertCircle, Clock } from 'lucide-react';
import './DocumentStatus.css';

const DocumentStatus = ({ estado, size = 'md', showLabel = true, showIcon = true }) => {
  const statusMap = {
    publicado: {
      label: 'Publicado',
      icon: Check,
      className: 'status-published',
      color: '#10b981',
      bgColor: '#dcfce7',
      borderColor: '#bbf7d0',
    },
    borrador: {
      label: 'Borrador',
      icon: Clock,
      className: 'status-draft',
      color: '#f59e0b',
      bgColor: '#fef3c7',
      borderColor: '#fde68a',
    },
    por_corregir: {
      label: 'Por corregir',
      icon: AlertCircle,
      className: 'status-pending',
      color: '#ef4444',
      bgColor: '#fee2e2',
      borderColor: '#fecaca',
    },
  };

  const status = statusMap[estado] || statusMap.borrador;
  const IconComponent = status.icon;

  return (
    <div
      className={`document-status ${status.className} status-${size}`}
      style={{
        backgroundColor: status.bgColor,
        borderColor: status.borderColor,
      }}
    >
      {showIcon && <IconComponent size={size === 'sm' ? 14 : 16} color={status.color} />}
      {showLabel && <span>{status.label}</span>}
    </div>
  );
};

export default DocumentStatus;
