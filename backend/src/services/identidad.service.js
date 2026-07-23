const pool = require('../config/db');
const documentosService = require('./documentos.service'); // Tu servicio base genérico
const identidadModel = require('../models/identidad.model');
const documentoModel = require('../models/documento.model');

class IdentidadService {

  async listar(usuarioId) {
    const data = await identidadModel.listarIdentidad(usuarioId);
    const tipos = await identidadModel.listarTipos();

    // Mapeamos los campos del archivo de forma limpia si existen
    if (data && data.documentos) {
      data.documentos = data.documentos.map(doc => {
        const ruta = doc.archivo_path || null;
        return {
          ...doc,
          ruta_almacenamiento: ruta,
          // Extrae el nombre de archivo del path de forma segura sin importar el SO (Win/Linux)
          nombre_archivo: ruta ? ruta.replace(/^.*[\\/]/, '') : null
        };
      });
    }

    return { ...data, tipos };
  }

  async registrar(usuarioId, body, file) {
    const { titulo, descripcion, tipo_documento_id, estado_documento, fecha_vencimiento, curp_texto, nombre_padre, nombre_madre } = body;

    if (!titulo || !tipo_documento_id) {
      throw { status: 400, message: 'Faltan campos obligatorios: título y tipo de documento.' };
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const categoriaId = await documentoModel.obtenerCategoriaId('IDENTIDAD');

      const cleanVencimiento = (fecha_vencimiento && fecha_vencimiento !== 'null' && fecha_vencimiento !== 'undefined' && fecha_vencimiento !== '') ? fecha_vencimiento : null;

      // Creamos el documento base genérico dentro de la transacción
      const documentoId = await documentosService.crearDocumentoBase({
        usuario_id: usuarioId,
        categoria_id: categoriaId,
        titulo,
        descripcion,
        estado_documento: estado_documento || 'borrador',
        fecha_vencimiento: cleanVencimiento
      }, file, connection);

      // Guardamos la relación específica en la tabla 'identidad'
      const sqlIdentidad = `INSERT INTO identidad (documento_id, tipo_documento_id, curp_texto, nombre_padre, nombre_madre) VALUES (?, ?, ?, ?, ?)`;
      await connection.execute(sqlIdentidad, [
        documentoId,
        tipo_documento_id,
        curp_texto || null,
        nombre_padre || null,
        nombre_madre || null
      ]);
      await connection.commit();
      return documentoId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async actualizar(documentoId, usuarioId, body, file) {
    const { titulo, descripcion, tipo_documento_id, estado_documento, fecha_vencimiento, curp_texto, nombre_padre, nombre_madre } = body;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const cleanVencimiento = fecha_vencimiento !== undefined 
        ? ((fecha_vencimiento && fecha_vencimiento !== 'null' && fecha_vencimiento !== 'undefined' && fecha_vencimiento !== '') ? fecha_vencimiento : null)
        : undefined;

      // Actualizamos los campos genéricos del documento base
      await documentosService.actualizarDocumentoBase(documentoId, usuarioId, {
        titulo,
        descripcion,
        estado_documento,
        fecha_vencimiento: cleanVencimiento
      }, file, connection);

      // Actualizamos los campos específicos en la tabla identidad
      const sqlIdentidad = `UPDATE identidad SET 
                            tipo_documento_id = COALESCE(?, tipo_documento_id),
                            curp_texto = ?,
                            nombre_padre = ?,
                            nombre_madre = ?
                            WHERE documento_id = ?`;
      await connection.execute(sqlIdentidad, [
        tipo_documento_id || null,
        curp_texto || null,
        nombre_padre || null,
        nombre_madre || null,
        documentoId
      ]);
      await connection.commit();
      return { mensaje: 'Documento de identidad actualizado con éxito.' };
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