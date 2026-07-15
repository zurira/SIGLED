import React from 'react';
import { X, ShieldAlert, ShieldCheck } from 'lucide-react';
import '../../css/modalContacto.css';

const DetalleContactoModal = ({ isOpen, onClose, contacto }) => {
  if (!isOpen || !contacto) return null;

  // Matriz de accesos (vacío para mostrar la leyenda amigable de forma temporal)
  const accesosDePrueba = []; 

  return (
    <div className="modal-overlay-backdrop">
      <div className="figma-modal-card wide-modal">
        {/* Header con la Tacha de Cierre */}
        <div className="figma-modal-header">
          <h2>Consultar Contacto</h2>
          <button className="figma-modal-close" onClick={onClose} title="Cerrar">
            <X size={20} />
          </button>
        </div>

        {/* Cuerpo en dos columnas */}
        <div className="figma-modal-body split-layout">
          
          {/* Columna Izquierda: Datos Personales (Solo Lectura, sin Parentesco) */}
          <div className="layout-col">
            <h3 className="section-title">Datos Personales</h3>
            
            <div className="figma-form-group">
              <label>Nombre completo</label>
              <input 
                type="text" 
                value={contacto.nombre_contacto || ''} 
                disabled 
                className="disabled-input"
              />
            </div>

            <div className="figma-form-group">
              <label>Correo electrónico 1</label>
              <input 
                type="email" 
                value={contacto.correo_contacto1 || ''} 
                disabled 
                className="disabled-input"
              />
            </div>

            <div className="figma-form-group">
              <label>Correo electrónico 2</label>
              <input 
                type="email" 
                value={contacto.correo_contacto2 || 'No registrado'} 
                disabled 
                className="disabled-input"
              />
            </div>

            <div className="figma-form-row">
              <div className="figma-form-group flex-1">
                <label>Teléfono</label>
                <input 
                  type="text" 
                  value={contacto.telefono_contacto || 'No registrado'} 
                  disabled 
                  className="disabled-input"
                />
              </div>
              <div className="figma-form-group flex-1">
                <label>Tipo de contacto</label>
                <input 
                  type="text" 
                  value={contacto.es_guardian ? 'Acceso al Sistema' : 'Solo Notificaciones'} 
                  disabled 
                  className="disabled-input"
                />
              </div>
            </div>

            <div className="figma-form-group">
              <label>CURP / RFC</label>
              <input 
                type="text" 
                value={contacto.curp_rfc || 'No registrado'} 
                disabled 
                className="disabled-input monospace-font"
              />
            </div>
          </div>

          {/* Columna Derecha: Matriz de Niveles de Acceso */}
          <div className="layout-col border-left">
            <h3 className="section-title">Nivel de Acceso</h3>
            
            {accesosDePrueba.length > 0 ? (
              <div className="access-cards-container">
                {accesosDePrueba.map((acceso, idx) => (
                  <div className="access-item-card" key={idx}>
                    <div className="access-icon-wrapper">
                      <ShieldCheck size={20} className="icon-shield" />
                    </div>
                    <div className="access-info">
                      <strong>{acceso.nombre_seccion}</strong>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Leyenda de ausencia de permisos */
              <div className="empty-access-state">
                <div className="empty-access-illustration">
                  <ShieldAlert size={40} />
                </div>
                <h4>Sin permisos asignados</h4>
                <p>
                  Este contacto aún no tiene asignadas secciones ni expedientes activos en la matriz de acceso. Puedes gestionarlo haciendo clic en el botón <strong>"Gestionar acceso"</strong> de la página principal.
                </p>
              </div>
            )}
          </div>

        </div>

        {/* Footer con botón único de cerrar / volver */}
        <div className="figma-modal-footer">
          <button type="button" className="figma-btn-cancel" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default DetalleContactoModal;