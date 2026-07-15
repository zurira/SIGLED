// ============================================================
// InformativosForm — Formulario de accesos digitales
// ============================================================
import React from 'react';

const InformativosForm = ({ form, setForm }) => (
  <div className="vault-form">
    <div className="vault-form-group">
      <label className="vault-label" htmlFor="inf-title">Título del Acceso *</label>
      <input id="inf-title" type="text" className="vault-input"
        placeholder="Ej: Cuenta de Amazon AWS"
        value={form.titulo || ''} onChange={(e) => setForm({ ...form, titulo: e.target.value })} required />
    </div>

    <div className="vault-form-group">
      <label className="vault-label" htmlFor="inf-url">URL de Acceso</label>
      <input id="inf-url" type="url" className="vault-input"
        placeholder="https://ejemplo.com"
        value={form.url_acceso || ''} onChange={(e) => setForm({ ...form, url_acceso: e.target.value })} />
    </div>

    <div className="vault-form-row">
      <div className="vault-form-group">
        <label className="vault-label" htmlFor="inf-user">Usuario / Email *</label>
        <input id="inf-user" type="text" className="vault-input"
          value={form.usuario || ''} onChange={(e) => setForm({ ...form, usuario: e.target.value })} required />
      </div>
      <div className="vault-form-group">
        <label className="vault-label" htmlFor="inf-pass">Contraseña *</label>
        <input id="inf-pass" type="password" className="vault-input"
          value={form.contrasena || ''} onChange={(e) => setForm({ ...form, contrasena: e.target.value })} required />
      </div>
    </div>

    <div className="vault-form-group">
      <label className="vault-label" htmlFor="inf-desc">Descripción *</label>
      <textarea id="inf-desc" className="vault-input" rows={3}
        value={form.descripcion || ''} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} required />
    </div>
  </div>
);

export default InformativosForm;
