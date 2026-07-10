const ContactoService = require('../services/contacto.service');

const contactosController = {
    crearContacto: async (req, res) => {
        try {
            const titular_id = req.user.id; // Proveniente del middleware de sesión
            const resultado = await ContactoService.registrarContacto(titular_id, req.body);
            return res.status(201).json(resultado);
        } catch (error) {
            return res.status(error.status || 500).json({ message: error.message || "Error interno del servidor." });
        }
    },

    obtenerContactos: async (req, res) => {
        try {
            const titular_id = req.user.id;
            const contactos = await ContactoService.obtainDirectorio(titular_id);
            return res.status(200).json(contactos);
        } catch (error) {
            return res.status(500).json({ message: "Error al consultar el directorio de contactos." });
        }
    },

    obtenerContactoPorId: async (req, res) => {
        try {
            const titular_id = req.user.id;
            const contacto = await ContactoService.obtenerDetalleContacto(req.params.id, titular_id);
            return res.status(200).json(contacto);
        } catch (error) {
            return res.status(error.status || 500).json({ message: error.message || "Error al obtener detalles del contacto." });
        }
    },

    actualizarContacto: async (req, res) => {
        try {
            const titular_id = req.user.id;
            const resultado = await ContactoService.actualizarDatosContacto(req.params.id, titular_id, req.body);
            return res.status(200).json(resultado);
        } catch (error) {
            return res.status(error.status || 500).json({ message: error.message || "Error al actualizar el contacto." });
        }
    },

    eliminarContacto: async (req, res) => {
        try {
            const titular_id = req.user.id;
            const resultado = await ContactoService.removerContacto(req.params.id, titular_id);
            return res.status(200).json(resultado);
        } catch (error) {
            return res.status(error.status || 500).json({ message: error.message || "Error al eliminar el contacto." });
        }
    }
};

module.exports = contactosController;