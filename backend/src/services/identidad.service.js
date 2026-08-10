const pool = require('../config/db');
const documentosService = require('./documentos.service'); // Tu servicio base genérico
const identidadModel = require('../models/identidad.model');
const documentoModel = require('../models/documento.model');

class IdentidadService {

  async listar(usuarioId) {
    const { expedientes } = await identidadModel.listarIdentidad(usuarioId);
    const tipos = await identidadModel.listarTipos();
    return { expedientes, tipos };
  }

  async registrar(usuarioId, body, files) {
    // files could be an array of multer files
    const { titulo, descripcion, estado_documento, nombre_padre, nombre_madre, archivos_data } = body;
    // archivos_data is a JSON string of array with { tipo_documento_id, curp_texto, fecha_vencimiento, index }

    if (!titulo) {
      throw { status: 400, message: 'Falta el título del expediente.' };
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const categoriaId = await documentoModel.obtenerCategoriaId('IDENTIDAD');

      const documentoId = await documentosService.crearDocumentoBase({
        usuario_id: usuarioId,
        categoria_id: categoriaId,
        titulo,
        descripcion,
        estado_documento: estado_documento || 'borrador',
        fecha_vencimiento: null
      }, null, connection); // No file attached to the base document itself

      const sqlIdentidad = `INSERT INTO identidad (documento_id, nombre_padre, nombre_madre) VALUES (?, ?, ?)`;
      const [resId] = await connection.execute(sqlIdentidad, [
        documentoId,
        nombre_padre || null,
        nombre_madre || null
      ]);
      const identidadId = resId.insertId;

      if (archivos_data && files && files.length > 0) {
        let parsedData = [];
        try { parsedData = JSON.parse(archivos_data); } catch(e) {}
        
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const fileData = parsedData.find(d => d.index === i) || {};
          
          const sqlFile = `INSERT INTO identidad_archivos (identidad_id, tipo_documento_id, curp_texto, ruta_almacenamiento, nombre_archivo, fecha_vencimiento) VALUES (?, ?, ?, ?, ?, ?)`;
          await connection.execute(sqlFile, [
            identidadId,
            fileData.tipo_documento_id,
            fileData.curp_texto || null,
            '/uploads/' + file.filename,
            file.originalname,
            fileData.fecha_vencimiento || null
          ]);
        }
      }

      await connection.commit();
      return documentoId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async actualizar(documentoId, usuarioId, body, files) {
    // We only update the parent and add NEW files.
    // Deletions are handled by a separate endpoint (eliminarArchivo) or we can handle it here if passed
    const { titulo, descripcion, estado_documento, nombre_padre, nombre_madre, archivos_data, archivos_eliminar } = body;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Actualizamos los campos genéricos del documento base
      await documentosService.actualizarDocumentoBase(documentoId, usuarioId, {
        titulo,
        descripcion,
        estado_documento,
      }, null, connection);

      // Obtener identidad_id
      const [idRows] = await connection.execute('SELECT id FROM identidad WHERE documento_id = ?', [documentoId]);
      if (!idRows.length) throw new Error("Identidad not found");
      const identidadId = idRows[0].id;

      // Actualizamos los campos específicos en la tabla identidad
      const sqlIdentidad = `UPDATE identidad SET 
                            nombre_padre = ?,
                            nombre_madre = ?
                            WHERE documento_id = ?`;
      await connection.execute(sqlIdentidad, [
        nombre_padre || null,
        nombre_madre || null,
        documentoId
      ]);
      
      // Delete requested files
      if (archivos_eliminar) {
          let toDelete = [];
          try { toDelete = JSON.parse(archivos_eliminar); } catch(e){}
          for (let aid of toDelete) {
              await connection.execute('DELETE FROM identidad_archivos WHERE id = ? AND identidad_id = ?', [aid, identidadId]);
          }
      }

      // Insert new files
      if (archivos_data && files && files.length > 0) {
        let parsedData = [];
        try { parsedData = JSON.parse(archivos_data); } catch(e) {}
        
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const fileData = parsedData.find(d => d.index === i) || {};
          
          const sqlFile = `INSERT INTO identidad_archivos (identidad_id, tipo_documento_id, curp_texto, ruta_almacenamiento, nombre_archivo, fecha_vencimiento) VALUES (?, ?, ?, ?, ?, ?)`;
          await connection.execute(sqlFile, [
            identidadId,
            fileData.tipo_documento_id,
            fileData.curp_texto || null,
            '/uploads/' + file.filename,
            file.originalname,
            fileData.fecha_vencimiento || null
          ]);
        }
      }

      await connection.commit();
      return { mensaje: 'Expediente de identidad actualizado con éxito.' };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async eliminar(documentoId, usuarioId) {
    // Delegamos la eliminación al servicio genérico para respetar las reglas de negocio (ej: no publicados)
    const resultado = await documentosService.eliminarDocumentoSeguro(documentoId, usuarioId);
    return resultado;
  }

}

module.exports = new IdentidadService();