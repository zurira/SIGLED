// ============================================================
// BienesForm — Formulario completo según Figma
// Flujo: tipo_bien → subtipo → campos específicos (todo dentro del modal)
// ============================================================
import React from 'react';
import { Plus, Trash2, Upload, Check } from 'lucide-react';

const TIPOS_INMUEBLE = [
  { value: 'RESIDENCIAL', label: 'Residenciales (Casas, departamentos, lofts o villas)' },
  { value: 'COMERCIAL_INDUSTRIAL', label: 'Comerciales e Industriales (Locales, oficinas, bodegas)' },
  { value: 'TERRENOS_PARCELAS', label: 'Terrenos y Parcelas (Terrenos urbanos, ejidales o de uso forestal)' },
  { value: 'CONSTRUCCION_EN_PROCESO', label: 'Construcciones en proceso' },
];

const TIPOS_MUEBLE = [
  { value: 'VEHICULO', label: 'Vehículos' },
  { value: 'NO_VEHICULO', label: 'No Vehículos' },
];

const TIPOS_ARCHIVO_VEHICULO = [
  'Factura', 'Tarjeta de circulación', 'Tenencia', 'Verificación', 'Póliza de seguro',
];

// ─── Sub-componentes reutilizables ────────────────────────────────────────

const DireccionBlock = ({ form, setForm }) => (
  <>
    <p className="vault-section-title">Dirección de la propiedad</p>
    <div className="vault-form-row">
      <div className="vault-form-group">
        <label className="vault-label">Estado *</label>
        <input type="text" className="vault-input" placeholder="Ej. Morelos"
          value={form.estado || ''} onChange={e => setForm({ ...form, estado: e.target.value })} required />
      </div>
      <div className="vault-form-group">
        <label className="vault-label">Localidad *</label>
        <input type="text" className="vault-input" placeholder="Ej. Tlaltizapán"
          value={form.localidad || ''} onChange={e => setForm({ ...form, localidad: e.target.value })} required />
      </div>
    </div>
    <div className="vault-form-row">
      <div className="vault-form-group" style={{ flex: 3 }}>
        <label className="vault-label">Calle *</label>
        <input type="text" className="vault-input" placeholder="Ej. Av. Ferrocarril"
          value={form.calle || ''} onChange={e => setForm({ ...form, calle: e.target.value })} required />
      </div>
      <div className="vault-form-group" style={{ flex: 1 }}>
        <label className="vault-label">Número *</label>
        <input type="text" className="vault-input" placeholder="No. 5"
          value={form.numero || ''} onChange={e => setForm({ ...form, numero: e.target.value })} required />
      </div>
    </div>
    <div className="vault-form-group">
      <label className="vault-label">Indicaciones</label>
      <input type="text" className="vault-input" placeholder="Ej. Frente al hospital"
        value={form.indicaciones || ''} onChange={e => setForm({ ...form, indicaciones: e.target.value })} />
    </div>
  </>
);

const TogglePair = ({ label, value, onChange, optA, optB }) => (
  <div className="vault-form-group">
    <label className="vault-label">{label}</label>
    <div className="vault-toggle-pair">
      <button type="button"
        className={`vault-toggle-btn ${value === optA.value ? 'active' : ''}`}
        onClick={() => onChange(optA.value)}>{optA.label}</button>
      <button type="button"
        className={`vault-toggle-btn ${value === optB.value ? 'active' : ''}`}
        onClick={() => onChange(optB.value)}>{optB.label}</button>
    </div>
  </div>
);

const ServiciosBlock = ({ form, setForm, showPredialGas = true }) => {
  const servicios = [
    ['servicio_agua', '💧 Agua'],
    ['servicio_luz', '💡 Luz'],
    ['servicio_internet_tel', '📶 Internet/Telefonía'],
    ...(showPredialGas ? [['servicio_predial', '🏦 Predial'], ['servicio_gas', '🔥 Gas']] : []),
  ];
  return (
    <div className="vault-form-group">
      <label className="vault-label">Servicios disponibles *</label>
      <div className="vault-checkbox-grid">
        {servicios.map(([key, label]) => (
          <label key={key} className="vault-checkbox-item">
            <input type="checkbox" checked={!!form[key]}
              onChange={e => setForm({ ...form, [key]: e.target.checked })} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </div>
  );
};

const DropzoneBlock = ({ label, fileToUpload, onFileChange }) => (
  <div className="vault-form-group">
    <label className="vault-label">{label || 'Documento de propiedad *'}</label>
    <label className="vault-dropzone">
      <Upload size={24} className="vault-dropzone-icon" />
      <span className="vault-dropzone-text">Haz clic para subir un archivo</span>
      <span className="vault-dropzone-subtext">Soporta PDF, JPG, PNG (máx. 10MB)</span>
      <input type="file" style={{ display: 'none' }} onChange={onFileChange} accept=".pdf,.png,.jpg,.jpeg" />
      {fileToUpload && (
        <span className="vault-dropzone-selected"><Check size={12} /> {fileToUpload.name}</span>
      )}
    </label>
  </div>
);

// ─── Componente principal ─────────────────────────────────────────────────
const BienesForm = ({ form, setForm, fileToUpload, onFileChange, sucesores, setSucesores }) => {
  const { tipo_bien, tipo_bienes_inmuebles, tipo_bienes_muebles } = form;

  const addSucesor = () => setSucesores([...sucesores, { nombre: '' }]);
  const removeSucesor = (idx) => setSucesores(sucesores.filter((_, i) => i !== idx));
  const changeSucesor = (idx, val) => {
    const list = [...sucesores]; list[idx].nombre = val; setSucesores(list);
  };

  const handleTipoBienChange = (e) => {
    setForm({ ...form, tipo_bien: e.target.value, tipo_bienes_inmuebles: '', tipo_bienes_muebles: '' });
    setSucesores([]);
  };

  return (
    <div className="vault-form">
      {/* ── Selector principal ──────────────── */}
      <div className="vault-form-group">
        <label className="vault-label" htmlFor="bien-tipo">Tipo de bien *</label>
        <select id="bien-tipo" className="vault-input" value={tipo_bien || ''}
          onChange={handleTipoBienChange} required>
          <option value="" disabled>Selecciona un opción...</option>
          <option value="INMUEBLE">Inmueble</option>
          <option value="MUEBLE">Mueble</option>
        </select>
      </div>

      {/* ── Subtipo Inmueble ─────────────────── */}
      {tipo_bien === 'INMUEBLE' && (
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="bien-subtipo-in">Tipo de bienes inmuebles *</label>
          <select id="bien-subtipo-in" className="vault-input" value={tipo_bienes_inmuebles || ''}
            onChange={e => setForm({ ...form, tipo_bienes_inmuebles: e.target.value })} required>
            <option value="" disabled>Selecciona una opción...</option>
            {TIPOS_INMUEBLE.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      )}

      {/* ── Subtipo Mueble ───────────────────── */}
      {tipo_bien === 'MUEBLE' && (
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="bien-subtipo-mu">Tipo de bienes muebles *</label>
          <select id="bien-subtipo-mu" className="vault-input" value={tipo_bienes_muebles || ''}
            onChange={e => setForm({ ...form, tipo_bienes_muebles: e.target.value })} required>
            <option value="" disabled>Selecciona una opción...</option>
            {TIPOS_MUEBLE.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      )}

      {/* ══ INMUEBLE RESIDENCIAL ══════════════════════════════════════════ */}
      {tipo_bien === 'INMUEBLE' && tipo_bienes_inmuebles === 'RESIDENCIAL' && (
        <>
          <div className="vault-form-group">
            <label className="vault-label">Título o nombre de la Propiedad *</label>
            <input type="text" className="vault-input" placeholder="Ej. Casa en la playa"
              value={form.titulo_propiedad || ''} onChange={e => setForm({ ...form, titulo_propiedad: e.target.value })} required />
          </div>
          <DireccionBlock form={form} setForm={setForm} />
          <TogglePair label="Tipo de dueño *"
            value={form.tipo_dueno || 'UNICO_DUENO'} onChange={v => setForm({ ...form, tipo_dueno: v })}
            optA={{ value: 'UNICO_DUENO', label: 'Único dueño' }}
            optB={{ value: 'COPROPIEDAD', label: 'Copropiedad' }} />
          <TogglePair label="Propiedad arrendada"
            value={form.arrendada ? 'SI' : 'NO'} onChange={v => setForm({ ...form, arrendada: v === 'SI' })}
            optA={{ value: 'NO', label: 'No' }}
            optB={{ value: 'SI', label: 'Sí' }} />
          <DropzoneBlock label="Documento de propiedad *" fileToUpload={fileToUpload} onFileChange={onFileChange} />
          <ServiciosBlock form={form} setForm={setForm} showPredialGas={true} />
        </>
      )}

      {/* ══ INMUEBLE COMERCIAL / INDUSTRIAL ══════════════════════════════ */}
      {tipo_bien === 'INMUEBLE' && tipo_bienes_inmuebles === 'COMERCIAL_INDUSTRIAL' && (
        <>
          <div className="vault-form-group">
            <label className="vault-label">Título o nombre de la Propiedad *</label>
            <input type="text" className="vault-input" placeholder="Ej. Negocio de postres"
              value={form.titulo_propiedad || ''} onChange={e => setForm({ ...form, titulo_propiedad: e.target.value })} required />
          </div>
          <div className="vault-form-group">
            <label className="vault-label">Tipo de actividad *</label>
            <input type="text" className="vault-input" placeholder="Ej. Comercio"
              value={form.tipo_actividad || ''} onChange={e => setForm({ ...form, tipo_actividad: e.target.value })} required />
          </div>
          <DireccionBlock form={form} setForm={setForm} />
          <TogglePair label="Tipo de dueño *"
            value={form.tipo_dueno || 'UNICO_DUENO'} onChange={v => setForm({ ...form, tipo_dueno: v })}
            optA={{ value: 'UNICO_DUENO', label: 'Único dueño' }}
            optB={{ value: 'COPROPIEDAD', label: 'Copropiedad' }} />
          <TogglePair label="Propiedad arrendada"
            value={form.arrendada ? 'SI' : 'NO'} onChange={v => setForm({ ...form, arrendada: v === 'SI' })}
            optA={{ value: 'NO', label: 'No' }}
            optB={{ value: 'SI', label: 'Sí' }} />
          <DropzoneBlock label="Documento de propiedad *" fileToUpload={fileToUpload} onFileChange={onFileChange} />
          <ServiciosBlock form={form} setForm={setForm} showPredialGas={false} />
        </>
      )}

      {/* ══ INMUEBLE TERRENOS / PARCELAS ═════════════════════════════════ */}
      {tipo_bien === 'INMUEBLE' && tipo_bienes_inmuebles === 'TERRENOS_PARCELAS' && (
        <>
          <div className="vault-form-group">
            <label className="vault-label">Título o nombre de la Propiedad *</label>
            <input type="text" className="vault-input" placeholder="Ej. Parcela de caña"
              value={form.titulo_propiedad || ''} onChange={e => setForm({ ...form, titulo_propiedad: e.target.value })} required />
          </div>
          <DireccionBlock form={form} setForm={setForm} />
          {/* Sucesores */}
          <div className="vault-subtable">
            <div className="vault-subtable-header">
              <span className="vault-subtable-title">Sucesores</span>
              <button type="button" className="vault-btn-add-row" onClick={addSucesor}>
                <Plus size={14} /> Agregar
              </button>
            </div>
            {sucesores.map((s, idx) => (
              <div key={idx} className="vault-row-item">
                <input type="text" className="vault-input" placeholder="Nombre completo"
                  value={s.nombre} onChange={e => changeSucesor(idx, e.target.value)} />
                <button type="button" className="vault-btn-remove" onClick={() => removeSucesor(idx)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
          <DropzoneBlock label="Documento de propiedad (Certificado parcelario, posesión, escrituras) *"
            fileToUpload={fileToUpload} onFileChange={onFileChange} />
          <ServiciosBlock form={form} setForm={setForm} showPredialGas={true} />
        </>
      )}

      {/* ══ INMUEBLE CONSTRUCCIÓN EN PROCESO ════════════════════════════ */}
      {tipo_bien === 'INMUEBLE' && tipo_bienes_inmuebles === 'CONSTRUCCION_EN_PROCESO' && (
        <>
          <div className="vault-form-group">
            <label className="vault-label">Título o nombre de la Propiedad *</label>
            <input type="text" className="vault-input" placeholder="Ej. Construcción de casa en Cuernavaca"
              value={form.titulo_propiedad || ''} onChange={e => setForm({ ...form, titulo_propiedad: e.target.value })} required />
          </div>
          <div className="vault-form-group">
            <label className="vault-label">Tipo de obra *</label>
            <input type="text" className="vault-input" placeholder="Ej. Construcción"
              value={form.tipo_obra || ''} onChange={e => setForm({ ...form, tipo_obra: e.target.value })} required />
          </div>
          <DireccionBlock form={form} setForm={setForm} />
          <DropzoneBlock label="Documento de propiedad *" fileToUpload={fileToUpload} onFileChange={onFileChange} />
        </>
      )}

      {/* ══ MUEBLE — VEHÍCULO ═══════════════════════════════════════════ */}
      {tipo_bien === 'MUEBLE' && tipo_bienes_muebles === 'VEHICULO' && (
        <>
          <div className="vault-form-row">
            <div className="vault-form-group">
              <label className="vault-label">Marca *</label>
              <input type="text" className="vault-input" placeholder="Ej. Chevrolet"
                value={form.marca || ''} onChange={e => setForm({ ...form, marca: e.target.value })} required />
            </div>
            <div className="vault-form-group">
              <label className="vault-label">Modelo / Año *</label>
              <input type="text" className="vault-input" placeholder="Ej. Silverado 1987"
                value={form.modelo_anio || ''} onChange={e => setForm({ ...form, modelo_anio: e.target.value })} required />
            </div>
          </div>
          <div className="vault-form-row">
            <div className="vault-form-group">
              <label className="vault-label">Placas *</label>
              <input type="text" className="vault-input" placeholder="Ej. AAC-123"
                value={form.placas || ''} onChange={e => setForm({ ...form, placas: e.target.value })} required />
            </div>
            <div className="vault-form-group">
              <label className="vault-label">Número de serie *</label>
              <input type="text" className="vault-input" maxLength={17} placeholder="Ej. N5R4521MJFK"
                value={form.numero_serie || ''} onChange={e => setForm({ ...form, numero_serie: e.target.value })} required />
            </div>
          </div>
          <div className="vault-form-group">
            <label className="vault-label">Póliza de seguro</label>
            <input type="text" className="vault-input" placeholder="#000154"
              value={form.poliza_seguro_vehicular || ''} onChange={e => setForm({ ...form, poliza_seguro_vehicular: e.target.value })} />
          </div>
          <div className="vault-form-group">
            <label className="vault-label">Archivo a subir *</label>
            <select className="vault-input" value={form.tipo_archivo_vehiculo || ''}
              onChange={e => setForm({ ...form, tipo_archivo_vehiculo: e.target.value })}>
              <option value="" disabled>Selecciona una opción...</option>
              {TIPOS_ARCHIVO_VEHICULO.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <DropzoneBlock label="Subir archivo seleccionado *" fileToUpload={fileToUpload} onFileChange={onFileChange} />
        </>
      )}

      {/* ══ MUEBLE — NO VEHÍCULO ═════════════════════════════════════════ */}
      {tipo_bien === 'MUEBLE' && tipo_bienes_muebles === 'NO_VEHICULO' && (
        <>
          <div className="vault-form-group">
            <label className="vault-label">Función</label>
            <input type="text" className="vault-input" placeholder="Ej. Electrodoméstico"
              value={form.funcion || ''} onChange={e => setForm({ ...form, funcion: e.target.value })} />
          </div>
          <div className="vault-form-row">
            <div className="vault-form-group">
              <label className="vault-label">Marca</label>
              <input type="text" className="vault-input" placeholder="Ej. Chevrolet"
                value={form.marca || ''} onChange={e => setForm({ ...form, marca: e.target.value })} />
            </div>
            <div className="vault-form-group">
              <label className="vault-label">Modelo / Año</label>
              <input type="text" className="vault-input" placeholder="Ej. Silverado 1987"
                value={form.modelo_anio || ''} onChange={e => setForm({ ...form, modelo_anio: e.target.value })} />
            </div>
          </div>
          <div className="vault-form-group">
            <label className="vault-label">Número de serie</label>
            <input type="text" className="vault-input" placeholder="Ej. N5R4521MJFK"
              value={form.numero_serie || ''} onChange={e => setForm({ ...form, numero_serie: e.target.value })} />
          </div>
          <div className="vault-form-group">
            <label className="vault-label">Descripción</label>
            <input type="text" className="vault-input"
              value={form.descripcion || ''} onChange={e => setForm({ ...form, descripcion: e.target.value })} />
          </div>
          <DropzoneBlock label="Archivo a subir (factura, manuales) *" fileToUpload={fileToUpload} onFileChange={onFileChange} />
        </>
      )}
    </div>
  );
};

export default BienesForm;
