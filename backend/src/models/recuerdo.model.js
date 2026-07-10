const db = require('../config/db');

const RecuerdoModel = {
    crear: async (data) => {
        const { usuario_id, titulo, mensaje_cifrado, enlace_privado, estado } = data;
        const [result] = await db.query(
            `INSERT INTO recuerdos (usuario_id, titulo, mensaje_cifrado, enlace_privado, estado)
       VALUES (?, ?, ?, ?, ?)`,
            [usuario_id, titulo, mensaje_cifrado, enlace_privado, estado || 'borrador']
        );
        return result.insertId;
    },

    listarPorUsuario: async (usuario_id) => {
        const [rows] = await db.query(
            `SELECT * FROM recuerdos WHERE usuario_id = ?`,
            [usuario_id]
        );
        return rows;
    },

    buscarPorId: async (id) => {
        const [rows] = await db.query(`SELECT * FROM recuerdos WHERE id = ?`, [id]);
        return rows[0];
    },

    actualizar: async (id, data) => {
        const { titulo, mensaje_cifrado, enlace_privado, estado } = data;
        await db.query(
            `UPDATE recuerdos SET titulo=?, mensaje_cifrado=?, enlace_privado=?, estado=? WHERE id=?`,
            [titulo, mensaje_cifrado, enlace_privado, estado, id]
        );
    },

    eliminar: async (id) => {
        await db.query(`DELETE FROM recuerdos WHERE id=?`, [id]);
    }
};

module.exports = RecuerdoModel;
