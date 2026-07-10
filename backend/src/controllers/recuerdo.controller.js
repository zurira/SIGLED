const RecuerdoService = require('../services/recuerdo.service');

exports.crear = async (req, res) => {
    try {
        const id = await RecuerdoService.crearRecuerdo(req.body);
        res.status(201).json({ id, message: 'Recuerdo creado' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

exports.listar = async (req, res) => {
    try {
        const recuerdos = await RecuerdoService.listarRecuerdos(req.params.usuario_id);
        res.json(recuerdos);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.obtener = async (req, res) => {
    try {
        const recuerdo = await RecuerdoService.obtenerRecuerdo(req.params.id);
        res.json(recuerdo);
    } catch (err) {
        res.status(404).json({ error: err.message });
    }
};

exports.actualizar = async (req, res) => {
    try {
        const result = await RecuerdoService.actualizarRecuerdo(req.params.id, req.body);
        res.json(result);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

exports.eliminar = async (req, res) => {
    try {
        const result = await RecuerdoService.eliminarRecuerdo(req.params.id);
        res.json(result);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};
