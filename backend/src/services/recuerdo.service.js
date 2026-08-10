const RecuerdoModel = require('../models/recuerdo.model');

const RecuerdoService = {

  crearRecuerdo: async (usuarioId, data) => {
    if (!data.titulo || !data.mensaje_cifrado) {
      throw { status: 400, message: 'Título y mensaje son obligatorios.' };
    }
    // Asegurar que el usuario_id venga del token, no del body
    return await RecuerdoModel.crear({ ...data, usuario_id: usuarioId });
  },

  listarRecuerdos: async (usuarioId) => {
    return await RecuerdoModel.listarPorUsuario(usuarioId);
  },

  // Verifica propiedad antes de devolver
  obtenerRecuerdo: async (id, usuarioId) => {
    const recuerdo = await RecuerdoModel.buscarPorId(id);
    if (!recuerdo) throw { status: 404, message: 'Recuerdo no encontrado.' };
    if (recuerdo.usuario_id !== usuarioId)
      throw { status: 403, message: 'No tienes permiso para ver este recuerdo.' };
    return recuerdo;
  },

  // Verifica propiedad antes de actualizar
  actualizarRecuerdo: async (id, usuarioId, data) => {
    const recuerdo = await RecuerdoModel.buscarPorId(id);
    if (!recuerdo) throw { status: 404, message: 'Recuerdo no encontrado.' };
    if (recuerdo.usuario_id !== usuarioId)
      throw { status: 403, message: 'No tienes permiso para editar este recuerdo.' };
    await RecuerdoModel.actualizar(id, data);
    return { message: 'Recuerdo actualizado correctamente.' };
  },

  // Verifica propiedad antes de eliminar
  eliminarRecuerdo: async (id, usuarioId) => {
    const recuerdo = await RecuerdoModel.buscarPorId(id);
    if (!recuerdo) throw { status: 404, message: 'Recuerdo no encontrado.' };
    if (recuerdo.usuario_id !== usuarioId)
      throw { status: 403, message: 'No tienes permiso para eliminar este recuerdo.' };
    await RecuerdoModel.eliminar(id);
    return { message: 'Recuerdo eliminado correctamente.' };
  },
};

module.exports = RecuerdoService;
