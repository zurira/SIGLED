// ============================================================
// FinanzasForm — Formulario de cuentas bancarias y finanzas
// Soporta cuentas bancarias, credenciales y dos tipos de inversiones
// (CETES y Bursátiles) según requerimientos y Figma.
// ============================================================
import React, { useState } from 'react';
import { Trash2, Plus, Eye, EyeOff } from 'lucide-react';

const TIPOS_CUENTA = [
  { id: '1', label: 'Cuenta de Ahorro' },
  { id: '2', label: 'Cuenta de Nómina' },
  { id: '3', label: 'Cuenta de Cheques' },
  { id: '4', label: 'Tarjeta de Crédito' },
  { id: '5', label: 'Inversión' },
  { id: '6', label: 'Otra' },
];

const FinanzasForm = ({ form, setForm, beneficiarios, setBeneficiarios, inversiones, setInversiones }) => {
  const [showPassMovil, setShowPassMovil] = useState(false);
  const [showPassPC, setShowPassPC] = useState(false);
  const [showPassInv, setShowPassInv] = useState({});

  // Operaciones de Beneficiarios (Cuenta Bancaria Principal)
  const addBeneficiario = () => setBeneficiarios([...beneficiarios, { nombre: '', parentesco: '', porcentaje: '' }]);
  const removeBeneficiario = (idx) => setBeneficiarios(beneficiarios.filter((_, i) => i !== idx));
  const changeBeneficiario = (idx, field, val) => {
    const list = [...beneficiarios];
    list[idx][field] = val;
    setBeneficiarios(list);
  };

  // Operaciones de Inversiones
  const addInversion = () => {
    setInversiones([
      ...inversiones,
      {
        tipo_registro: 'CETES', // 'CETES' o 'BURSATIL'
        tipo_inversion: 'ETF',  // Para bursátiles: ETF, Acciones, Fondos, Bonos, etc.
        nombre_portafolio: '',
        usuario: '',
        contrasena: '',
        valor_estimado: '',
        clave_inversion: '',
        correo_asociado: '',
        telefono_asociado: '',
        tarjeta_asociada: 'DEBITO', // 'DEBITO' o 'CREDITO'
        beneficiarios: []
      }
    ]);
  };

  const removeInversion = (idx) => setInversiones(inversiones.filter((_, i) => i !== idx));

  const changeInversion = (idx, field, val) => {
    const list = [...inversiones];
    list[idx] = { ...list[idx], [field]: val };
    setInversiones(list);
  };

  // Operaciones de Beneficiarios específicos de una inversión
  const addBeneficiarioInversion = (invIdx) => {
    const list = [...inversiones];
    const benList = list[invIdx].beneficiarios ? [...list[invIdx].beneficiarios] : [];
    benList.push({ nombre: '', parentesco: '', porcentaje: '' });
    list[invIdx].beneficiarios = benList;
    setInversiones(list);
  };

  const removeBeneficiarioInversion = (invIdx, benIdx) => {
    const list = [...inversiones];
    list[invIdx].beneficiarios = list[invIdx].beneficiarios.filter((_, i) => i !== benIdx);
    setInversiones(list);
  };

  const changeBeneficiarioInversion = (invIdx, benIdx, field, val) => {
    const list = [...inversiones];
    const benList = [...list[invIdx].beneficiarios];
    benList[benIdx][field] = val;
    list[invIdx].beneficiarios = benList;
    setInversiones(list);
  };

  const toggleShowPassInv = (idx) => {
    setShowPassInv(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="vault-form">
      <h4 className="vault-section-title">Cuenta bancaria</h4>
      
      <div className="vault-form-group">
        <label className="vault-label" htmlFor="fin-tipo-cuenta">Tipo de cuenta *</label>
        <select
          id="fin-tipo-cuenta"
          className="vault-input"
          value={form.tipo_cuenta_id || '1'}
          onChange={(e) => setForm({ ...form, tipo_cuenta_id: e.target.value })}
          required
        >
          {TIPOS_CUENTA.map(t => (
            <option key={t.id} value={t.id}>{t.label}</option>
          ))}
        </select>
      </div>

      <div className="vault-form-row">
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fin-banco">Nombre del Banco *</label>
          <input id="fin-banco" type="text" className="vault-input"
            placeholder="Ej. J.P. Morgan Chase"
            value={form.banco || ''} onChange={(e) => setForm({ ...form, banco: e.target.value })} required />
        </div>
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fin-cuenta">Número de Cuenta *</label>
          <input id="fin-cuenta" type="text" className="vault-input"
            placeholder="**** **** **** 4590"
            value={form.numero_cuenta || ''} onChange={(e) => setForm({ ...form, numero_cuenta: e.target.value })} required />
        </div>
      </div>

      <div className="vault-form-group">
        <label className="vault-label" htmlFor="fin-clabe">Número de CLABE (18 dígitos) *</label>
        <input id="fin-clabe" type="text" maxLength={18} className="vault-input"
          placeholder="Ej. 1381 8000 0000 0000 00"
          value={form.clabe || ''} onChange={(e) => setForm({ ...form, clabe: e.target.value })} required />
      </div>

      <div className="vault-form-row">
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fin-mail">Correo electrónico asociado *</label>
          <input id="fin-mail" type="email" className="vault-input"
            placeholder="correo@ejemplo.com"
            value={form.correo_asociado || ''} onChange={(e) => setForm({ ...form, correo_asociado: e.target.value })} required />
        </div>
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fin-tel">Número de teléfono asociado *</label>
          <input id="fin-tel" type="tel" className="vault-input"
            placeholder="Ej. 734 854 7584"
            value={form.telefono_asociado || ''} onChange={(e) => setForm({ ...form, telefono_asociado: e.target.value })} required />
        </div>
      </div>

      <h4 className="vault-section-title" style={{ marginTop: '24px' }}>Dispositivo Móvil</h4>
      <div className="vault-form-row">
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fin-muser">Usuario</label>
          <input id="fin-muser" type="text" className="vault-input" placeholder="Usuario"
            value={form.usuario_movil || ''} onChange={(e) => setForm({ ...form, usuario_movil: e.target.value })} />
        </div>
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fin-mpass">Contraseña de Seguridad</label>
          <div style={{ position: 'relative' }}>
            <input id="fin-mpass" type={showPassMovil ? "text" : "password"} className="vault-input" placeholder="••••••••"
              value={form.contrasena_movil || ''} onChange={(e) => setForm({ ...form, contrasena_movil: e.target.value })} />
            <button type="button" className="vault-btn-eye" onClick={() => setShowPassMovil(!showPassMovil)}>
              {showPassMovil ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
      </div>

      <h4 className="vault-section-title" style={{ marginTop: '20px' }}>Dispositivo PC</h4>
      <div className="vault-form-row">
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fin-pcuser">Usuario</label>
          <input id="fin-pcuser" type="text" className="vault-input" placeholder="Usuario"
            value={form.usuario_pc || ''} onChange={(e) => setForm({ ...form, usuario_pc: e.target.value })} />
        </div>
        <div className="vault-form-group">
          <label className="vault-label" htmlFor="fin-pcpass">Contraseña de Seguridad</label>
          <div style={{ position: 'relative' }}>
            <input id="fin-pcpass" type={showPassPC ? "text" : "password"} className="vault-input" placeholder="••••••••"
              value={form.contrasena_pc || ''} onChange={(e) => setForm({ ...form, contrasena_pc: e.target.value })} />
            <button type="button" className="vault-btn-eye" onClick={() => setShowPassPC(!showPassPC)}>
              {showPassPC ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
      </div>

      <h4 className="vault-section-title" style={{ marginTop: '24px' }}>Tarjetas Asociadas</h4>
      <div className="vault-form-row">
        <div className="vault-form-group">
          <label className="vault-label" style={{ color: '#2563eb' }}>Débito</label>
          <input type="text" className="vault-input" placeholder="Número de tarjeta"
            value={form.tarjeta_debito_num || ''} onChange={(e) => setForm({ ...form, tarjeta_debito_num: e.target.value })} />
          <input type="text" className="vault-input" style={{ marginTop: '8px' }} placeholder="Vencimiento (MM/AA)"
            value={form.tarjeta_debito_vence || ''} onChange={(e) => setForm({ ...form, tarjeta_debito_vence: e.target.value })} />
        </div>
        <div className="vault-form-group">
          <label className="vault-label" style={{ color: '#2563eb' }}>Crédito</label>
          <input type="text" className="vault-input" placeholder="Número de tarjeta"
            value={form.tarjeta_credito_num || ''} onChange={(e) => setForm({ ...form, tarjeta_credito_num: e.target.value })} />
          <input type="text" className="vault-input" style={{ marginTop: '8px' }} placeholder="Vencimiento (MM/AA)"
            value={form.tarjeta_credito_vence || ''} onChange={(e) => setForm({ ...form, tarjeta_credito_vence: e.target.value })} />
        </div>
      </div>

      {/* Beneficiarios Cuenta Bancaria Principal */}
      <div className="vault-subtable" style={{ marginTop: '20px' }}>
        <div className="vault-subtable-header">
          <span className="vault-subtable-title">Beneficiarios de la cuenta bancaria *</span>
          <button type="button" className="vault-btn-add-row" onClick={addBeneficiario}>
            <Plus size={14} /> Agregar
          </button>
        </div>
        {beneficiarios.map((b, idx) => (
          <div key={idx} className="vault-row-item">
            <input type="text" className="vault-input" placeholder="Nombre Completo"
              style={{ flex: 2 }} value={b.nombre}
              onChange={(e) => changeBeneficiario(idx, 'nombre', e.target.value)} required />
            <input type="text" className="vault-input" placeholder="Parentesco"
              style={{ flex: 1 }} value={b.parentesco}
              onChange={(e) => changeBeneficiario(idx, 'parentesco', e.target.value)} required />
            <input type="number" className="vault-input" placeholder="%" style={{ flex: '0 0 60px' }}
              value={b.porcentaje} onChange={(e) => changeBeneficiario(idx, 'porcentaje', e.target.value)} required />
            <button type="button" className="vault-btn-remove" onClick={() => removeBeneficiario(idx)}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Inversiones Asociadas (CETES / Bursátiles) */}
      <div className="vault-subtable" style={{ marginTop: '20px' }}>
        <div className="vault-subtable-header">
          <span className="vault-subtable-title">Inversiones asociadas</span>
          <button type="button" className="vault-btn-add-row" onClick={addInversion}>
            <Plus size={14} /> Añadir inversión
          </button>
        </div>
        
        {inversiones.map((inv, idx) => (
          <div key={idx} className="inversion-block-item" style={{ borderBottom: '1px dashed #cbd5e1', paddingBottom: '16px', marginBottom: '16px' }}>
            <div className="vault-form-row" style={{ marginBottom: '12px' }}>
              <div className="vault-form-group">
                <label className="vault-label">Tipo de inversión *</label>
                <select
                  className="vault-input"
                  value={inv.tipo_registro}
                  onChange={(e) => changeInversion(idx, 'tipo_registro', e.target.value)}
                >
                  <option value="CETES">CETES</option>
                  <option value="BURSATIL">Inversiones bursátiles</option>
                </select>
              </div>
              <div className="vault-form-group" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                <button type="button" className="vault-btn-remove" onClick={() => removeInversion(idx)} style={{ color: '#ef4444' }}>
                  <Trash2 size={16} /> Eliminar inversión
                </button>
              </div>
            </div>

            {inv.tipo_registro === 'CETES' ? (
              // CETES Form Flow
              <>
                <div className="vault-form-row">
                  <div className="vault-form-group">
                    <label className="vault-label">Usuario *</label>
                    <input type="text" className="vault-input" placeholder="Usuario"
                      value={inv.usuario || ''} onChange={(e) => changeInversion(idx, 'usuario', e.target.value)} required />
                  </div>
                  <div className="vault-form-group">
                    <label className="vault-label">Contraseña de Seguridad *</label>
                    <div style={{ position: 'relative' }}>
                      <input type={showPassInv[idx] ? "text" : "password"} className="vault-input" placeholder="password123"
                        value={inv.contrasena || ''} onChange={(e) => changeInversion(idx, 'contrasena', e.target.value)} required />
                      <button type="button" className="vault-btn-eye" onClick={() => toggleShowPassInv(idx)}>
                        {showPassInv[idx] ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="vault-form-row">
                  <div className="vault-form-group">
                    <label className="vault-label">Correo electrónico asociado *</label>
                    <input type="email" className="vault-input" placeholder="correo@ejemplo.com"
                      value={inv.correo_asociado || ''} onChange={(e) => changeInversion(idx, 'correo_asociado', e.target.value)} required />
                  </div>
                  <div className="vault-form-group">
                    <label className="vault-label">Número de teléfono asociado *</label>
                    <input type="tel" className="vault-input" placeholder="Ej. 734 854 7584"
                      value={inv.telefono_asociado || ''} onChange={(e) => changeInversion(idx, 'telefono_asociado', e.target.value)} required />
                  </div>
                </div>

                <div className="vault-form-group">
                  <label className="vault-label">Tarjeta asociada *</label>
                  <div className="vault-toggle-pair" style={{ width: '120px' }}>
                    <button type="button" className={`vault-toggle-btn ${inv.tarjeta_asociada === 'DEBITO' ? 'active' : ''}`}
                      onClick={() => changeInversion(idx, 'tarjeta_asociada', 'DEBITO')}>Débito</button>
                    <button type="button" className={`vault-toggle-btn ${inv.tarjeta_asociada === 'CREDITO' ? 'active' : ''}`}
                      onClick={() => changeInversion(idx, 'tarjeta_asociada', 'CREDITO')}>Crédito</button>
                  </div>
                </div>
              </>
            ) : (
              // BURSATILES Form Flow
              <>
                <div className="vault-form-row">
                  <div className="vault-form-group">
                    <label className="vault-label">Tipo de inversión bursátil *</label>
                    <select
                      className="vault-input"
                      value={inv.tipo_inversion || 'ETF'}
                      onChange={(e) => changeInversion(idx, 'tipo_inversion', e.target.value)}
                    >
                      <option value="ETF">ETF</option>
                      <option value="ACCIONES">Acciones</option>
                      <option value="FONDOS">Fondos</option>
                      <option value="BONOS">Bonos</option>
                    </select>
                  </div>
                  <div className="vault-form-group">
                    <label className="vault-label">Nombre del portafolio/Fondo *</label>
                    <input type="text" className="vault-input" placeholder="Ej. Portafolio Global A"
                      value={inv.nombre_portafolio || ''} onChange={(e) => changeInversion(idx, 'nombre_portafolio', e.target.value)} required />
                  </div>
                </div>

                <div className="vault-form-row">
                  <div className="vault-form-group">
                    <label className="vault-label">Usuario *</label>
                    <input type="text" className="vault-input" placeholder="Usuario"
                      value={inv.usuario || ''} onChange={(e) => changeInversion(idx, 'usuario', e.target.value)} required />
                  </div>
                  <div className="vault-form-group">
                    <label className="vault-label">Contraseña *</label>
                    <div style={{ position: 'relative' }}>
                      <input type={showPassInv[idx] ? "text" : "password"} className="vault-input" placeholder="password123"
                        value={inv.contrasena || ''} onChange={(e) => changeInversion(idx, 'contrasena', e.target.value)} required />
                      <button type="button" className="vault-btn-eye" onClick={() => toggleShowPassInv(idx)}>
                        {showPassInv[idx] ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="vault-form-row">
                  <div className="vault-form-group">
                    <label className="vault-label">Valor Estimado *</label>
                    <input type="number" step="0.01" className="vault-input" placeholder="$0.00"
                      value={inv.valor_estimado || ''} onChange={(e) => changeInversion(idx, 'valor_estimado', e.target.value)} required />
                  </div>
                  <div className="vault-form-group">
                    <label className="vault-label">Clave de Inversión *</label>
                    <input type="text" className="vault-input" placeholder="ID de transacción o contrato"
                      value={inv.clave_inversion || ''} onChange={(e) => changeInversion(idx, 'clave_inversion', e.target.value)} required />
                  </div>
                </div>

                <div className="vault-form-row">
                  <div className="vault-form-group">
                    <label className="vault-label">Correo electrónico asociado *</label>
                    <input type="email" className="vault-input" placeholder="correo@ejemplo.com"
                      value={inv.correo_asociado || ''} onChange={(e) => changeInversion(idx, 'correo_asociado', e.target.value)} required />
                  </div>
                  <div className="vault-form-group">
                    <label className="vault-label">Número de teléfono asociado *</label>
                    <input type="tel" className="vault-input" placeholder="Ej. 734 854 7584"
                      value={inv.telefono_asociado || ''} onChange={(e) => changeInversion(idx, 'telefono_asociado', e.target.value)} required />
                  </div>
                </div>

                <div className="vault-form-group">
                  <label className="vault-label">Tarjeta asociada *</label>
                  <div className="vault-toggle-pair" style={{ width: '120px' }}>
                    <button type="button" className={`vault-toggle-btn ${inv.tarjeta_asociada === 'DEBITO' ? 'active' : ''}`}
                      onClick={() => changeInversion(idx, 'tarjeta_asociada', 'DEBITO')}>Débito</button>
                    <button type="button" className={`vault-toggle-btn ${inv.tarjeta_asociada === 'CREDITO' ? 'active' : ''}`}
                      onClick={() => changeInversion(idx, 'tarjeta_asociada', 'CREDITO')}>Crédito</button>
                  </div>
                </div>
              </>
            )}

            {/* Beneficiarios específicos de esta inversión (lista dinámica) */}
            <div className="vault-subtable" style={{ marginTop: '14px', backgroundColor: '#f1f5f9' }}>
              <div className="vault-subtable-header">
                <span className="vault-subtable-title" style={{ fontSize: '12px' }}>Beneficiarios de la Inversión *</span>
                <button type="button" className="vault-btn-add-row" onClick={() => addBeneficiarioInversion(idx)} style={{ fontSize: '11px', padding: '2px 8px' }}>
                  <Plus size={12} /> Agregar
                </button>
              </div>
              {(inv.beneficiarios || []).map((ben, benIdx) => (
                <div key={benIdx} className="vault-row-item">
                  <input type="text" className="vault-input" placeholder="Nombre completo"
                    value={ben.nombre} onChange={(e) => changeBeneficiarioInversion(idx, benIdx, 'nombre', e.target.value)} required />
                  <button type="button" className="vault-btn-remove" onClick={() => removeBeneficiarioInversion(idx, benIdx)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
              {(!inv.beneficiarios || inv.beneficiarios.length === 0) && (
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>No hay beneficiarios agregados.</span>
              )}
            </div>

          </div>
        ))}
      </div>
    </div>
  );
};

export default FinanzasForm;
