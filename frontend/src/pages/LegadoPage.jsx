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
import { getLegadoDetalleDocumento } from '../services/liberacion.service';
import IdentidadConsultaModal  from '../components/documentos/IdentidadConsultaModal';
import FinanzasConsultaModal   from '../components/documentos/FinanzasConsultaModal';
import BienesConsultaModal     from '../components/documentos/BienesConsultaModal';
import FiscalConsultaModal     from '../components/documentos/FiscalConsultaModal';
import PrevisionConsultaModal  from '../components/documentos/PrevisionConsultaModal';
import TestamentoConsultaModal from '../components/documentos/TestamentoConsultaModal';
import InformativosConsultaModal from '../components/documentos/InformativosConsultaModal';
import '../css/LegadoPage.css';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

// ─── Utilidad: obtener archivo vía proxy de legado ────────────────────────
// Construye un blob URL usando X-Session-Token en lugar del JWT del titular
async function fetchLegadoBlob(ruta, token, sessionToken) {
  if (!ruta) throw new Error('Ruta de archivo no proporcionada');
  // Normalizar: extraer solo el nombre del archivo de cualquier formato de ruta
  // Soporta: '/uploads/x.pdf', '/api/uploads/x.pdf', 'http://host/api/uploads/x.pdf'
  let filename = ruta;
  // Si es URL absoluta, quedarse con el pathname
  try {
    if (ruta.startsWith('http')) {
      filename = new URL(ruta).pathname;
    }
  } catch (_) { /* ignorar */ }
  // Remover prefijos de ruta
  filename = filename.replace(/^\/?(api\/)?uploads\//, '');
  // Tomar solo el nombre base por seguridad
  filename = filename.split('/').pop();
  const url = `${API_BASE}/legado/${token}/archivos/${filename}`;
  const res = await fetch(url, { headers: { 'X-Session-Token': sessionToken } });
  if (!res.ok) throw new Error(`Error al obtener archivo (${res.status})`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

// ─── Sub-componentes de pantalla ──────────────────────────────────────────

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
    if (curp.trim().length < 10) return; // RFC mínimo 10 chars, CURP 18
    onVerificado(curp.trim());
  };
  return (
    <div className="legado-card">
      <div className="legado-card-header">
        <div className="legado-brand">SecureLegacy</div>
        <div className="legado-badge"><Shield size={14} /> Acceso seguro al legado</div>
        <h1 className="legado-titulo">Hola, {contactoNombre}</h1>
        <p className="legado-subtitulo">
          <strong>{titularNombre}</strong> te designó como destinatario de su legado digital.
        </p>
      </div>
      <div className="legado-curp-info"><Lock size={16} /><span>Para acceder, ingresa tu CURP o RFC</span></div>
      {error && (
        <div className="legado-alerta-error"><AlertTriangle size={15} /><span>{error}</span></div>
      )}
      <form onSubmit={handleSubmit} noValidate>
        <div className="legado-campo">
          <label className="legado-label" htmlFor="curp">CURP o RFC</label>
          <input
            id="curp" className="legado-input" type="text" placeholder="13 o 18 caracteres"
            maxLength={18} value={curp}
            onChange={e => setCurp(e.target.value.toUpperCase())}
            style={{ fontFamily: 'monospace', letterSpacing: '2px' }} autoComplete="off"
          />
          <p className="legado-campo-hint">La CURP o RFC que registró {titularNombre} para identificarte.</p>
        </div>
        <button type="submit" className="legado-btn-primary" disabled={cargando || curp.trim().length < 10}>
          {cargando
            ? <><Loader2 size={16} className="legado-spin" /> Verificando…</>
            : <>Acceder a mi legado <ChevronRight size={16} /></>}
        </button>
      </form>
      <p className="legado-nota">
        Este enlace es personal e intransferible. Válido 30 días desde su emisión. Cada sesión dura 8 horas.
      </p>
    </div>
  );
};

// ─── PantallaDocumentos ───────────────────────────────────────────────────
const PantallaDocumentos = ({ data, token, sessionToken, onSesionExpirada }) => {
  const { titular_nombre, permiso, documentos = [], recuerdos = [], sesion_expira } = data;
  const puedeDescargar = permiso === 'LECTURA_DESCARGA';

  // Estado de modales específicos por categoría
  const [cargandoDetalle, setCargandoDetalle]  = useState(false);
  const [errorDetalle,    setErrorDetalle]     = useState('');
  const [detalleActivo,   setDetalleActivo]    = useState(null); // { tipo, ...props }

  // Modal genérico (fallback) y recuerdos
  const [docGenerico,     setDocGenerico]      = useState(null);
  const [recuerdoAbierto, setRecuerdoAbierto]  = useState(null);

  // Vista previa de archivo (iframe)
  const [vistaPrevia,     setVistaPrevia]      = useState(null);

  // ── Construir onPreviewCustom para pasar a los modales ──────────────────
  // Los modales llaman onPreviewCustom({ nombre_archivo, url }) donde url puede
  // ser una ruta de BD. Aquí la interceptamos y la convertimos a blob via proxy.
  const handlePreviewCustom = async ({ nombre_archivo, url }) => {
    try {
      // Solo un blob local ya construido se usa directamente.
      // Cualquier otra URL (ruta BD o URL absoluta del API) va por el proxy de legado.
      if (url && url.startsWith('blob:')) {
        setVistaPrevia({ url, nombre: nombre_archivo });
        return;
      }
      const blobUrl = await fetchLegadoBlob(url, token, sessionToken);
      setVistaPrevia({ url: blobUrl, nombre: nombre_archivo });
    } catch (err) {
      alert('No se pudo cargar la vista previa: ' + err.message);
    }
  };

  // ── Construir downloadFile para el contexto de invitado ─────────────────
  const handleDescargarArchivo = async (ruta, nombre) => {
    try {
      const blobUrl = await fetchLegadoBlob(ruta, token, sessionToken);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = nombre || 'descarga';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch (err) {
      alert('No se pudo descargar el archivo. ' + err.message);
    }
  };

  // ── Abrir documento: pedir detalle al backend ────────────────────────────
  const abrirDoc = async (doc) => {
    setCargandoDetalle(true);
    setErrorDetalle('');
    setDetalleActivo(null);
    setDocGenerico(null);
    try {
      const detalle = await getLegadoDetalleDocumento(token, doc.id, sessionToken);
      if (detalle.tipo && detalle.tipo !== 'GENERICO') {
        setDetalleActivo(detalle);
      } else {
        // Fallback genérico con archivos que ya tenemos del listado
        setDocGenerico(doc);
      }
    } catch (err) {
      if (err.response?.data?.sesion_expirada) {
        onSesionExpirada();
        return;
      }
      // Si falla, mostrar modal genérico con lo que ya tenemos
      setDocGenerico(doc);
    } finally {
      setCargandoDetalle(false);
    }
  };

  const cerrarModal = () => { setDetalleActivo(null); setDocGenerico(null); };

  const minutosRestantes = Math.max(0, Math.floor((new Date(sesion_expira) - Date.now()) / 60000));
  const horasRestantes   = Math.floor(minutosRestantes / 60);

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
          <h1 className="legado-vista-titulo">Legado de {titular_nombre}</h1>
          <div className="legado-vista-permisos">
            {puedeDescargar
              ? <><KeyRound size={14} /> Acceso total — consulta y descarga</>
              : <><Lock size={14} /> Acceso limitado — solo consulta</>}
          </div>
        </div>
        <div className="legado-sesion-timer">
          Sesión activa · {horasRestantes}h {minutosRestantes % 60}min restantes
        </div>
      </div>

      <div className="legado-vista-body">

        {/* Spinner de carga de detalle */}
        {cargandoDetalle && (
          <div className="legado-centrado" style={{ padding: '40px' }}>
            <Loader2 size={28} className="legado-spin" />
            <p style={{ color: '#64748b', marginTop: 8 }}>Cargando detalle…</p>
          </div>
        )}

        {/* Documentos */}
        {!cargandoDetalle && Object.keys(porCategoria).length > 0 && (
          <section className="legado-seccion">
            <h2 className="legado-seccion-titulo"><FileText size={18} /> Documentos</h2>
            {Object.entries(porCategoria).map(([cat, docs]) => (
              <div key={cat} className="legado-categoria">
                <p className="legado-categoria-nombre">{cat}</p>
                <div className="legado-items">
                  {docs.map(doc => (
                    <div
                      key={doc.id}
                      className="legado-item legado-item--clickable"
                      onClick={() => abrirDoc(doc)}
                      role="button" tabIndex={0}
                      onKeyDown={e => e.key === 'Enter' && abrirDoc(doc)}
                    >
                      <div className="legado-item-icono"><FileText size={20} /></div>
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
        {!cargandoDetalle && recuerdos.length > 0 && (
          <section className="legado-seccion">
            <h2 className="legado-seccion-titulo"><Heart size={18} /> Recuerdos y mensajes</h2>
            <div className="legado-items">
              {recuerdos.map(rec => (
                <div
                  key={rec.id}
                  className="legado-item legado-item--clickable"
                  onClick={() => setRecuerdoAbierto(rec)}
                  role="button" tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && setRecuerdoAbierto(rec)}
                >
                  <div className="legado-item-icono" style={{ color: '#ec4899' }}><Heart size={20} /></div>
                  <div className="legado-item-info">
                    <p className="legado-item-titulo">{rec.titulo}</p>
                    <p className="legado-item-sub">Mensaje personal</p>
                  </div>
                  <div className="legado-item-acciones"><Eye size={16} style={{ color: '#3b82f6' }} /></div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Sin contenido */}
        {!cargandoDetalle && documentos.length === 0 && recuerdos.length === 0 && (
          <div className="legado-vacio">
            <CheckCircle2 size={36} style={{ color: '#94a3b8' }} />
            <p>No hay documentos ni recuerdos asignados a tu acceso en este momento.</p>
          </div>
        )}
      </div>

      {/* ── Modales de detalle por categoría ─────────────────────────────── */}

      {/* IDENTIDAD */}
      {detalleActivo?.tipo === 'IDENTIDAD' && (
        <IdentidadConsultaModal
          isOpen={true}
          onClose={cerrarModal}
          documentos={detalleActivo.documentos || []}
          expedienteTitulo={detalleActivo.expedienteTitulo}
          nombrePadre={detalleActivo.nombrePadre}
          nombreMadre={detalleActivo.nombreMadre}
          onPreviewCustom={handlePreviewCustom}
          onDownloadFile={detalleActivo.permiso === 'LECTURA_DESCARGA' ? handleDescargarArchivo : null}
        />
      )}

      {/* FINANZAS */}
      {detalleActivo?.tipo === 'FINANZAS' && (
        <FinanzasConsultaModal
          isOpen={true}
          onClose={cerrarModal}
          cuentaDetalle={detalleActivo.cuentaDetalle}
          onPreviewCustom={handlePreviewCustom}
          onDownloadFile={detalleActivo.permiso === 'LECTURA_DESCARGA' ? handleDescargarArchivo : null}
        />
      )}

      {/* BIENES */}
      {detalleActivo?.tipo === 'BIENES' && (
        <BienesConsultaModal
          isOpen={true}
          onClose={cerrarModal}
          bienDetalle={detalleActivo.bienDetalle}
          onPreviewCustom={handlePreviewCustom}
          onDownloadFile={detalleActivo.permiso === 'LECTURA_DESCARGA' ? handleDescargarArchivo : null}
        />
      )}

      {/* FISCAL */}
      {detalleActivo?.tipo === 'FISCAL' && (
        <FiscalConsultaModal
          isOpen={true}
          onClose={cerrarModal}
          fiscalDetalle={detalleActivo.fiscalDetalle}
          onPreviewCustom={handlePreviewCustom}
          onDownloadFile={detalleActivo.permiso === 'LECTURA_DESCARGA' ? handleDescargarArchivo : null}
        />
      )}

      {/* PREVISION */}
      {detalleActivo?.tipo === 'PREVISION' && (
        <PrevisionConsultaModal
          isOpen={true}
          onClose={cerrarModal}
          previsionDetalle={detalleActivo.previsionDetalle}
          onPreviewCustom={handlePreviewCustom}
          onDownloadFile={detalleActivo.permiso === 'LECTURA_DESCARGA' ? handleDescargarArchivo : null}
        />
      )}

      {/* TESTAMENTO */}
      {detalleActivo?.tipo === 'TESTAMENTO' && (
        <TestamentoConsultaModal
          isOpen={true}
          onClose={cerrarModal}
          testamentoDetalle={detalleActivo.testamentoDetalle}
          onPreviewCustom={handlePreviewCustom}
          onDownloadFile={detalleActivo.permiso === 'LECTURA_DESCARGA' ? handleDescargarArchivo : null}
        />
      )}

      {/* INFORMATIVOS */}
      {detalleActivo?.tipo === 'INFORMATIVOS' && (
        <InformativosConsultaModal
          isOpen={true}
          onClose={cerrarModal}
          informativoDetalle={detalleActivo.informativoDetalle}
          onPreviewCustom={handlePreviewCustom}
          onDownloadFile={detalleActivo.permiso === 'LECTURA_DESCARGA' ? handleDescargarArchivo : null}
        />
      )}

      {/* ── Modal genérico (fallback / categorías sin modal específico) ──── */}
      {docGenerico && (
        <div className="legado-preview-overlay" onClick={cerrarModal}>
          <div className="legado-modal-doc" onClick={e => e.stopPropagation()}>
            <div className="legado-preview-header">
              <span className="legado-modal-doc-titulo">{docGenerico.titulo}</span>
              <button onClick={cerrarModal} aria-label="Cerrar"><X size={18} /></button>
            </div>
            <div className="legado-modal-doc-body">
              <div style={{ marginBottom: '16px', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Categoría</p>
                <p style={{ margin: '0 0 10px', fontSize: '14px', color: '#1e293b', fontWeight: 600 }}>{docGenerico.categoria || 'Documento'}</p>
                <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>Archivos adjuntos a este documento.</p>
              </div>
              {docGenerico.archivos?.length > 0 ? (
                <ul className="legado-archivos-lista">
                  {docGenerico.archivos.map(archivo => (
                    <li key={archivo.id} className="legado-archivo-item">
                      <div className="legado-archivo-nombre"><FileText size={16} /><span>{archivo.nombre_archivo}</span></div>
                      <div className="legado-archivo-acciones">
                        <button
                          className="legado-btn-accion"
                          onClick={() => handlePreviewCustom({ nombre_archivo: archivo.nombre_archivo, url: archivo.ruta_almacenamiento })}
                          title="Ver"
                        ><Eye size={16} /></button>
                        {docGenerico.permiso_individual === 'LECTURA_DESCARGA' && (
                          <button
                            className="legado-btn-accion legado-btn-descarga"
                            onClick={() => handleDescargarArchivo(archivo.ruta_almacenamiento, archivo.nombre_archivo)}
                            title="Descargar"
                          ><Download size={16} /></button>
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

      {/* ── Modal recuerdo ──────────────────────────────────────────────── */}
      {recuerdoAbierto && (
        <div className="legado-preview-overlay" onClick={() => setRecuerdoAbierto(null)}>
          <div className="legado-modal-doc" onClick={e => e.stopPropagation()}>
            <div className="legado-preview-header">
              <span className="legado-modal-doc-titulo">{recuerdoAbierto.titulo}</span>
              <button onClick={() => setRecuerdoAbierto(null)} aria-label="Cerrar"><X size={18} /></button>
            </div>
            <div className="legado-modal-doc-body">
              <p style={{ color: '#1e293b', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
                {recuerdoAbierto.mensaje_cifrado || recuerdoAbierto.descripcion || recuerdoAbierto.mensaje || 'Contenido no disponible.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Vista previa de archivo (iframe) ───────────────────────────── */}
      {vistaPrevia && (
        <div className="legado-preview-overlay" onClick={() => setVistaPrevia(null)}>
          <div className="legado-preview-card" onClick={e => e.stopPropagation()}>
            <div className="legado-preview-header">
              <span>{vistaPrevia.nombre}</span>
              <button onClick={() => setVistaPrevia(null)} aria-label="Cerrar"><X size={18} /></button>
            </div>
            <iframe src={vistaPrevia.url} title={vistaPrevia.nombre} className="legado-preview-frame" />
          </div>
        </div>
      )}

    </div>
  );
};

// ─── Componente principal ─────────────────────────────────────────────────
const LegadoPage = () => {
  const { token } = useParams();

  const [fase,          setFase]         = useState('cargando');
  const [infoEnlace,    setInfoEnlace]   = useState(null);
  const [errorMsg,      setErrorMsg]     = useState('');
  const [errorCurp,     setErrorCurp]    = useState('');
  const [cargandoCurp,  setCargandoCurp] = useState(false);
  const [sessionToken,  setSessionToken] = useState(null);
  const [datosLegado,   setDatosLegado]  = useState(null);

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

  return (
    <div className="legado-layout">
      {fase === 'cargando'    && <PantallaCarga />}
      {fase === 'error'       && <PantallaError mensaje={errorMsg} />}
      {fase === 'curp'        && infoEnlace && (
        <PantallaCurp
          titularNombre={infoEnlace.titular_nombre}
          contactoNombre={infoEnlace.contacto_nombre}
          onVerificado={handleVerificarCurp}
          cargando={cargandoCurp}
          error={errorCurp}
        />
      )}
      {fase === 'documentos'  && datosLegado && (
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
