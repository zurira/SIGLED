const RecuerdoModel = require('../models/recuerdo.model');

const RecuerdoService = {
    crearRecuerdo: async (data) => {
        if (!data.titulo || !data.mensaje_cifrado) {
            throw new Error('Título y mensaje son obligatorios');
        }
        return await RecuerdoModel.crear(data);
    },

    listarRecuerdos: async (usuario_id) => {
        return await RecuerdoModel.listarPorUsuario(usuario_id);
    },

    obtenerRecuerdo: async (id) => {
        const recuerdo = await RecuerdoModel.buscarPorId(id);
        if (!recuerdo) throw new Error('Recuerdo no encontrado');
        return recuerdo;
    },

    actualizarRecuerdo: async (id, data) => {
        await RecuerdoModel.actualizar(id, data);
        return { message: 'Recuerdo actualizado correctamente' };
    },

    eliminarRecuerdo: async (id) => {
        await RecuerdoModel.eliminar(id);
        return { message: 'Recuerdo eliminado correctamente' };
    }
};

module.exports = RecuerdoService;
