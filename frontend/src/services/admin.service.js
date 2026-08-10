// ============================================================
// admin.service.js — Funciones API del panel de administración
// ============================================================
import api from './api';

export const getMetricas = async () => {
  const res = await api.get('/admin/metricas');
  return res.data;
};

// ─── Titulares ──────────────────────────────────────────────

export const getTitulares = async ({ pagina = 1, busqueda = '' } = {}) => {
  const res = await api.get('/admin/titulares', { params: { pagina, busqueda } });
  return res.data;
};

export const getTitular = async (id) => {
  const res = await api.get(`/admin/titulares/${id}`);
  return res.data;
};

export const crearTitular = async ({ nombre_completo, correo }) => {
  const res = await api.post('/admin/titulares', { nombre_completo, correo });
  return res.data;
};

export const actualizarTitular = async (id, { nombre_completo, correo }) => {
  const res = await api.put(`/admin/titulares/${id}`, { nombre_completo, correo });
  return res.data;
};

export const bloquearTitular = async (id, horas = 24) => {
  const res = await api.patch(`/admin/titulares/${id}/bloquear`, { horas });
  return res.data;
};

export const desbloquearTitular = async (id) => {
  const res = await api.patch(`/admin/titulares/${id}/desbloquear`);
  return res.data;
};

export const restablecerAccesoTitular = async (id, nuevo_correo) => {
  const res = await api.patch(`/admin/titulares/${id}/restablecer-acceso`, { nuevo_correo });
  return res.data;
};

export const activarTitular = async (id) => {
  const res = await api.post(`/admin/titulares/${id}/activar`);
  return res.data;
};

export const desactivarTitular = async (id) => {
  const res = await api.delete(`/admin/titulares/${id}`);
  return res.data;
};

// ─── Liberaciones ───────────────────────────────────────────

export const getLiberacionesActivas = async () => {
  const res = await api.get('/admin/liberaciones');
  return res.data;
};

// ─── Notificaciones ─────────────────────────────────────────

export const getAdminNotifications = async (soloNoLeidas = false) => {
  const res = await api.get('/admin/notificaciones', { params: { soloNoLeidas } });
  return res.data;
};

export const markNotificationRead = async (id) => {
  const res = await api.patch(`/admin/notificaciones/${id}/leer`);
  return res.data;
};

export const markAllNotificationsRead = async () => {
  const res = await api.patch('/admin/notificaciones/leer-todas');
  return res.data;
};

// ─── Perfil ─────────────────────────────────────────────────

export const getAdminProfile = async () => {
  const res = await api.get('/admin/perfil');
  return res.data;
};

export const updateAdminProfile = async (datos) => {
  const res = await api.put('/admin/perfil', datos);
  return res.data;
};

export const updateAdminPassword = async (datos) => {
  const res = await api.put('/admin/perfil/contrasena', datos);
  return res.data;
};
