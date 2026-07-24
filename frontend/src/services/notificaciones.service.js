import api from './api';

export const getNotificaciones = async (soloNoLeidas = false) => {
  const res = await api.get('/notificaciones', {
    params: soloNoLeidas ? { soloNoLeidas: 'true' } : {},
  });
  return res.data; // { notificaciones, no_leidas }
};

export const getContador = async () => {
  const res = await api.get('/notificaciones/contador');
  return res.data.no_leidas;
};

export const marcarLeida = async (id) => {
  const res = await api.patch(`/notificaciones/${id}/leida`);
  return res.data;
};

export const marcarTodasLeidas = async () => {
  const res = await api.patch('/notificaciones/leer-todas');
  return res.data;
};

export const eliminarNotificacion = async (id) => {
  const res = await api.delete(`/notificaciones/${id}`);
  return res.data;
};
