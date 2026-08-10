// ============================================================
// LegadoPage — Acceso al legado para contactos sin cuenta
// Flujo: verificar enlace → ingresar CURP → ver documentos
// Token + CURP, sesión de 8 horas, renovable durante 30 días
// ============================================================
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Shield, FileText, Heart, Eye, Download,
  Lock, KeyRound, Loader2, AlertTriangle,
  CheckCircle2, ChevronRight, X,
} from 'lucide-react';
import api from '../services/api';
import '../css/LegadoPage.css';

const BASE = import.meta.env.VITE_STORAGE_URL || 'http://localhost:4000';

// ─── Sub-componentes ──────────────────────────────────────────

const PantallaCarga = () => (
  <div className="legado-centrado">
    <Loader2 size={36} className="legado-spin" />
    <p>Verificando enlace…</p>
  </div>
);

const PantallaError = ({ mensaje }) => (
  <div className="legado-centrado">
    <Lock size={52} style={{ color: '#94a3b8', marginBottom: 16 }} />
    <h2 className="legado-titulo-error">Acceso no disponible</h2>
    <p className="legado-texto-error">{mensaje}</p>
  </div>
);

const PantallaCurp = ({ titularNombre, contactoNombre, onVerificado, cargando, error }) => {
  const [curp, setCurp] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (curp.trim().length < 18) return;
    onVerificado(curp.trim());
  };

  return (
    <div className="legado-card">
      <div className="legado-card-header">
        <div className="legado-brand">SecureLegacy</div>
        <div className="legado-badge">
          <Shield size={14} />
          Acceso seguro al legado
        </div>
        <h1 className="legado-titulo">Hola, {contactoNombre}</h1>
        <p className="legado-subtitulo">
          <strong>{titularNombre}</strong> te designó como destinatario
          de su legado digital.
        </p>
      </div>

      <div className="legado-curp-info">
        <Lock size={16} />
        <span>Para acceder, ingresa tu CURP</span>
      </div>

      {error && (
        <div className="legado-alerta-error">
          <AlertTriangle size={15} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="legado-campo">
          <label className="legado-label" htmlFor="curp">CURP</label>
          <input
            id="curp"
            className="legado-input"
            type="text"
            placeholder="18 caracteres"
            maxLength={18}
            value={curp}
            onChange={e => setCurp(e.target.value.toUpperCase())}
            style={{ fontFamily: 'monospace', letterSpacing: '2px' }}
            autoComplete="off"
          />
          <p className="legado-campo-hint">
            La CURP que registró {titularNombre} para identificarte.
          </p>
        </div>

        <button
          type="submit"
          className="legado-btn-primary"
          disabled={cargando || curp.trim().length < 18}
        >
          {cargando
            ? <><Loader2 size={16} className="legado-spin" /> Verificando…</>
            : <>Acceder a mi legado <ChevronRight size={16} /></>
          }
        </button>
      </form>

      <p className="legado-nota">
        Este enlace es personal e intransferible. Válido 30 días desde su emisión.
        Cada sesión dura 8 horas.
      </p>
    </div>
  );
};

const PantallaDocumentos = ({ data, token, sessionToken, onSesionExpirada }) => {
  const { titular_nombre, permiso, documentos = [], recuerdos = [], sesion_expira } = data;
  const puedeDescargar = permiso === 'LECTURA_DESCARGA';

  // Modal de detalle del documento seleccionado
  const [docSeleccionado,  setDocSeleccionado]  = useState(null);
  // Vista previa de un archivo individual
  const [vistaPrevia,      setVistaPrevia]      = useState(null);
  // Modal de recuerdo
  const [recuerdoAbierto,  setRecuerdoAbierto]  = useState(null);

  const abrirDoc = (doc) => setDocSeleccionado(doc);

  const abrirPrevia = (archivo) => {
    const url = `${BASE}${archivo.ruta_almacenamiento}`;
    setVistaPrevia({ url, nombre: archivo.nombre_archivo });
  };

  const descargar = (archivo) => {
    const link = document.createElement('a');
    link.href = `${BASE}${archivo.ruta_almacenamiento}`;
    link.download = archivo.nombre_archivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const minutosRestantes = Math.max(
    0,
    Math.floor((new Date(sesion_expira) - Date.now()) / 60000)
  );
  const horasRestantes = Math.floor(minutosRestantes / 60);

  // Agrupar documentos por categoría
  const porCategoria = documentos.reduce((acc, doc) => {
    const cat = doc.categoria || 'Otros';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(doc);
    return acc;
  }, {});

  return (
    <div className="legado-vista">

      {/* Header */}
      <div className="legado-vista-header">
        <div className="legado-vista-marca">SecureLegacy</div>
        <div className="legado-vista-info">
          <h1 className="legado-vista-titulo">
            Legado de {titular_nombre}
          </h1>
          <div className="legado-vista-permisos">
            {puedeDescargar
              ? <><KeyRound size={14} /> Acceso total — consulta y descarga</>
              : <><Lock size={14} /> Acceso limitado — solo consulta</>
            }
          </div>
        </div>
        <div className="legado-sesion-timer">
          Sesión activa · {horasRestantes}h {minutosRestantes % 60}min restantes
        </div>
      </div>

      <div className="legado-vista-body">

        {/* Documentos */}
        {Object.keys(porCategoria).length > 0 && (
          <section className="legado-seccion">
            <h2 className="legado-seccion-titulo">
              <FileText size={18} /> Documentos
            </h2>
            {Object.entries(porCategoria).map(([cat, docs]) => (
              <div key={cat} className="legado-categoria">
                <p className="legado-categoria-nombre">{cat}</p>
                <div className="legado-items">
                  {docs.map(doc => (
                    <div
                      key={doc.id}
                      className="legado-item legado-item--clickable"
                      onClick={() => abrirDoc(doc)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => e.key === 'Enter' && abrirDoc(doc)}
                    >
                      <div className="legado-item-icono">
                        <FileText size={20} />
                      </div>
                      <div className="legado-item-info">
                        <p className="legado-item-titulo">{doc.titulo}</p>
                        <p className="legado-item-sub">
                          {doc.archivos?.length > 0
                            ? `${doc.archivos.length} archivo${doc.archivos.length !== 1 ? 's' : ''}`
                            : 'Sin archivos adjuntos'}
                        </p>
                      </div>
                      <div className="legado-item-acciones">
                        <Eye size={16} style={{ color: '#3b82f6' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Recuerdos */}
        {recuerdos.length > 0 && (
          <section className="legado-seccion">
            <h2 className="legado-seccion-titulo">
              <Heart size={18} /> Recuerdos y mensajes
            </h2>
            <div className="legado-items">
              {recuerdos.map(rec => (
                <div
                  key={rec.id}
                  className="legado-item legado-item--clickable"
                  onClick={() => setRecuerdoAbierto(rec)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && setRecuerdoAbierto(rec)}
                >
                  <div className="legado-item-icono" style={{ color: '#ec4899' }}>
                    <Heart size={20} />
                  </div>
                  <div className="legado-item-info">
                    <p className="legado-item-titulo">{rec.titulo}</p>
                    <p className="legado-item-sub">Mensaje personal</p>
                  </div>
                  <div className="legado-item-acciones">
                    <Eye size={16} style={{ color: '#3b82f6' }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Sin contenido */}
        {documentos.length === 0 && recuerdos.length === 0 && (
          <div className="legado-vacio">
            <CheckCircle2 size={36} style={{ color: '#94a3b8' }} />
            <p>No hay documentos ni recuerdos asignados a tu acceso en este momento.</p>
          </div>
        )}

      </div>

      {/* ── Modal detalle del documento ─────────────────────── */}
      {docSeleccionado && (
        <div className="legado-preview-overlay" onClick={() => setDocSeleccionado(null)}>
          <div className="legado-modal-doc" onClick={e => e.stopPropagation()}>
            <div className="legado-preview-header">
              <span className="legado-modal-doc-titulo">{docSeleccionado.titulo}</span>
              <button onClick={() => setDocSeleccionado(null)} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>

            <div className="legado-modal-doc-body">
              {docSeleccionado.archivos?.length > 0 ? (
                <ul className="legado-archivos-lista">
                  {docSeleccionado.archivos.map(archivo => (
                    <li key={archivo.id} className="legado-archivo-item">
                      <div className="legado-archivo-nombre">
                        <FileText size={16} />
                        <span>{archivo.nombre_archivo}</span>
                      </div>
                      <div className="legado-archivo-acciones">
                        <button
                          className="legado-btn-accion"
                          onClick={() => abrirPrevia(archivo)}
                          title="Ver"
                        >
                          <Eye size={16} />
                        </button>
                        {puedeDescargar && (
                          <button
                            className="legado-btn-accion legado-btn-descarga"
                            onClick={() => descargar(archivo)}
                            title="Descargar"
                          >
                            <Download size={16} />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="legado-sin-archivos">Este documento no tiene archivos adjuntos.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal recuerdo ──────────────────────────────────── */}
      {recuerdoAbierto && (
        <div className="legado-preview-overlay" onClick={() => setRecuerdoAbierto(null)}>
          <div className="legado-modal-doc" onClick={e => e.stopPropagation()}>
            <div className="legado-preview-header">
              <span className="legado-modal-doc-titulo">{recuerdoAbierto.titulo}</span>
              <button onClick={() => setRecuerdoAbierto(null)} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <div className="legado-modal-doc-body">
              <p style={{ color: '#1e293b', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
                {recuerdoAbierto.mensaje_cifrado || recuerdoAbierto.descripcion || recuerdoAbierto.mensaje || 'Contenido no disponible.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Vista previa de archivo ─────────────────────────── */}
      {vistaPrevia && (
        <div className="legado-preview-overlay" onClick={() => setVistaPrevia(null)}>
          <div className="legado-preview-card" onClick={e => e.stopPropagation()}>
            <div className="legado-preview-header">
              <span>{vistaPrevia.nombre}</span>
              <button onClick={() => setVistaPrevia(null)} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <iframe
              src={vistaPrevia.url}
              title={vistaPrevia.nombre}
              className="legado-preview-frame"
            />
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Componente principal ─────────────────────────────────────

const LegadoPage = () => {
  const { token } = useParams();

  const [fase,          setFase]          = useState('cargando'); // cargando | curp | documentos | error
  const [infoEnlace,    setInfoEnlace]    = useState(null);
  const [errorMsg,      setErrorMsg]      = useState('');
  const [errorCurp,     setErrorCurp]     = useState('');
  const [cargandoCurp,  setCargandoCurp]  = useState(false);
  const [sessionToken,  setSessionToken]  = useState(null);
  const [datosLegado,   setDatosLegado]   = useState(null);

  // Verificar el enlace al montar
  useEffect(() => {
    if (!token) { setFase('error'); setErrorMsg('Enlace no proporcionado.'); return; }

    api.get(`/legado/${token}`)
      .then(r => { setInfoEnlace(r.data); setFase('curp'); })
      .catch(e => {
        setFase('error');
        setErrorMsg(e.response?.data?.error || 'Enlace no válido o expirado.');
      });
  }, [token]);

  // Verificar CURP y crear sesión
  const handleVerificarCurp = async (curp) => {
    setCargandoCurp(true);
    setErrorCurp('');
    try {
      const { data } = await api.post(`/legado/${token}/verificar-curp`, { curp });
      setSessionToken(data.session_token);

      // Cargar documentos con la sesión recién creada
      const docsRes = await api.get(`/legado/${token}/documentos`, {
        headers: { 'X-Session-Token': data.session_token },
      });
      setDatosLegado(docsRes.data);
      setFase('documentos');
    } catch (e) {
      const msg = e.response?.data?.error || 'Error al verificar. Intenta de nuevo.';
      if (e.response?.status === 401) {
        setErrorCurp(msg);
      } else {
        setFase('error');
        setErrorMsg(msg);
      }
    } finally {
      setCargandoCurp(false);
    }
  };

  const handleSesionExpirada = () => {
    setSessionToken(null);
    setDatosLegado(null);
    setFase('curp');
    setErrorCurp('Tu sesión expiró. Ingresa tu CURP de nuevo para continuar.');
  };

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="legado-layout">
      {fase === 'cargando' && <PantallaCarga />}

      {fase === 'error' && <PantallaError mensaje={errorMsg} />}

      {fase === 'curp' && infoEnlace && (
        <PantallaCurp
          titularNombre={infoEnlace.titular_nombre}
          contactoNombre={infoEnlace.contacto_nombre}
          onVerificado={handleVerificarCurp}
          cargando={cargandoCurp}
          error={errorCurp}
        />
      )}

      {fase === 'documentos' && datosLegado && (
        <PantallaDocumentos
          data={datosLegado}
          token={token}
          sessionToken={sessionToken}
          onSesionExpirada={handleSesionExpirada}
        />
      )}
    </div>
  );
};

export default LegadoPage;
