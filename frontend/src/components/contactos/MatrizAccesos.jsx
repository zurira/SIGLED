// ============================================================
// MatrizAccesos — Tabla cruzada: contactos × documentos/recuerdos
// ============================================================
import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertCircle, Ban, Mail, Lock, KeyRound,
  Save, RefreshCw, ChevronDown, CheckCircle2,
  Info, FileX,
} from 'lucide-react';
import {
  obtenerMatrizCategoria,
  obtenerMatrizRecuerdos,
  guardarMatrizPermisos,
} from '../../services/documentos.service';
import '../../css/MatrizAccesos.css';

// ─── Configuración de categorías ─────────────────────────────────────────
export const CATEGORIAS = [
  { id: 'IDENTIDAD',    label: 'Identidad' },
  { id: 'FINANZAS',     label: 'Finanzas' },
  { id: 'BIENES',       label: 'Bienes' },
  { id: 'FISCAL',       label: 'Fiscal' },
  { id: 'INFORMATIVOS', label: 'Informativos' },
  { id: 'PREVISION',    label: 'Protección y previsión' },
  { id: 'TESTAMENTO',   label: 'Testamento' },
  { id: 'RECUERDOS',    label: 'Recuerdos' },
];

// ─── Configuración de permisos ───────────────────────────────────────────
export const OPCIONES_PERMISO = [
  {
    id: 'NINGUNO',
    label: 'Sin Acceso',
    descripcion: 'El contacto no tiene acceso a este documento.',
    Icon: Ban,
    colorClass: 'permiso-ninguno',
  },
  {
    id: 'SOLO_CORREO',
    label: 'Solo correo',
    descripcion: 'Recibe la información por correo. No accede a la aplicación.',
    Icon: Mail,
    colorClass: 'permiso-correo',
  },
  {
    id: 'LECTURA',
    label: 'Acceso limitado',
    descripcion: 'Puede activar cuenta y ver en modo consulta. Sin descargas.',
    Icon: Lock,
    colorClass: 'permiso-lectura',
  },
  {
    id: 'LECTURA_DESCARGA',
    label: 'Acceso total',
    descripcion: 'Acceso completo tras el Evento de Liberación. Puede descargar.',
    Icon: KeyRound,
    colorClass: 'permiso-total',
  },
];

// ─── Componente principal ────────────────────────────────────────────────
const MatrizAccesos = () => {
  const [categoriaActiva, setCategoriaActiva] = useState('IDENTIDAD');
  const [contactos,       setContactos]       = useState([]);
  const [documentos,      setDocumentos]      = useState([]);
  const [permisos,        setPermisos]        = useState({});
  const [cargando,        setCargando]        = useState(false);
  const [guardando,       setGuardando]       = useState(false);
  const [hayPendientes,   setHayPendientes]   = useState(false);
  const [alerta,          setAlerta]          = useState(null);

  const cargarMatriz = useCallback(async () => {
    setCargando(true);
    setAlerta(null);
    setHayPendientes(false);
    try {
      let datos;
      if (categoriaActiva === 'RECUERDOS') {
        datos = await obtenerMatrizRecuerdos();
        setDocumentos(
          (datos.recuerdos ?? []).map(r => ({
            ...r,
            nombre_categoria: 'RECUERDOS',
            estado_documento: r.estado,   // recuerdos usan 'estado'
          }))
        );
      } else {
        datos = await obtenerMatrizCategoria(categoriaActiva);
        setDocumentos(datos.documentos ?? []);
      }
      setContactos(datos.contactos ?? []);
      setPermisos(datos.matrizPermisos ?? {});
    } catch (err) {
      const status = err?.response?.status ?? err?.status;
      if (status === 404) {
        setContactos([]);
        setDocumentos([]);
        setPermisos({});
      } else {
        setAlerta({ tipo: 'error', texto: 'No se pudo cargar la matriz. Intenta de nuevo.' });
      }
    } finally {
      setCargando(false);
    }
  }, [categoriaActiva]);

  useEffect(() => { cargarMatriz(); }, [cargarMatriz]);

  const handleCambiarPermiso = (contactoId, docId, valor) => {
    setPermisos(prev => ({ ...prev, [`${contactoId}_${docId}`]: valor }));
    setHayPendientes(true);
  };

  const handleGuardar = async () => {
    if (!hayPendientes) return;
    setGuardando(true);
    setAlerta(null);
    try {
      const payload = [];
      contactos.forEach(c => {
        documentos.forEach(d => {
          const permiso = permisos[`${c.id}_${d.id}`] ?? 'NINGUNO';
          payload.push({
            contactoId:  c.id,
            documentoId: categoriaActiva === 'RECUERDOS' ? null : d.id,
            recuerdoId:  categoriaActiva === 'RECUERDOS' ? d.id : null,
            permiso,
          });
        });
      });
      await guardarMatrizPermisos(payload);
      setHayPendientes(false);
      setAlerta({ tipo: 'success', texto: 'Permisos guardados correctamente.' });
      setTimeout(() => setAlerta(null), 4000);
    } catch {
      setAlerta({ tipo: 'error', texto: 'Error al guardar. Verifica tu conexión.' });
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="mat-estado-pantalla">
        <RefreshCw size={22} className="mat-spin" />
        <span>Cargando matriz…</span>
      </div>
    );
  }

  return (
    <div className="mat-container">

      {/* HEADER */}
      <div className="mat-header">
        <div className="mat-header-texto">
          <h1 className="mat-titulo">Matriz de Permisos</h1>
          <p className="mat-subtitulo">
            Configure los niveles de acceso para sus contactos de confianza.
            Los permisos no son visibles para los contactos hasta que se active el Evento de Liberación.
          </p>
        </div>
        <button
          className={`mat-btn-guardar${hayPendientes ? ' mat-btn-guardar--activo' : ''}`}
          onClick={handleGuardar}
          disabled={guardando || !hayPendientes}
        >
          {guardando
            ? <><RefreshCw size={16} className="mat-spin" /> Guardando…</>
            : <><Save size={16} /> Guardar permisos</>
          }
        </button>
      </div>

      {/* ALERTA */}
      {alerta && (
        <div className={`mat-alerta mat-alerta--${alerta.tipo}`} role="alert">
          {alerta.tipo === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{alerta.texto}</span>
        </div>
      )}

      {/* TABS */}
      <div className="mat-tabs" role="tablist">
        {CATEGORIAS.map(cat => (
          <button
            key={cat.id}
            role="tab"
            aria-selected={categoriaActiva === cat.id}
            className={`mat-tab${categoriaActiva === cat.id ? ' mat-tab--activo' : ''}`}
            onClick={() => setCategoriaActiva(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* TABLA */}
      <div className="mat-tabla-wrapper">
        {contactos.length === 0 ? (
          <EstadoVacio mensaje="No tienes contactos registrados. Agrega contactos para configurar permisos." />
        ) : documentos.length === 0 ? (
          <EstadoVacio mensaje="No hay documentos en esta categoría." />
        ) : (
          <table className="mat-tabla">
            <thead>
              <tr>
                <th className="mat-th-doc">Documento</th>
                {contactos.map(c => (
                  <th key={c.id} className="mat-th-contacto">
                    <span className="mat-contacto-nombre">{c.nombre_contacto}</span>
                    {c.parentesco && (
                      <span className="mat-contacto-rol">{c.parentesco}</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {documentos.map(doc => {
                const esBorrador = doc.estado_documento !== 'publicado';
                return (
                  <tr key={doc.id} className={`mat-fila${esBorrador ? ' mat-fila--borrador' : ''}`}>
                    <td className="mat-td-doc">
                      <div className="mat-doc-info">
                        <span className="mat-doc-titulo">{doc.titulo}</span>
                        {esBorrador && (
                          <span className="mat-badge-borrador" title="No visible para contactos aún">
                            <FileX size={12} /> Borrador
                          </span>
                        )}
                      </div>
                    </td>
                    {contactos.map(c => {
                      const key    = `${c.id}_${doc.id}`;
                      const valor  = permisos[key] ?? 'NINGUNO';
                      const opcion = OPCIONES_PERMISO.find(o => o.id === valor) ?? OPCIONES_PERMISO[0];
                      const { Icon } = opcion;
                      return (
                        <td key={key} className="mat-td-selector">
                          <div className={`mat-selector mat-selector--${opcion.colorClass}`}>
                            <Icon size={13} className="mat-selector-icono" />
                            <select
                              className="mat-select"
                              value={valor}
                              aria-label={`Permiso de ${c.nombre_contacto} para ${doc.titulo}`}
                              onChange={e => handleCambiarPermiso(c.id, doc.id, e.target.value)}
                            >
                              {OPCIONES_PERMISO.map(op => (
                                <option key={op.id} value={op.id}>{op.label}</option>
                              ))}
                            </select>
                            <ChevronDown size={13} className="mat-selector-chevron" />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* INFO BOX */}
      <InfoPermisos />

    </div>
  );
};

// ─── Sub-componentes ──────────────────────────────────────────────────────

const EstadoVacio = ({ mensaje }) => (
  <div className="mat-vacio">
    <Info size={28} className="mat-vacio-icono" />
    <p className="mat-vacio-texto">{mensaje}</p>
  </div>
);

const InfoPermisos = () => (
  <div className="mat-info-box">
    <div className="mat-info-header">
      <Info size={15} />
      <span className="mat-info-titulo">Niveles de acceso</span>
    </div>
    <div className="mat-info-grid">
      {OPCIONES_PERMISO.map(({ id, label, descripcion, Icon, colorClass }) => (
        <div key={id} className={`mat-info-item mat-info-item--${colorClass}`}>
          <Icon size={17} className="mat-info-icono" />
          <div>
            <p className="mat-info-label">{label}</p>
            <p className="mat-info-desc">{descripcion}</p>
          </div>
        </div>
      ))}
    </div>
    <div className="mat-info-nota">
      <FileX size={13} />
      <span>Los documentos marcados como <strong>Borrador</strong> no son visibles para los contactos hasta ser publicados, pero pueden preconfigurar su acceso.</span>
    </div>
  </div>
);

export default MatrizAccesos;
