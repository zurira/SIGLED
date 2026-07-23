import api from './api';

export const getPerfil = async () => {
  const response = await api.get('/perfil');
  return response.data;
};

export const updatePerfil = async (datos) => {
  const response = await api.put('/perfil', datos);
  return response.data;
};
