import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import '../../css/modalContacto.css';

const FormContactoModal = ({ isOpen, onClose, onSave, contactoParaEditar }) => {
  const [formData, setFormData] = useState({
    nombre_contacto: '',
    correo_contacto1: '',
    correo_contacto2: '',
    telefono_contacto: '',
    curp_rfc: ''
  });
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (contactoParaEditar) {
      setFormData({
        nombre_contacto: contactoParaEditar.nombre_contacto || '',
        correo_contacto1: contactoParaEditar.correo_contacto1 || '',
        correo_contacto2: contactoParaEditar.correo_contacto2 || '',
        telefono_contacto: contactoParaEditar.telefono_contacto || '',
        curp_rfc: contactoParaEditar.curp_rfc || ''
      });
    } else {
      setFormData({
        nombre_contacto: '',
        correo_contacto1: '',
        correo_contacto2: '',
        telefono_contacto: '',
        curp_rfc: ''
      });
    }
  }, [contactoParaEditar, isOpen]);

  if (!isOpen) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="modal-overlay-backdrop">
      <div className="figma-modal-card">
        <div className="figma-modal-header">
          <h2>{contactoParaEditar ? 'Editar Contacto' : 'Añadir Nuevo Contacto'}</h2>
          <button className="figma-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="figma-modal-form">
          <div className="form-section-title">Datos Personales</div>

          <div className="figma-form-group">
            <label>Nombre completo*</label>
            <input 
              type="text" 
              name="nombre_contacto"
              value={formData.nombre_contacto}
              onChange={handleInputChange}
              placeholder="Ej. Alexander Pierce" 
              required
            />
          </div>

          <div className="figma-form-row">
            <div className="figma-form-group flex-1">
              <label>Correo electrónico 1*</label>
              <input 
                type="email" 
                name="correo_contacto1"
                value={formData.correo_contacto1}
                onChange={handleInputChange}
                placeholder="alex@securelegacy.com" 
                required
              />
            </div>
            <div className="figma-form-group flex-1">
              <label>Correo electrónico 2*</label>
              <input 
                type="email" 
                name="correo_contacto2"
                value={formData.correo_contacto2}
                onChange={handleInputChange}
                placeholder="alex@securelegacy.com" 
              />
            </div>
          </div>

          <div className="figma-form-group">
            <label>Teléfono</label>
            <input 
              type="tel" 
              name="telefono_contacto"
              value={formData.telefono_contacto}
              onChange={handleInputChange}
              placeholder="+34 000 000 000" 
            />
          </div>

          <div className="figma-form-group">
            <label>CURP o RFC*</label>
            <input 
              type="text" 
              name="curp_rfc"
              value={formData.curp_rfc}
              onChange={handleInputChange}
              placeholder="ROZA465347NNNXNN" 
              required
            />
          </div>

          <div className="figma-modal-footer">
            <button type="button" className="figma-btn-cancel" onClick={onClose} disabled={enviando}>
              Cancelar
            </button>
            <button type="submit" className="figma-btn-submit" disabled={enviando}>
              {enviando ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FormContactoModal;