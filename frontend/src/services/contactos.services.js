import api from './api'; // Reutilizamos tu configuración de Axios que ya maneja tokens

const contactoService = {
  // 1. Obtener todos los contactos del usuario autenticado
  async listar() {
    const response = await api.get('/contactos');
    return response.data; // Retorna el arreglo de contactos directamente
  },

  // 2. Registrar un nuevo contacto
  async crear({ nombre_contacto, correo_contacto1, telefono_contacto, curp_rfc, parentesco, es_guardian }) {
    const response = await api.post('/contactos', {
      nombre_contacto,
      correo_contacto1,
      telefono_contacto,
      curp_rfc,
      parentesco,
      es_guardian,
    });
    return response.data;
  },

  // 3. Eliminar un contacto de la base de datos por su ID
  async eliminar(id) {
    const response = await api.delete(`/contactos/${id}`);
    return response.data;
  }
};

export default contactoService;