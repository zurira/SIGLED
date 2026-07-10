const db = require('../config/db'); // Pool de conexiones a la BD

const ContactoModel = {
    async buscarPorId(id, titular_id) {
        const query = 'SELECT * FROM contactos WHERE id = ? AND titular_id = ?';
        const [rows] = await db.query(query, [id, titular_id]);
        return rows[0] || null;
    },

    async buscarPorCorreo(titular_id, correo) {
        const query = 'SELECT id FROM contactos WHERE titular_id = ? AND correo_contacto1 = ?';
        const [rows] = await db.query(query, [titular_id, correo]);
        return rows[0] || null;
    },

    async buscarPorCorreoExcluyendoId(titular_id, correo, id) {
        const query = 'SELECT id FROM contactos WHERE titular_id = ? AND correo_contacto1 = ? AND id != ?';
        const [rows] = await db.query(query, [titular_id, correo, id]);
        return rows[0] || null;
    },

    async listarTodos(titular_id) {
        const query = `
      SELECT id, nombre_contacto, correo_contacto1, correo_contacto2, 
             telefono_contacto, curp_rfc, parentesco, es_guardian, usuario_registrado_id
      FROM contactos 
      WHERE titular_id = ? 
      ORDER BY nombre_contacto ASC
    `;
        const [rows] = await db.query(query, [titular_id]);
        return rows;
    },

    async insertar(datos) {
        const query = `
      INSERT INTO contactos 
      (titular_id, nombre_contacto, correo_contacto1, correo_contacto2, telefono_contacto, curp_rfc, parentesco) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
        const [result] = await db.query(query, [
            datos.titular_id,
            datos.nombre_contacto,
            datos.correo_contacto1,
            datos.correo_contacto2,
            datos.telefono_contacto,
            datos.curp_rfc,
            datos.parentesco
        ]);
        return result.insertId;
    },

    async modificar(id, titular_id, datos) {
        const query = `
      UPDATE contactos 
      SET nombre_contacto = COALESCE(?, nombre_contacto),
          correo_contacto1 = COALESCE(?, correo_contacto1),
          correo_contacto2 = ?,
          telefono_contacto = ?,
          parentesco = ?
      WHERE id = ? AND titular_id = ?
    `;
        const [result] = await db.query(query, [
            datos.nombre_contacto,
            datos.correo_contacto1,
            datos.correo_contacto2,
            datos.telefono_contacto,
            datos.parentesco,
            id,
            titular_id
        ]);
        return result.affectedRows > 0;
    },

    async borrar(id, titular_id) {
        const query = 'DELETE FROM contactos WHERE id = ? AND titular_id = ?';
        const [result] = await db.query(query, [id, titular_id]);
        return result.affectedRows > 0;
    }
};

module.exports = ContactoModel;