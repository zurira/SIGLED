const documentoModel = require('../models/documento.model');
const { buildArchivoData } = require('../helpers/utils');

// Límite máximo de archivos que puede tener un usuario en total.
const LIMITE_ARCHIVOS_POR_USUARIO = 500;

class DocumentosService {

    async crearDocumentoBase(datos, file, conn = null) {
        const { usuario_id, categoria_id, titulo, descripcion, estado_documento, fecha_vencimiento } = datos;

        // Verificar límite de archivos solo si viene un archivo nuevo
        if (file) {
            const totalArchivos = await documentoModel.contarArchivosPorUsuario(usuario_id);
            if (totalArchivos >= LIMITE_ARCHIVOS_POR_USUARIO) {
                throw {
                    status: 422,
                    message: `Has alcanzado el límite máximo de ${LIMITE_ARCHIVOS_POR_USUARIO} archivos almacenados. Elimina documentos anteriores antes de subir nuevos.`,
                };
            }
        }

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

    async cambiarEstado(documentoId, usuarioId, estadoDocumento) {
        const esPropio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
        if (!esPropio) {
            throw { status: 403, message: 'No tienes permisos sobre este documento.' };
        }

        if (!estadoDocumento || !['borrador', 'publicado'].includes(estadoDocumento)) {
            throw { status: 400, message: 'Estado inválido. Debe ser "borrador" o "publicado".' };
        }

        await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, estadoDocumento);
        return { mensaje: `Documento marcado como ${estadoDocumento}.`, estado_documento: estadoDocumento };
    }
}

module.exports = new DocumentosService();