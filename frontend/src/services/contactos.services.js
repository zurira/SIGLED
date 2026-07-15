import api from './api';

const contactoService = {
  // 1. Obtener todos los contactos del usuario autenticado
  async listar() {
    const response = await api.get('/contactos');
    return response.data;
  },

  // 2. Registrar un nuevo contacto
  async crear(datos) {
    const response = await api.post('/contactos', datos);
    return response.data;
  },

  // 3. Actualizar un contacto existente (Edición)
  async actualizar(id, datos) {
    const response = await api.put(`/contactos/${id}`, datos);
    return response.data;
  },

  // 4. Eliminar un contacto de la base de datos por su ID
  async eliminar(id) {
    const response = await api.delete(`/contactos/${id}`);
    return response.data;
  }
};

export default contactoService;