import api from './api';

// Formulario público — sin auth
export const enviarSolicitudLiberacion = async (formData) => {
  const res = await api.post('/liberacion/solicitar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

// Guardián — sin auth (token en URL)
export const getInfoGuardian = async (token) => {
  const res = await api.get(`/liberacion/guardian/${token}`);
  return res.data;
};

export const enviarVotoGuardian = async (token, formData) => {
  const res = await api.post(`/liberacion/guardian/${token}/votar`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

// Cancelación — sin auth (token en URL)
export const cancelarLiberacion = async (token) => {
  const res = await api.get(`/liberacion/cancelar/${token}`);
  return res.data;
};

// Estado para titular autenticado
export const getLiberacionEstado = async () => {
  const res = await api.get('/liberacion/estado');
  return res.data;
};

// Obtener token de cancelación activo (para botón en notificaciones)
// Devuelve { token, sinProceso, error } según el caso
export const getTokenCancelacion = async () => {
  const res = await api.get('/liberacion/token-cancelacion');
  return res.data;
};

// ─── Legado (sesión de invitado) ──────────────────────────────────────────

// Obtener el detalle completo de un documento en la sesión de legado
export const getLegadoDetalleDocumento = async (token, docId, sessionToken) => {
  const res = await api.get(`/legado/${token}/documentos/${docId}/detalle`, {
    headers: { 'X-Session-Token': sessionToken },
  });
  return res.data;
};
