const documentoModel = require('../models/documento.model');
const { buildArchivoData } = require('../helpers/utils');

class DocumentosService {

    async crearDocumentoBase(datos, file, conn = null) {
        const { usuario_id, categoria_id, titulo, descripcion, estado_documento, fecha_vencimiento } = datos;

        const archivoData = file ? buildArchivoData(file) : null;

        // Insertar en la tabla documentos
        const documentoId = await documentoModel.crearDocumento(
            usuario_id,
            categoria_id,
            titulo,
            descripcion,
            archivoData,
            fecha_vencimiento,
            conn
        );

        // Si se especificó un estado inicial que no sea borrador, lo actualizamos
        if (estado_documento && estado_documento !== 'borrador') {
            await documentoModel.actualizarEstadoDocumento(documentoId, usuario_id, estado_documento, conn);
        }

        return documentoId;
    }

    async actualizarDocumentoBase(documentoId, usuarioId, datos, file, conn = null) {
        const { titulo, descripcion, estado_documento, fecha_vencimiento } = datos;

        const esPropio = await documentoModel.verificarPropiedad(documentoId, usuarioId, conn);
        if (!esPropio) {
            throw { status: 403, message: 'No tienes permisos sobre este documento.' };
        }

        const c = conn || pool;

        // Actualizamos campos básicos
        await c.execute(
            `UPDATE documentos 
       SET titulo = COALESCE(?, titulo), 
           descripcion = COALESCE(?, descripcion), 
           estado_documento = COALESCE(?, estado_documento),
           fecha_vencimiento = CASE WHEN ? = 'undefined' THEN fecha_vencimiento ELSE ? END,
           actualizado_en = NOW()
       WHERE id = ? AND usuario_id = ?`,
            [
                titulo || null,
                descripcion || null,
                estado_documento || null,
                fecha_vencimiento === undefined ? 'undefined' : 'defined',
                fecha_vencimiento || null,
                documentoId,
                usuarioId
            ]
        );

        // Si subió un nuevo archivo, reemplazamos
        if (file) {
            const archivoData = buildArchivoData(file);
            await documentoModel.guardarArchivo(documentoId, archivoData, c);
        }
    }

    async eliminarDocumentoSeguro(documentoId, usuarioId) {
        const esPropio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
        if (!esPropio) {
            throw { status: 403, message: 'No tienes permisos sobre este documento.' };
        }

        // Aquí puedes meter reglas adicionales (ej: no eliminar si estado_documento === 'publicado')
        const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
        if (!eliminado) {
            throw { status: 404, message: 'Documento no encontrado.' };
        }
        return { mensaje: 'Documento eliminado exitosamente.' };
    }
}

module.exports = new DocumentosService();