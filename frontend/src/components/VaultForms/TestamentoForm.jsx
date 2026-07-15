// ============================================================
// TestamentoForm — Formulario para Registro de Testamentos
// ============================================================
import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

const TIPOS_TESTAMENTO = [
  { value: 'PUBLICO_ABIERTO', label: 'Público Abierto (Recomendado)' },
  { value: 'PUBLICO_CERRADO', label: 'Público Cerrado' },
  { value: 'OLOGRAFO', label: 'Ológrafo (Escrito a mano)' },
  { value: 'SIMPLIFICADO', label: 'Testamento Simplificado' },
  { value: 'OTRO', label: 'Otro' },
];

const TestamentoForm = ({ form, setForm, herederos, setHerederos, albaceas, setAlbaceas }) => {
  const addHeredero = () => setHerederos([...herederos, { nombre: '', parentesco: '', asignacion: '' }]);
  const removeHeredero = (idx) => setHerederos(herederos.filter((_, i) => i !== idx));
  const changeHeredero = (idx, field, val) => {
    const list = [...herederos];
    list[idx][field] = val;
    setHerederos(list);
  };

  const addAlbacea = () => setAlbaceas([...albaceas, { nombre: '', telefono: '' }]);
  const removeAlbacea = (idx) => setAlbaceas(albaceas.filter((_, i) => i !== idx));
  const changeAlbacea = (idx, field, val) => {
    const list = [...albaceas];
    list[idx][field] = val;
    setAlbaceas(list);
  };

  return (
    <div className="vault-form">
      <div className="vault-form-group">
        <label className="vault-label" htmlFor="test-tipo">Tipo de testamento *</label>
        <select id="test-tipo" className="vault-input"
          value={form.tipo_testamento || 'PUBLICO_ABIERTO'} 
          onChange={(e) => setForm({ ...form, tipo_testamento: e.target.value })} 
          required
        >
          {TIPOS_TESTAMENTO.map(t => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      <div className="vault-form-row">
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="test-notario">Nombre del Notario *</label>
          <input id="test-notario" type="text" className="vault-input" placeholder="Lic. Juan Carlos"
            value={form.notario_nombre || ''} onChange={(e) => setForm({ ...form, notario_nombre: e.target.value })} required />
        </div>
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="test-num-notaria">Número de Notaría *</label>
          <input id="test-num-notaria" type="text" className="vault-input" placeholder="Ej. Notaría Pública No. 4"
            value={form.notaria_numero || ''} onChange={(e) => setForm({ ...form, notaria_numero: e.target.value })} required />
        </div>
      </div>

      <div className="vault-form-row">
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="test-lugar">Ciudad / Estado *</label>
          <input id="test-lugar" type="text" className="vault-input" placeholder="Ej. Cuernavaca, Morelos"
            value={form.lugar_firma || ''} onChange={(e) => setForm({ ...form, lugar_firma: e.target.value })} required />
        </div>
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="test-fecha">Fecha de firma *</label>
          <input id="test-fecha" type="date" className="vault-input"
            value={form.fecha_firma || ''} onChange={(e) => setForm({ ...form, fecha_firma: e.target.value })} required />
        </div>
      </div>

      <div className="vault-form-group">
        <label className="vault-label" htmlFor="test-instrumento">Número de Instrumento / Escritura *</label>
        <input id="test-instrumento" type="text" className="vault-input" placeholder="Ej. Escritura No. 12,345"
          value={form.instrumento_numero || ''} onChange={(e) => setForm({ ...form, instrumento_numero: e.target.value })} required />
      </div>

      {/* Herederos */}
      <div className="vault-subtable" style={{ marginTop: '16px' }}>
        <div className="vault-subtable-header">
          <span className="vault-subtable-title">Herederos asignados *</span>
          <button type="button" className="vault-btn-add-row" onClick={addHeredero}>
            <Plus size={14} /> Agregar
          </button>
        </div>
        {herederos.map((h, idx) => (
          <div key={idx} className="vault-row-item">
            <input type="text" className="vault-input" placeholder="Nombre completo" style={{ flex: 2 }}
              value={h.nombre} onChange={(e) => changeHeredero(idx, 'nombre', e.target.value)} required />
            <input type="text" className="vault-input" placeholder="Parentesco" style={{ flex: 1 }}
              value={h.parentesco} onChange={(e) => changeHeredero(idx, 'parentesco', e.target.value)} required />
            <input type="text" className="vault-input" placeholder="% o Asignación" style={{ flex: 1.5 }}
              value={h.asignacion} onChange={(e) => changeHeredero(idx, 'asignacion', e.target.value)} required />
            <button type="button" className="vault-btn-remove" onClick={() => removeHeredero(idx)}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {herederos.length === 0 && (
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>No hay herederos declarados.</span>
        )}
      </div>

      {/* Albaceas */}
      <div className="vault-subtable" style={{ marginTop: '16px' }}>
        <div className="vault-subtable-header">
          <span className="vault-subtable-title">Albaceas designados</span>
          <button type="button" className="vault-btn-add-row" onClick={addAlbacea}>
            <Plus size={14} /> Agregar
          </button>
        </div>
        {albaceas.map((a, idx) => (
          <div key={idx} className="vault-row-item">
            <input type="text" className="vault-input" placeholder="Nombre completo" style={{ flex: 2 }}
              value={a.nombre} onChange={(e) => changeAlbacea(idx, 'nombre', e.target.value)} required />
            <input type="tel" className="vault-input" placeholder="Teléfono" style={{ flex: 1.5 }}
              value={a.telefono} onChange={(e) => changeAlbacea(idx, 'telefono', e.target.value)} />
            <button type="button" className="vault-btn-remove" onClick={() => removeAlbacea(idx)}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {albaceas.length === 0 && (
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>No hay albaceas declarados.</span>
        )}
      </div>

      <div className="vault-form-group">
        <label className="vault-label" htmlFor="test-notas">Notas / Instrucciones adicionales (Opcional)</label>
        <textarea id="test-notas" className="vault-input" rows={2} placeholder="Ej. El testamento se encuentra resguardado en la caja de seguridad."
          value={form.notas || ''} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
      </div>
    </div>
  );
};

export default TestamentoForm;
