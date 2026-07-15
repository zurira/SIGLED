// ============================================================
// PrevisionForm — Formulario de Seguros y AFORE
// Diseñado con precisión milimétrica según las capturas de Figma
// ============================================================
import React from 'react';
import { Trash2, Plus, Upload, Check } from 'lucide-react';

const TIPOS_SEGURO = [
  { value: 'VIDA', label: 'Vida' },
  { value: 'GASTOS_MEDICOS', label: 'Gastos Médicos Mayores' },
  { value: 'AUTOS', label: 'Automóvil / Vehículo' },
  { value: 'HOGAR', label: 'Hogar / Casa-Contenidos' },
  { value: 'OTRO', label: 'Otro' },
];

const PERIODOS = [
  { value: 'MENSUAL', label: 'Mensual' },
  { value: 'TRIMESTRAL', label: 'Trimestral' },
  { value: 'SEMESTRAL', label: 'Semestral' },
  { value: 'ANUAL', label: 'Anual' },
];

const PrevisionForm = ({
  form,
  setForm,
  subTipo,
  beneficiarios,
  setBeneficiarios,
  fileToUpload,
  onFileChange
}) => {
  // Operaciones de beneficiarios (Seguro: nombre, parentesco, porcentaje)
  const addBeneficiarioSeguro = () => {
    setBeneficiarios([...beneficiarios, { nombre: '', parentesco: '', porcentaje: '' }]);
  };

  const removeBeneficiarioSeguro = (idx) => {
    setBeneficiarios(beneficiarios.filter((_, i) => i !== idx));
  };

  const changeBeneficiarioSeguro = (idx, field, val) => {
    const list = [...beneficiarios];
    list[idx][field] = val;
    setBeneficiarios(list);
  };

  // Operaciones de beneficiarios (AFORE: nombre, parentesco/tipo [Legal/Sustituto])
  const addBeneficiarioAfore = () => {
    setBeneficiarios([...beneficiarios, { nombre: '', parentesco: 'Legal' }]);
  };

  if (subTipo === 'Seguro') {
    return (
      <div className="vault-form">
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="seg-tipo">Tipo de registro *</label>
          <select
            id="seg-tipo"
            className="vault-input"
            value={form.tipo_seguro || 'Seguro'}
            onChange={(e) => setForm({ ...form, tipo_seguro: e.target.value })}
            required
          >
            <option value="Seguro">Seguro</option>
            {TIPOS_SEGURO.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>

        <div className="vault-form-row">
          <div className="vault-form-group">
            <label className="vault-label" htmlFor="seg-co">Aseguradora *</label>
            <input
              id="seg-co"
              type="text"
              className="vault-input"
              placeholder="Ej. Metlife"
              value={form.aseguradora || ''}
              onChange={(e) => setForm({ ...form, aseguradora: e.target.value })}
              required
            />
          </div>
          <div className="vault-form-group">
            <label className="vault-label" htmlFor="seg-num">Número de póliza *</label>
            <input
              id="seg-num"
              type="text"
              className="vault-input"
              placeholder="**** ****"
              value={form.numero_poliza || ''}
              onChange={(e) => setForm({ ...form, numero_poliza: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="vault-form-group">
          <label className="vault-label" htmlFor="seg-prod">Producto asociado</label>
          <input
            id="seg-prod"
            type="text"
            className="vault-input"
            placeholder="Ej. Carro o casa"
            value={form.producto_asociado || ''}
            onChange={(e) => setForm({ ...form, producto_asociado: e.target.value })}
          />
        </div>

        <div className="vault-form-row">
          <div className="vault-form-group">
            <label className="vault-label" htmlFor="seg-monto">Monto por periodo</label>
            <input
              id="seg-monto"
              type="text"
              className="vault-input"
              placeholder="Ej. Metlife"
              value={form.monto_periodo || ''}
              onChange={(e) => setForm({ ...form, monto_periodo: e.target.value })}
            />
          </div>
          <div className="vault-form-group">
            <label className="vault-label" htmlFor="seg-costo">Costo de renovación</label>
            <input
              id="seg-costo"
              type="text"
              className="vault-input"
              placeholder="Ej. 1200"
              value={form.costo_renovacion || ''}
              onChange={(e) => setForm({ ...form, costo_renovacion: e.target.value })}
            />
          </div>
        </div>

        <div className="vault-form-row">
          <div className="vault-form-group">
            <label className="vault-label" htmlFor="seg-per">Periodo (mensual, semestral anual)</label>
            <select
              id="seg-per"
              className="vault-input"
              value={form.periodo || ''}
              onChange={(e) => setForm({ ...form, periodo: e.target.value })}
            >
              <option value="" disabled>Selecciona una opción...</option>
              {PERIODOS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div className="vault-form-group">
            <label className="vault-label" htmlFor="seg-vig">Vigencia *</label>
            <input
              id="seg-vig"
              type="text"
              className="vault-input"
              placeholder="Ej. 21/05/29"
              value={form.vigencia || ''}
              onChange={(e) => setForm({ ...form, vigencia: e.target.value })}
              required
            />
          </div>
        </div>

        {/* Lista Dinámica de Beneficiarios */}
        <div className="vault-subtable">
          <div className="vault-subtable-header">
            <span className="vault-subtable-title">Beneficiarios y porcentajes *</span>
            <button type="button" className="vault-btn-add-row" onClick={addBeneficiarioSeguro}>
              <Plus size={14} />
            </button>
          </div>
          {beneficiarios.map((b, idx) => (
            <div key={idx} className="vault-row-item">
              <input
                type="text"
                className="vault-input"
                placeholder="Nombre"
                style={{ flex: 3 }}
                value={b.nombre}
                onChange={(e) => changeBeneficiarioSeguro(idx, 'nombre', e.target.value)}
                required
              />
              <input
                type="text"
                className="vault-input"
                placeholder="%"
                style={{ flex: '0 0 100px' }}
                value={b.porcentaje}
                onChange={(e) => changeBeneficiarioSeguro(idx, 'porcentaje', e.target.value)}
                required
              />
              <button type="button" className="vault-btn-remove" onClick={() => removeBeneficiarioSeguro(idx)}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {beneficiarios.length === 0 && (
            <span style={{ fontSize: '12px', color: '#94a3b8', display: 'block', padding: '6px 0' }}>Agrega al menos un beneficiario.</span>
          )}
        </div>

        {/* Datos del Agente */}
        <p className="vault-section-title" style={{ marginTop: '16px' }}>Agente de Seguros</p>
        <div className="vault-form-row">
          <div className="vault-form-group">
            <label className="vault-label">Nombre</label>
            <input
              type="text"
              className="vault-input"
              placeholder="Ej Angel Lara"
              value={form.agente_nombre || ''}
              onChange={(e) => setForm({ ...form, agente_nombre: e.target.value })}
            />
          </div>
          <div className="vault-form-group">
            <label className="vault-label">Número de teléfono</label>
            <input
              type="tel"
              className="vault-input"
              placeholder="Ej. 745 361 4587"
              value={form.agente_telefono || ''}
              onChange={(e) => setForm({ ...form, agente_telefono: e.target.value })}
            />
          </div>
        </div>

        {/* Dropzone Local Seguro */}
        <div className="vault-form-group" style={{ marginTop: '20px' }}>
          <label className="vault-label">Carátula de la póliza *</label>
          <label className="vault-dropzone">
            <Upload size={28} className="vault-dropzone-icon" />
            <span className="vault-dropzone-text">Haz clic para subir un archivo</span>
            <span className="vault-dropzone-subtext">Soporta PDF, JPG, PNG (máx. 10MB)</span>
            <input type="file" style={{ display: 'none' }} onChange={onFileChange} accept=".pdf,.png,.jpg,.jpeg" />
            {fileToUpload && (
              <span className="vault-dropzone-selected"><Check size={12} /> {fileToUpload.name}</span>
            )}
          </label>
        </div>
      </div>
    );
  }

  // ════════════════ AFORE FORM FLOW ════════════════
  const inst = form.institucion_seguridad_social || 'IMSS';

  return (
    <div className="vault-form">
      <div className="vault-form-group">
        <label className="vault-label">Tipo de registro *</label>
        <select
          className="vault-input"
          value="AFORE"
          disabled
        >
          <option value="AFORE">AFORE</option>
        </select>
      </div>

      {/* Selector premium horizontal para Institución */}
      <div className="vault-form-group">
        <label className="vault-label">Institución de seguridad social *</label>
        <div className="vault-toggle-pair" style={{ backgroundColor: '#e2e8f0', borderRadius: '8px', padding: '4px' }}>
          {['IMSS', 'ISSSTE', 'AMBOS', 'VOLUNTARIA'].map((option) => (
            <button
              key={option}
              type="button"
              className={`vault-toggle-btn ${inst === option ? 'active' : ''}`}
              style={{
                fontSize: '11px',
                padding: '8px 16px',
                textTransform: 'uppercase',
                border: 'none',
                cursor: 'pointer'
              }}
              onClick={() => setForm({
                ...form,
                institucion_seguridad_social: option,
                nss: option === 'ISSSTE' || option === 'VOLUNTARIA' ? '' : form.nss,
                clinica_umf: option === 'ISSSTE' || option === 'VOLUNTARIA' ? '' : form.clinica_umf,
                numero_expediente: option === 'IMSS' || option === 'VOLUNTARIA' ? '' : form.numero_expediente,
                cuenta_individual: option === 'VOLUNTARIA' ? '' : form.cuenta_individual,
              })}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="vault-form-group">
        <label className="vault-label">Nombre de la Administradora *</label>
        <input
          type="text"
          className="vault-input"
          placeholder="Metlife"
          value={form.nombre_administradora || ''}
          onChange={(e) => setForm({ ...form, nombre_administradora: e.target.value })}
          required
        />
      </div>

      {/* Diseños e inputs condicionales según el Toggle de AFORE */}
      {inst === 'IMSS' && (
        <>
          <div className="vault-form-row">
            <div className="vault-form-group">
              <label className="vault-label">Número de Seguridad Social (NSS) *</label>
              <input
                type="text"
                className="vault-input"
                placeholder="Ej. Metlife"
                value={form.nss || ''}
                onChange={(e) => setForm({ ...form, nss: e.target.value })}
                required
              />
            </div>
            <div className="vault-form-group">
              <label className="vault-label">Número de cuenta individual</label>
              <input
                type="text"
                className="vault-input"
                placeholder="**** ****"
                value={form.cuenta_individual || ''}
                onChange={(e) => setForm({ ...form, cuenta_individual: e.target.value })}
              />
            </div>
          </div>
          <div className="vault-form-group">
            <label className="vault-label">Clínica/UMF</label>
            <input
              type="text"
              className="vault-input"
              placeholder="Ej. Zacatepec"
              value={form.clinica_umf || ''}
              onChange={(e) => setForm({ ...form, clinica_umf: e.target.value })}
            />
          </div>
        </>
      )}

      {inst === 'ISSSTE' && (
        <>
          <div className="vault-form-row">
            <div className="vault-form-group">
              <label className="vault-label">Número de Expediente ISSSTE *</label>
              <input
                type="text"
                className="vault-input"
                placeholder="Ej. Metlife"
                value={form.numero_expediente || ''}
                onChange={(e) => setForm({ ...form, numero_expediente: e.target.value })}
                required
              />
            </div>
            <div className="vault-form-group">
              <label className="vault-label">Número de cuenta individual *</label>
              <input
                type="text"
                className="vault-input"
                placeholder="**** ****"
                value={form.cuenta_individual || ''}
                onChange={(e) => setForm({ ...form, cuenta_individual: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="vault-form-group">
            <label className="vault-label">Clínica/UMF</label>
            <input
              type="text"
              className="vault-input"
              placeholder="Ej. Zacatepec"
              value={form.clinica_umf || ''}
              onChange={(e) => setForm({ ...form, clinica_umf: e.target.value })}
            />
          </div>
        </>
      )}

      {inst === 'AMBOS' && (
        <>
          <div className="vault-form-row">
            <div className="vault-form-group">
              <label className="vault-label">Número de cuenta individual *</label>
              <input
                type="text"
                className="vault-input"
                placeholder="**** ****"
                value={form.cuenta_individual || ''}
                onChange={(e) => setForm({ ...form, cuenta_individual: e.target.value })}
                required
              />
            </div>
            <div className="vault-form-group">
              <label className="vault-label">Número de Expediente ISSSTE *</label>
              <input
                type="text"
                className="vault-input"
                placeholder="Ej. Metlife"
                value={form.numero_expediente || ''}
                onChange={(e) => setForm({ ...form, numero_expediente: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="vault-form-row">
            <div className="vault-form-group">
              <label className="vault-label">Número de seguros social NSS *</label>
              <input
                type="text"
                className="vault-input"
                placeholder="Ej. NS308VNMM"
                value={form.nss || ''}
                onChange={(e) => setForm({ ...form, nss: e.target.value })}
                required
              />
            </div>
            <div className="vault-form-group">
              <label className="vault-label">Clínica/UMF</label>
              <input
                type="text"
                className="vault-input"
                placeholder="Ej. Zacatepec"
                value={form.clinica_umf || ''}
                onChange={(e) => setForm({ ...form, clinica_umf: e.target.value })}
              />
            </div>
          </div>
        </>
      )}

      {/* Beneficiarios AFORE */}
      <div className="vault-subtable" style={{ marginTop: '16px' }}>
        <div className="vault-subtable-header">
          <span className="vault-subtable-title">Beneficiarios *</span>
          <button type="button" className="vault-btn-add-row" onClick={addBeneficiarioAfore}>
            <Plus size={14} />
          </button>
        </div>
        {beneficiarios.map((b, idx) => (
          <div key={idx} className="vault-row-item">
            <input
              type="text"
              className="vault-input"
              placeholder="Ester López"
              style={{ flex: 3 }}
              value={b.nombre}
              onChange={(e) => changeBeneficiarioSeguro(idx, 'nombre', e.target.value)}
              required
            />
            <select
              className="vault-input"
              style={{ flex: 2 }}
              value={b.parentesco || 'Legal'}
              onChange={(e) => changeBeneficiarioSeguro(idx, 'parentesco', e.target.value)}
            >
              <option value="Legal">Legal</option>
              <option value="Sustituto">Sustituto</option>
            </select>
            <button type="button" className="vault-btn-remove" onClick={() => removeBeneficiarioSeguro(idx)}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {beneficiarios.length === 0 && (
          <span style={{ fontSize: '12px', color: '#94a3b8', display: 'block', padding: '6px 0' }}>Agrega al menos un beneficiario.</span>
        )}
      </div>

      {/* Dropzone Local AFORE */}
      <div className="vault-form-group" style={{ marginTop: '20px' }}>
        <label className="vault-label">Estado de cuenta actualizado *</label>
        <label className="vault-dropzone">
          <Upload size={28} className="vault-dropzone-icon" />
          <span className="vault-dropzone-text">Haz clic para subir un archivo</span>
          <span className="vault-dropzone-subtext">Soporta PDF, JPG, PNG (máx. 10MB)</span>
          <input type="file" style={{ display: 'none' }} onChange={onFileChange} accept=".pdf,.png,.jpg,.jpeg" />
          {fileToUpload && (
            <span className="vault-dropzone-selected"><Check size={12} /> {fileToUpload.name}</span>
          )}
        </label>
      </div>
    </div>
  );
};

export default PrevisionForm;
