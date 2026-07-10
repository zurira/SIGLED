import api from './api'; // tu instancia axios

const RecuerdosService = {
  listar: (usuarioId) => api.get(`/recuerdos/${usuarioId}`),
  obtener: (id) => api.get(`/recuerdos/detalle/${id}`),
  crear: (data) => api.post('/recuerdos', data),
  actualizar: (id, data) => api.put(`/recuerdos/${id}`, data),
  eliminar: (id) => api.delete(`/recuerdos/${id}`)
};

export default RecuerdosService;
