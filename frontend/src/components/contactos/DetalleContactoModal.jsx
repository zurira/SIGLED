// ============================================================
// DetalleContactoModal — Consultar datos + permisos de un contacto
// ============================================================
import React, { useEffect, useState } from 'react';
import { X, ShieldAlert, Ban, Mail, Lock, KeyRound, RefreshCw } from 'lucide-react';
import { obtenerPermisosContacto } from '../../services/documentos.service';
import { useNavigate } from 'react-router-dom';
import '../../css/modalContacto.css';

// ─── Mapa de permisos → icono + etiqueta + color ─────────────────────────
const PERMISO_CONFIG = {
  SOLO_CORREO: {
    label: 'Solo correo',
    Icon: Mail,
    colorClass: 'perm-correo',
  },
  LECTURA: {
    label: 'Acceso limitado',
    Icon: Lock,
    colorClass: 'perm-lectura',
  },
  LECTURA_DESCARGA: {
    label: 'Acceso total',
    Icon: KeyRound,
    colorClass: 'perm-total',
  },
  NINGUNO: {
    label: 'Sin acceso',
    Icon: Ban,
    colorClass: 'perm-ninguno',
  },
};

// Agrupar lista plana de permisos por categoría
function agruparPorCategoria(permisos) {
  return permisos.reduce((acc, p) => {
    const cat = p.categoria ?? 'OTROS';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(p);
    return acc;
  }, {});
}

// Etiqueta legible para categoría
const LABEL_CATEGORIA = {
  IDENTIDAD:    'Identidad',
  FINANZAS:     'Finanzas',
  BIENES:       'Bienes',
  FISCAL:       'Fiscal',
  INFORMATIVOS: 'Informativos',
  PREVISION:    'Protección y previsión',
  TESTAMENTO:   'Testamento',
  RECUERDOS:    'Recuerdos',
};

// ─── Componente ───────────────────────────────────────────────────────────
const DetalleContactoModal = ({ isOpen, onClose, contacto }) => {
  const navigate = useNavigate();
  const [permisos,  setPermisos]  = useState([]);
  const [cargando,  setCargando]  = useState(false);

  useEffect(() => {
    if (!isOpen || !contacto?.id) return;
    setCargando(true);
    obtenerPermisosContacto(contacto.id)
      .then(data => setPermisos(data.permisos ?? []))
      .catch(() => setPermisos([]))
      .finally(() => setCargando(false));
  }, [isOpen, contacto?.id]);

  if (!isOpen || !contacto) return null;

  const grupos = agruparPorCategoria(permisos);
  const tienePermisos = permisos.length > 0;

  return (
    <div className="modal-overlay-backdrop">
      <div className="figma-modal-card wide-modal">

        {/* Header */}
        <div className="figma-modal-header">
          <h2>Consultar Contacto</h2>
          <button className="figma-modal-close" onClick={onClose} title="Cerrar">
            <X size={20} />
          </button>
        </div>

        {/* Body en dos columnas */}
        <div className="figma-modal-body split-layout">

          {/* ── Columna izquierda: datos personales ── */}
          <div className="layout-col">
            <h3 className="section-title">Datos Personales</h3>

            <div className="figma-form-group">
              <label>Nombre completo</label>
              <input type="text" value={contacto.nombre_contacto || ''} disabled className="disabled-input" />
            </div>

            <div className="figma-form-group">
              <label>Correo electrónico 1</label>
              <input type="email" value={contacto.correo_contacto1 || ''} disabled className="disabled-input" />
            </div>

            <div className="figma-form-group">
              <label>Correo electrónico 2</label>
              <input type="email" value={contacto.correo_contacto2 || 'No registrado'} disabled className="disabled-input" />
            </div>

            <div className="figma-form-row">
              <div className="figma-form-group flex-1">
                <label>Teléfono</label>
                <input type="text" value={contacto.telefono_contacto || 'No registrado'} disabled className="disabled-input" />
              </div>
              <div className="figma-form-group flex-1">
                <label>Tipo de contacto</label>
                <input type="text" value={contacto.es_guardian ? 'Acceso al Sistema' : 'Solo Notificaciones'} disabled className="disabled-input" />
              </div>
            </div>

            <div className="figma-form-group">
              <label>CURP / RFC</label>
              <input type="text" value={contacto.curp_rfc || 'No registrado'} disabled className="disabled-input monospace-font" />
            </div>
          </div>

          {/* ── Columna derecha: nivel de acceso ── */}
          <div className="layout-col border-left">
            <h3 className="section-title">Nivel de Acceso</h3>

            {cargando ? (
              <div className="detalle-acceso-loading">
                <RefreshCw size={20} className="detalle-acceso-spin" />
                <span>Cargando permisos…</span>
              </div>
            ) : !tienePermisos ? (
              <div className="empty-access-state">
                <div className="empty-access-illustration">
                  <ShieldAlert size={40} />
                </div>
                <h4>Sin permisos asignados</h4>
                <p>
                  Este contacto aún no tiene permisos configurados en la matriz de acceso.
                  Puedes gestionarlos desde{' '}
                  <button
                    className="detalle-link-btn"
                    onClick={() => { onClose(); navigate('/matriz-permisos'); }}
                  >
                    Matriz de Permisos
                  </button>.
                </p>
              </div>
            ) : (
              <div className="detalle-acceso-lista">
                {Object.entries(grupos).map(([cat, items]) => (
                  <div key={cat} className="detalle-acceso-grupo">
                    <p className="detalle-acceso-categoria">
                      {LABEL_CATEGORIA[cat] ?? cat}
                    </p>
                    {items.map(item => {
                      const cfg   = PERMISO_CONFIG[item.permiso] ?? PERMISO_CONFIG.NINGUNO;
                      const { Icon } = cfg;
                      const esBorrador = item.estado_documento !== 'publicado';
                      return (
                        <div key={item.documento_id} className={`detalle-acceso-item ${cfg.colorClass}`}>
                          <Icon size={14} className="detalle-acceso-icono" />
                          <div className="detalle-acceso-info">
                            <span className="detalle-acceso-titulo">{item.titulo}</span>
                            {esBorrador && (
                              <span className="detalle-acceso-borrador">Borrador</span>
                            )}
                          </div>
                          <span className="detalle-acceso-nivel">{cfg.label}</span>
                        </div>
                      );
                    })}
                  </div>
                ))}

                <button
                  className="detalle-btn-gestionar"
                  onClick={() => { onClose(); navigate('/matriz-permisos'); }}
                >
                  Editar permisos
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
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
