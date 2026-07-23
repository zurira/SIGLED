const db = require('../config/db');

// Valor centinela para "sin referencia" (no NULL, para que UNIQUE funcione)
const SIN_REF = 0;

const MatrizAccesosModel = {

  // ─── Obtener matriz por categoría ────────────────────────────────────────
  async obtenerMatrizPorCategoria(usuarioId, categoria) {
    // 1. Contactos del titular
    const [contactos] = await db.query(
      `SELECT id, nombre_contacto, parentesco
       FROM contactos
       WHERE titular_id = ?
       ORDER BY nombre_contacto ASC`,
      [usuarioId]
    );

    // 2. Todos los documentos de la categoría (publicados + borradores)
    //    Excluir recibos de servicios (bienes_recibos) que también usan categoría BIENES
    //    Un documento "padre" de bien tiene entrada en bienes_inmuebles o bienes_muebles
    //    Los recibos tienen entrada en bienes_recibos — se excluyen aquí
    const [documentos] = await db.query(
      `SELECT d.id, d.titulo, d.estado_documento, c.nombre AS nombre_categoria
       FROM documentos d
       JOIN categorias c ON d.categoria_id = c.id
       WHERE d.usuario_id = ?
         AND UPPER(c.nombre) = ?
         AND (
           EXISTS (SELECT 1 FROM bienes_inmuebles WHERE documento_id = d.id)
           OR EXISTS (SELECT 1 FROM bienes_muebles   WHERE documento_id = d.id)
           OR UPPER(c.nombre) != 'BIENES'
         )
       ORDER BY d.estado_documento DESC, d.titulo ASC`,
      [usuarioId, categoria.toUpperCase()]
    );

    // 3. Permisos guardados
    let matrizPermisos = {};
    if (documentos.length > 0) {
      const ids = documentos.map(d => d.id);
      const ph  = ids.map(() => '?').join(',');
      const [permisos] = await db.query(
        `SELECT contacto_id, documento_id, permiso
         FROM matriz_accesos
         WHERE documento_id IN (${ph}) AND recuerdo_id = 0`,
        ids
      );
      permisos.forEach(p => {
        matrizPermisos[`${p.contacto_id}_${p.documento_id}`] = p.permiso;
      });
    }

    return { contactos, documentos, matrizPermisos };
  },

  // ─── Obtener matriz para Recuerdos ───────────────────────────────────────
  async obtenerMatrizRecuerdos(usuarioId) {
    const [contactos] = await db.query(
      `SELECT id, nombre_contacto, parentesco
       FROM contactos
       WHERE titular_id = ?
       ORDER BY nombre_contacto ASC`,
      [usuarioId]
    );

    // Recuerdos: mostrar todos (publicado + borrador)
    const [recuerdos] = await db.query(
      `SELECT id, titulo, estado
       FROM recuerdos
       WHERE usuario_id = ?
       ORDER BY estado DESC, titulo ASC`,
      [usuarioId]
    );

    let matrizPermisos = {};
    if (recuerdos.length > 0) {
      const ids = recuerdos.map(r => r.id);
      const ph  = ids.map(() => '?').join(',');
      const [permisos] = await db.query(
        `SELECT contacto_id, recuerdo_id, permiso
         FROM matriz_accesos
         WHERE recuerdo_id IN (${ph}) AND documento_id = 0`,
        ids
      );
      permisos.forEach(p => {
        matrizPermisos[`${p.contacto_id}_${p.recuerdo_id}`] = p.permiso;
      });
    }

    return { contactos, recuerdos, matrizPermisos };
  },

  // ─── Upsert permiso ──────────────────────────────────────────────────────
  async guardarPermiso(contactoId, documentoId, recuerdoId, permiso) {
    const docId = documentoId || SIN_REF;
    const recId = recuerdoId  || SIN_REF;
    const [result] = await db.query(
      `INSERT INTO matriz_accesos (contacto_id, documento_id, recuerdo_id, permiso)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE permiso = VALUES(permiso)`,
      [contactoId, docId, recId, permiso]
    );
    return result.affectedRows > 0;
  },

  // ─── Eliminar permiso ────────────────────────────────────────────────────
  async eliminarPermiso(contactoId, documentoId, recuerdoId) {
    const docId = documentoId || SIN_REF;
    const recId = recuerdoId  || SIN_REF;
    const [result] = await db.query(
      `DELETE FROM matriz_accesos
       WHERE contacto_id = ? AND documento_id = ? AND recuerdo_id = ?`,
      [contactoId, docId, recId]
    );
    return result.affectedRows > 0;
  },

  // ─── Obtener resumen de permisos de un contacto ─────────────────────────
  // Devuelve un array de { categoria, documento_id, titulo, estado_documento, permiso }
  async obtenerPermisosPorContacto(contactoId) {
    const [rows] = await db.query(
      `SELECT 
         UPPER(c.nombre)  AS categoria,
         d.id             AS documento_id,
         d.titulo,
         d.estado_documento,
         m.permiso
       FROM matriz_accesos m
       JOIN documentos d  ON d.id = m.documento_id
       JOIN categorias c  ON c.id = d.categoria_id
       WHERE m.contacto_id = ?
         AND m.documento_id != 0
         AND m.permiso != 'NINGUNO'
       ORDER BY c.nombre, d.titulo`,
      [contactoId]
    );

    // También recuerdos
    const [recuerdos] = await db.query(
      `SELECT 
         'RECUERDOS'  AS categoria,
         r.id         AS documento_id,
         r.titulo,
         r.estado     AS estado_documento,
         m.permiso
       FROM matriz_accesos m
       JOIN recuerdos r ON r.id = m.recuerdo_id
       WHERE m.contacto_id = ?
         AND m.recuerdo_id != 0
         AND m.permiso != 'NINGUNO'
       ORDER BY r.titulo`,
      [contactoId]
    );

    return [...rows, ...recuerdos];
  },

  // ─── Limpiar todos los permisos de un contacto ───────────────────────────
  async limpiarPermisosPorContacto(contactoId) {
    const [result] = await db.query(
      'DELETE FROM matriz_accesos WHERE contacto_id = ?',
      [contactoId]
    );
    return result.affectedRows;
  },
};

module.exports = MatrizAccesosModel;
