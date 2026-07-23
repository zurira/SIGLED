// ============================================================
// FinanzasConsultaModal — Vista de consulta para cuenta bancaria
// Mismo ancho 960px y estructura de panel único sin panel de checklist
// ============================================================
import React, { useState, useEffect } from 'react';
import { X, Eye, EyeOff, Download } from 'lucide-react';
import '../../css/FinanzasConsultaModal.css';

const TIPOS_CUENTA = [
  { id: '1', label: 'Cuenta de Ahorro' },
  { id: '2', label: 'Cuenta de Nómina' },
  { id: '3', label: 'Cuenta de Cheques' },
  { id: '4', label: 'Tarjeta de Crédito' },
  { id: '5', label: 'Inversión' },
  { id: '6', label: 'Otra' },
];

const FinanzasConsultaModal = ({
  isOpen,
  onClose,
  cuentaDetalle = null, // Contiene { finanza, beneficiarios, inversiones, archivos }
  onPreviewCustom,
}) => {
  const [showMovil, setShowMovil] = useState(false);
  const [showPC, setShowPC] = useState(false);

  // Mostrar CLABE completa
  const displayClabe = (clabe) => {
    if (!clabe) return 'No registrada';
    return clabe;
  };

  const getTipoCuentaLabel = (id) => {
    const t = TIPOS_CUENTA.find(x => x.id === String(id));
    return t ? t.label : 'Cuenta Financiera';
  };

  if (!isOpen || !cuentaDetalle) return null;

  const { finanza, beneficiarios = [], inversiones = [], archivos = [] } = cuentaDetalle;

  const handlePreviewFile = (e, f) => {
    e?.preventDefault(); e?.stopPropagation();
    onPreviewCustom({
      nombre_archivo: f.nombre_archivo,
      url: `http://localhost:4000${f.ruta_almacenamiento}`,
    });
  };

  return (
    <div className="fin-c-overlay">
      <div className="fin-c-container">

        {/* HEADER */}
        <div className="fin-c-header">
          <h2 className="fin-c-title">
            Detalle de Cuenta Bancaria
          </h2>
          <button className="fin-c-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {/* BODY */}
        <div className="fin-c-body">

          {/* Sección 1: Datos Base */}
          <div className="fin-c-section">
            <p className="fin-c-section-title">DATOS DE LA CUENTA</p>
            <div className="fin-c-grid">
              <div className="fin-c-field">
                <span className="fin-c-field-label">Tipo de Registro</span>
                <span className="fin-c-field-value">{getTipoCuentaLabel(finanza.tipo_cuenta_id)}</span>
              </div>
              <div className="fin-c-field">
                <span className="fin-c-field-label">Banco</span>
                <span className="fin-c-field-value">{finanza.banco || 'No registrado'}</span>
              </div>
              <div className="fin-c-field">
                <span className="fin-c-field-label">Número de Cuenta</span>
                <span className="fin-c-field-value fin-c-field-value--mono">
                  {finanza.numero_cuenta || 'No registrado'}
                </span>
              </div>
              <div className="fin-c-field">
                <span className="fin-c-field-label">CLABE</span>
                <span className="fin-c-field-value fin-c-field-value--mono">
                  {displayClabe(finanza.clabe)}
                </span>
              </div>
              <div className="fin-c-field">
                <span className="fin-c-field-label">Correo electrónico asociado</span>
                <span className="fin-c-field-value">{finanza.correo_asociado || 'No registrado'}</span>
              </div>
              <div className="fin-c-field">
                <span className="fin-c-field-label">Número de teléfono asociado</span>
                <span className="fin-c-field-value">{finanza.telefono_asociado || 'No registrado'}</span>
              </div>
            </div>
          </div>

          <hr className="fin-c-divider" />

          {/* Sección 2: Dispositivos */}
          <div className="fin-c-section">
            <p className="fin-c-section-title">CREDENCIALES DE DISPOSITIVOS</p>
            <div className="fin-c-grid">
              <div className="fin-c-field">
                <span className="fin-c-field-label">Usuario (Móvil)</span>
                <span className="fin-c-field-value">{finanza.usuario_movil || 'No registrado'}</span>
              </div>
              <div className="fin-c-field">
                <span className="fin-c-field-label">Contraseña (Móvil)</span>
                <div className="fin-c-pass-wrap">
                  <span className="fin-c-pass-text">
                    {finanza.contrasena_movil ? (showMovil ? finanza.contrasena_movil : '••••••••') : 'No registrado'}
                  </span>
                  {finanza.contrasena_movil && (
                    <button type="button" className="fin-c-eye-btn" onClick={() => setShowMovil(p => !p)}>
                      {showMovil ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  )}
                </div>
              </div>
              <div className="fin-c-field">
                <span className="fin-c-field-label">Usuario (PC)</span>
                <span className="fin-c-field-value">{finanza.usuario_pc || 'No registrado'}</span>
              </div>
              <div className="fin-c-field">
                <span className="fin-c-field-label">Contraseña (PC)</span>
                <div className="fin-c-pass-wrap">
                  <span className="fin-c-pass-text">
                    {finanza.contrasena_pc ? (showPC ? finanza.contrasena_pc : '••••••••') : 'No registrado'}
                  </span>
                  {finanza.contrasena_pc && (
                    <button type="button" className="fin-c-eye-btn" onClick={() => setShowPC(p => !p)}>
                      {showPC ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>


          <hr className="fin-c-divider" />

          {/* Sección 3: Tarjetas */}
          <div className="fin-c-section">
            <p className="fin-c-section-title">TARJETAS ASOCIADAS</p>
            <div className="fin-c-grid">
              <div className="fin-c-field">
                <span className="fin-c-card-label">Débito</span>
                <span className="fin-c-field-value fin-c-field-value--mono">
                  {finanza.tarjeta_debito_num ? `•••• •••• •••• ${finanza.tarjeta_debito_num.slice(-4)}` : 'No registrada'}
                </span>
                <span className="fin-c-field-value" style={{ marginTop: '6px' }}>
                  Vence: {finanza.tarjeta_debito_vence || 'N/A'}
                </span>
              </div>
              <div className="fin-c-field">
                <span className="fin-c-card-label">Crédito</span>
                <span className="fin-c-field-value fin-c-field-value--mono">
                  {finanza.tarjeta_credito_num ? `•••• •••• •••• ${finanza.tarjeta_credito_num.slice(-4)}` : 'No registrada'}
                </span>
                <span className="fin-c-field-value" style={{ marginTop: '6px' }}>
                  Vence: {finanza.tarjeta_credito_vence || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          <hr className="fin-c-divider" />

          {/* Sección 4: Beneficiarios */}
          <div className="fin-c-section">
            <p className="fin-c-section-title">BENEFICIARIOS</p>
            {beneficiarios.length === 0 ? (
              <p className="fin-c-empty">No hay beneficiarios registrados.</p>
            ) : (
              <div className="fin-c-list">
                {beneficiarios.map((b, i) => (
                  <div key={i} className="fin-c-list-item">
                    {b.nombre}
                  </div>
                ))}
              </div>
            )}
          </div>

          <hr className="fin-c-divider" />

          {/* Sección 5: Inversiones */}
          {inversiones.length > 0 && (
            <>
              <div className="fin-c-section">
                <p className="fin-c-section-title">INVERSIONES ASOCIADAS</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {inversiones.map((inv, i) => {
                    const [showInvPassword, setShowInvPassword] = React.useState(false);
                    return (
                      <div key={i} className="fin-c-inversion-card">
                        <span className="fin-c-inversion-type">{inv.tipo_registro}</span>
                        <div className="fin-c-grid">
                          <div className="fin-c-field">
                            <span className="fin-c-field-label">Usuario</span>
                            <span className="fin-c-field-value">{inv.usuario || 'N/A'}</span>
                          </div>
                          <div className="fin-c-field">
                            <span className="fin-c-field-label">Contraseña</span>
                            <div className="fin-c-pass-wrap">
                              <span className="fin-c-pass-text">
                                {inv.contrasena ? (showInvPassword ? inv.contrasena : '••••••••') : 'No registrada'}
                              </span>
                              {inv.contrasena && (
                                <button type="button" className="fin-c-eye-btn"
                                  onClick={() => setShowInvPassword(p => !p)}>
                                  {showInvPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="fin-c-field">
                            <span className="fin-c-field-label">Correo asociado</span>
                            <span className="fin-c-field-value">{inv.correo_asociado || 'N/A'}</span>
                          </div>
                          <div className="fin-c-field">
                            <span className="fin-c-field-label">Teléfono asociado</span>
                            <span className="fin-c-field-value">{inv.telefono_asociado || 'N/A'}</span>
                          </div>

                          {inv.tipo_registro === 'CETES' && (
                            <>
                              <div className="fin-c-field">
                                <span className="fin-c-field-label">Tarjeta asociada</span>
                                <span className="fin-c-field-value">
                                  {inv.tarjeta_asociada === 'DEBITO' ? 'Tarjeta de Débito' : 'Tarjeta de Crédito'}
                                </span>
                              </div>
                            </>
                          )}

                          {inv.tipo_registro === 'BURSATIL' && (
                            <>
                              <div className="fin-c-field">
                                <span className="fin-c-field-label">Tipo de inversión</span>
                                <span className="fin-c-field-value">{inv.tipo_inversion || 'N/A'}</span>
                              </div>
                              <div className="fin-c-field">
                                <span className="fin-c-field-label">Clave de inversión</span>
                                <span className="fin-c-field-value">{inv.clave_inversion || 'N/A'}</span>
                              </div>
                              <div className="fin-c-field">
                                <span className="fin-c-field-label">Nombre portafolio</span>
                                <span className="fin-c-field-value">{inv.nombre_portafolio || 'N/A'}</span>
                              </div>
                              <div className="fin-c-field">
                                <span className="fin-c-field-label">Valor estimado</span>
                                <span className="fin-c-field-value">${inv.valor_estimado || '0.00'}</span>
                              </div>
                              <div className="fin-c-field">
                                <span className="fin-c-field-label">Tarjeta asociada</span>
                                <span className="fin-c-field-value">
                                  {inv.tarjeta_asociada === 'DEBITO' ? 'Tarjeta de Débito' : 'Tarjeta de Crédito'}
                                </span>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Beneficiarios de CETES y BURSATIL */}
                        {(inv.beneficiarios || []).length > 0 && (
                          <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
                            <p className="fin-c-field-label" style={{ marginBottom: '8px' }}>Beneficiarios:</p>
                            <div className="fin-c-list">
                              {(inv.beneficiarios || []).map((b, bi) => (
                                <div key={bi} className="fin-c-list-item">
                                  {b.nombre}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <hr className="fin-c-divider" />
            </>
          )}

          {/* Sección 6: Contrato / Documentos */}
          <div className="fin-c-section">
            <p className="fin-c-section-title">DOCUMENTOS Y CONTRATOS</p>
            {archivos.length === 0 ? (
              <p className="fin-c-empty">No hay contratos o documentos subidos.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {archivos.map(f => (
                  <div key={f.id} className="fin-c-file-card">
                    <span className="fin-c-file-icon">📄</span>
                    <div className="fin-c-file-info">
                      <span className="fin-c-file-name" title={f.nombre_archivo}>{f.nombre_archivo}</span>
                      <span className="fin-c-file-meta">
                        Tipo: {f.tipo_doc === 'CONTRATO' ? 'Contrato' : 'Otro'}
                      </span>
                    </div>
                    <div className="fin-c-file-actions">
                      <button type="button" className="fin-c-btn-action fin-c-btn-action--view"
                        title="Vista Previa" onClick={e => handlePreviewFile(e, f)}>
                        <Eye size={15} />
                      </button>
                      <a href={`http://localhost:4000${f.ruta_almacenamiento}`} download={f.nombre_archivo}
                        className="fin-c-btn-action" title="Descargar" onClick={e => e.stopPropagation()}>
                        <span style={{ fontSize: '1.05rem', lineHeight: 1 }}>⬇</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>{/* fin body */}

        {/* FOOTER */}
        <div className="fin-c-footer">
          <button className="fin-c-btn-close" onClick={onClose}>Cerrar</button>
        </div>

      </div>
    </div>
  );
};

export default FinanzasConsultaModal;
