// ============================================================
// FiscalForm — Formulario de perfil fiscal SAT
// Soporta la selección de RFC guardado o ingreso de uno nuevo,
// y adapta campos según Tipo de Persona (Física o Moral)
// ============================================================
import React, { useEffect, useState } from 'react';

const FiscalForm = ({ form, setForm, documentosExistentes }) => {
  const [selectedRfcOpt, setSelectedRfcOpt] = useState('nuevo');

  // Obtener la lista de RFCs únicos ya registrados en la base de datos
  const rfcsRegistrados = Array.from(
    new Set((documentosExistentes || []).map(d => d.rfc).filter(Boolean))
  );

  useEffect(() => {
    if (selectedRfcOpt === 'nuevo') {
      // Limpiar campos para nuevo registro manteniendo tipo_persona
      setForm(prev => ({
        tipo_persona: prev.tipo_persona || 'FISICA',
        rfc: '',
        contrasena_ciec: '',
        direccion_fiscal: '',
        efirma_llave: '',
        efirma_expira: '',
        obligaciones_fiscales: '',
        cfdis_recurrentes: ''
      }));
    } else {
      // Cargar datos del RFC seleccionado
      const encontrado = documentosExistentes.find(d => d.rfc === selectedRfcOpt);
      if (encontrado) {
        setForm({
          tipo_persona: encontrado.tipo_persona || 'FISICA',
          rfc: encontrado.rfc || '',
          contrasena_ciec: encontrado.contrasena_ciec || '',
          direccion_fiscal: encontrado.direccion_fiscal || '',
          efirma_llave: encontrado.efirma_llave || '',
          efirma_expira: encontrado.efirma_expira ? encontrado.efirma_expira.substring(0, 10) : '',
          obligaciones_fiscales: encontrado.obligaciones_fiscales || '',
          cfdis_recurrentes: encontrado.cfdis_recurrentes || ''
        });
      }
    }
  }, [selectedRfcOpt]);

  return (
    <div className="vault-form">
      <div className="vault-form-group">
        <label className="vault-label" htmlFor="fis-rfc-select">Selecciona un RFC *</label>
        <select
          id="fis-rfc-select"
          className="vault-input"
          value={selectedRfcOpt}
          onChange={(e) => setSelectedRfcOpt(e.target.value)}
        >
          <option value="nuevo">+ Agregar nuevo RFC</option>
          {rfcsRegistrados.map(rfc => (
            <option key={rfc} value={rfc}>{rfc}</option>
          ))}
        </select>
      </div>

      <div className="vault-form-row">
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fis-type">Tipo de Persona *</label>
          <select id="fis-type" className="vault-input"
            value={form.tipo_persona || 'FISICA'} 
            onChange={(e) => setForm({ ...form, tipo_persona: e.target.value })}
            disabled={selectedRfcOpt !== 'nuevo'}
          >
            <option value="FISICA">Persona Física</option>
            <option value="MORAL">Persona Moral</option>
          </select>
        </div>
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fis-rfc">RFC *</label>
          <input id="fis-rfc" type="text" className="vault-input"
            placeholder="Ej. AAA010101AAA"
            value={form.rfc || ''} 
            onChange={(e) => setForm({ ...form, rfc: e.target.value.toUpperCase() })} 
            required 
            disabled={selectedRfcOpt !== 'nuevo'}
          />
        </div>
      </div>

      <div className="vault-form-group">
        <label className="vault-label" htmlFor="fis-ciec">Contraseña SAT (CIEC) *</label>
        <input id="fis-ciec" type="password" className="vault-input"
          placeholder="••••••••"
          value={form.contrasena_ciec || ''} onChange={(e) => setForm({ ...form, contrasena_ciec: e.target.value })} required />
      </div>

      <div className="vault-form-group">
        <label className="vault-label" htmlFor="fis-dir">Dirección Fiscal Completa *</label>
        <textarea id="fis-dir" className="vault-input" rows={2}
          placeholder="Ej. Av. Reforma 123, Col. Centro"
          value={form.direccion_fiscal || ''} onChange={(e) => setForm({ ...form, direccion_fiscal: e.target.value })} required />
      </div>

      {form.tipo_persona === 'FISICA' ? (
        // Campos específicos de Persona Física
        <>
          <div className="vault-form-row">
            <div className="vault-form-group">
              <label className="vault-label" htmlFor="fis-efirma">Llave e.firma (.cer / .key) *</label>
              <input id="fis-efirma" type="text" className="vault-input"
                placeholder="Nombre o ruta de archivos"
                value={form.efirma_llave || ''} onChange={(e) => setForm({ ...form, efirma_llave: e.target.value })} required />
            </div>
            <div className="vault-form-group">
              <label className="vault-label" htmlFor="fis-exp">Expiración e.firma *</label>
              <input id="fis-exp" type="date" className="vault-input"
                value={form.efirma_expira || ''} onChange={(e) => setForm({ ...form, efirma_expira: e.target.value })} required />
            </div>
          </div>

          <div className="vault-form-group">
            <label className="vault-label" htmlFor="fis-obl">Obligaciones Fiscales *</label>
            <input id="fis-obl" type="text" className="vault-input"
              placeholder="Ej. Sueldos y salarios, Honorarios"
              value={form.obligaciones_fiscales || ''} onChange={(e) => setForm({ ...form, obligaciones_fiscales: e.target.value })} required />
          </div>

          <div className="vault-form-group">
            <label className="vault-label" htmlFor="fis-cfdis">CFDIs Recurrentes *</label>
            <input id="fis-cfdis" type="text" className="vault-input"
              placeholder="Ej. Telmex, CFÉ, Renta"
              value={form.cfdis_recurrentes || ''} onChange={(e) => setForm({ ...form, cfdis_recurrentes: e.target.value })} required />
          </div>
        </>
      ) : (
        // Campos específicos de Persona Moral (pueden ser similares o extenderse)
        <>
          <div className="vault-form-row">
            <div className="vault-form-group">
              <label className="vault-label" htmlFor="fis-representante">Nombre del Representante Legal *</label>
              <input id="fis-representante" type="text" className="vault-input"
                placeholder="Ej. Juan Pérez López"
                value={form.representante_legal || ''} onChange={(e) => setForm({ ...form, representante_legal: e.target.value })} required />
            </div>
            <div className="vault-form-group">
              <label className="vault-label" htmlFor="fis-razon">Razón Social *</label>
              <input id="fis-razon" type="text" className="vault-input"
                placeholder="Ej. Mi Empresa S.A. de C.V."
                value={form.razon_social || ''} onChange={(e) => setForm({ ...form, razon_social: e.target.value })} required />
            </div>
          </div>

          <div className="vault-form-group">
            <label className="vault-label" htmlFor="fis-notaria">Número de Acta Constitutiva / Notaria *</label>
            <input id="fis-notaria" type="text" className="vault-input"
              placeholder="Ej. Escritura Pública 4521"
              value={form.acta_constitutiva_num || ''} onChange={(e) => setForm({ ...form, acta_constitutiva_num: e.target.value })} required />
          </div>
        </>
      )}
    </div>
  );
};

export default FiscalForm;
