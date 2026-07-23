// ============================================================
// ServiciosModal — Agregar / Editar servicios de bienes inmuebles
// Modal simple con formulario para servicios (agua, luz, gas, etc.)
// Estilos consistentes con VaultForms
// ============================================================
import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import '../../css/ServiciosModal.css';

const OBLIGACIONES_VEHICULO = [
  { id: 'TENENCIA', label: 'Tenencia / Refrendo' },
  { id: 'VERIFICACION', label: 'Verificación Vehicular' },
  { id: 'TARJETA_CIRCULACION', label: 'Tarjeta de Circulación' },
  { id: 'MANTENIMIENTO', label: 'Mantenimiento' },
];

const TIPOS_SERVICIO = [
  { id: 'AGUA', label: 'Agua' },
  { id: 'LUZ', label: 'Luz / Electricidad' },
  { id: 'INTERNET', label: 'Internet / Telefonía' },
  { id: 'PREDIAL', label: 'Predial' },
  { id: 'GAS', label: 'Gas' },
  { id: 'MANTENIMIENTO', label: 'Mantenimiento' },
];

const PERIODOS_FACTURACION = [
  { id: 'MENSUAL', label: 'Mensual' },
  { id: 'BIMESTRAL', label: 'Bimestral' },
  { id: 'TRIMESTRAL', label: 'Trimestral' },
  { id: 'SEMESTRAL', label: 'Semestral' },
  { id: 'ANUAL', label: 'Anual' },
];

const INITIAL_FORM = {
  tipo_servicio: '',
  periodo_facturacion: 'MENSUAL',
  monto: '',
  fecha_corte_notificacion: '',
};

const ServiciosModal = ({
  isOpen,
  onClose,
  bien = null,
  servicioInicial = null,
  onSave,
}) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errorMsg, setErrorMsg] = useState('');
  const isEditMode = !!servicioInicial;

  const [archivo, setArchivo] = useState(null);
  const fileInputRef = React.useRef(null);
  
  // Extraer y parsear opciones (servicios u obligaciones) marcadas previamente
  let marcados = [];
  if (bien) {
    const arr = bien.tipo_bien === 'INMUEBLE' ? bien.servicios : bien.obligaciones;
    if (typeof arr === 'string') {
      try { marcados = JSON.parse(arr); } catch(e) { marcados = []; }
    } else if (Array.isArray(arr)) {
      marcados = arr;
    }
  }

  // Filtrar las opciones dinámicas según el tipo de bien y lo que se marcó
  const dynamicOptions = bien?.tipo_bien === 'INMUEBLE'
    ? TIPOS_SERVICIO.filter(s => marcados.includes(s.id))
    : OBLIGACIONES_VEHICULO.filter(o => marcados.includes(o.id));

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setArchivo(null);

    if (isEditMode && servicioInicial) {
      setForm({
        tipo_servicio: servicioInicial.tipo_servicio || '',
        periodo_facturacion: servicioInicial.periodo_facturacion || 'MENSUAL',
        monto: servicioInicial.monto || '',
        fecha_corte_notificacion: servicioInicial.fecha_corte_notificacion || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [isOpen, isEditMode, servicioInicial]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (!form.tipo_servicio) {
      setErrorMsg('Selecciona un tipo de servicio');
      return false;
    }
    if (!form.periodo_facturacion) {
      setErrorMsg('Selecciona un período de facturación');
      return false;
    }
    if (!form.monto || parseFloat(form.monto) <= 0) {
      setErrorMsg('Ingresa un monto válido mayor a 0');
      return false;
    }
    if (!archivo && !isEditMode) {
      setErrorMsg('Selecciona un archivo PDF, JPG o PNG');
      return false;
    }
    setErrorMsg('');
    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      if (archivo) {
        // Enviar como FormData para subir archivo
        const fd = new FormData();
        fd.append('tipo_servicio', form.tipo_servicio);
        fd.append('periodo_facturacion', form.periodo_facturacion);
        fd.append('monto', parseFloat(form.monto) || 0);
        if (form.fecha_corte_notificacion) {
          fd.append('fecha_vencimiento_servicio', form.fecha_corte_notificacion);
        }
        fd.append('bien_id', bien.bien_id || bien.id);
        fd.append('tipo_bien', bien.tipo_bien || 'INMUEBLE');
        fd.append('archivo', archivo);
        await onSave(fd);
      } else {
        // Fallback como JSON si no hay archivo (ej. edicion de campos)
        await onSave({
          ...form,
          monto: parseFloat(form.monto) || 0,
          bien_id: bien.bien_id || bien.id,
          tipo_bien: bien.tipo_bien || 'INMUEBLE',
        });
      }
      setForm(INITIAL_FORM);
      setArchivo(null);
      onClose();
    } catch (error) {
      setErrorMsg(error.message || 'Error al guardar el recibo');
    }
  };

  if (!isOpen || !bien) return null;

  return (
    <div className="servicios-modal-overlay">
      <div className="servicios-modal-container">
        {/* HEADER */}
        <div className="servicios-modal-header">
          <h2 className="servicios-modal-title">
            {isEditMode ? 'Editar Servicio' : 'Agregar Servicio'}
          </h2>
          <button
            className="servicios-modal-close-btn"
            onClick={onClose}
            type="button"
          >
            <X size={20} />
          </button>
        </div>

        {/* BODY */}
        <div className="servicios-modal-body">
          {/* Info del bien */}
          <div className="servicios-info-bien">
            <p className="servicios-info-label">Bien asociado:</p>
            <p className="servicios-info-value">
              {bien.titulo_propiedad || bien.titulo || 'Bien inmueble'}
            </p>
          </div>

          {/* Error banner */}
          {errorMsg && (
            <div className="servicios-error-banner">
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* FORM GROUPS */}
          <div className="servicios-form-group">
            <label className="servicios-label">Tipo *</label>
            <select
              name="tipo_servicio"
              value={form.tipo_servicio}
              onChange={handleChange}
              className="servicios-select"
            >
              <option value="">-- Selecciona una opción --</option>
              {dynamicOptions.map(tipo => (
                <option key={tipo.id} value={tipo.id}>
                  {tipo.label}
                </option>
              ))}
            </select>
          </div>

          <div className="servicios-form-row">
            <div className="servicios-form-group">
              <label className="servicios-label">Período de Facturación *</label>
              <select
                name="periodo_facturacion"
                value={form.periodo_facturacion}
                onChange={handleChange}
                className="servicios-select"
              >
                {PERIODOS_FACTURACION.map(periodo => (
                  <option key={periodo.id} value={periodo.id}>
                    {periodo.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="servicios-form-group">
              <label className="servicios-label">Monto ($) *</label>
              <input
                type="number"
                name="monto"
                value={form.monto}
                onChange={handleChange}
                placeholder="0.00"
                min="0"
                step="0.01"
                className="servicios-input"
              />
            </div>
          </div>

          <div className="servicios-form-group">
            <label className="servicios-label">
              Fecha de Corte (para recordatorios)
              <span className="servicios-label-optional"> (Opcional)</span>
            </label>
            <input
              type="date"
              name="fecha_corte_notificacion"
              value={form.fecha_corte_notificacion}
              onChange={handleChange}
              className="servicios-input"
            />
            <p className="servicios-label-hint">
              Se usará para enviar recordatorios antes del vencimiento
            </p>
          </div>

          <div className="servicios-form-group">
            <label className="servicios-label">Archivo adjunto *</label>
            <div 
              className={`servicios-dropzone ${!form.tipo_servicio ? 'disabled' : ''}`} 
              style={{
                border: '2px dashed #cbd5e1', borderRadius: '8px', padding: '20px', 
                textAlign: 'center', cursor: form.tipo_servicio ? 'pointer' : 'not-allowed', 
                background: form.tipo_servicio ? '#f8fafc' : '#e2e8f0',
                marginTop: '8px',
                opacity: form.tipo_servicio ? 1 : 0.6
              }}
              onClick={() => {
                if (form.tipo_servicio && fileInputRef.current) {
                  fileInputRef.current.click();
                }
              }}
            >
              {archivo ? (
                <p style={{ margin: 0, fontWeight: 500, color: '#0f172a' }}>📄 {archivo.name}</p>
              ) : (
                <>
                  <p style={{ margin: '0 0 5px', fontWeight: 500, color: '#475569' }}>
                    {form.tipo_servicio ? 'Haz clic para seleccionar el recibo o comprobante' : 'Primero selecciona el tipo de servicio'}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>PDF, JPG, PNG (máx. 10MB)</p>
                </>
              )}
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: 'none' }}
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={e => {
                if (e.target.files[0]) setArchivo(e.target.files[0]);
                e.target.value = null;
              }} 
            />
          </div>
        </div>

        {/* FOOTER */}
        <div className="servicios-modal-footer">
          <button
            className="servicios-btn-cancel"
            onClick={onClose}
            type="button"
          >
            Cancelar
          </button>
          <button
            className="servicios-btn-save"
            onClick={handleSave}
            type="button"
          >
            {isEditMode ? 'Actualizar Servicio' : 'Guardar Servicio'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ServiciosModal;
