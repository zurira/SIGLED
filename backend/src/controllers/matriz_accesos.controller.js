const matrizAccesosService = require('../services/matriz_accesos.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

/**
 * GET /documentos/matriz/categoria/:categoria
 * Obtener matriz de accesos (contactos x documentos) para una categoría
 */
async function obtenerMatrizCategoria(req, res) {
  try {
    const { categoria } = req.params;
    const usuarioId = req.usuario.id;

    if (!categoria) {
      return res.status(400).json({ error: 'La categoría es obligatoria.' });
    }

    const resultado = await matrizAccesosService.obtenerMatrizPorCategoria(usuarioId, categoria);
    return res.json(resultado);
  } catch (e) {
    return handleError(res, e);
  }
}

/**
 * GET /documentos/matriz/recuerdos
 * Obtener matriz de accesos para recuerdos
 */
async function obtenerMatrizRecuerdos(req, res) {
  try {
    const usuarioId = req.usuario.id;
    const resultado = await matrizAccesosService.obtenerMatrizRecuerdos(usuarioId);
    return res.json(resultado);
  } catch (e) {
    return handleError(res, e);
  }
}

/**
 * POST /documentos/matriz
 * Guardar múltiples permisos de la matriz
 * Body: { permisos: [{ contactoId, documentoId, recuerdoId, permiso }] }
 */
async function guardarMatriz(req, res) {
  try {
    const { permisos } = req.body;
    const usuarioId = req.usuario.id;

    if (!Array.isArray(permisos)) {
      return res.status(400).json({ error: 'Los permisos deben ser un array.' });
    }

    await matrizAccesosService.guardarMatriz(usuarioId, permisos);
    return res.json({ mensaje: 'Permisos guardados correctamente.' });
  } catch (e) {
    return handleError(res, e);
  }
}

/**
 * DELETE /documentos/matriz/:contactoId/:documentoId
 * Eliminar permiso específico
 */
async function eliminarPermiso(req, res) {
  try {
    const { contactoId, documentoId } = req.params;
    const usuarioId = req.usuario.id;

    await matrizAccesosService.eliminarPermiso(usuarioId, contactoId, documentoId);
    return res.json({ mensaje: 'Permiso eliminado correctamente.' });
  } catch (e) {
    return handleError(res, e);
  }
}

/**
 * GET /documentos/matriz/contacto/:contactoId
 * Obtener resumen de permisos de un contacto específico
 */
async function obtenerPermisosContacto(req, res) {
  try {
    const { contactoId } = req.params;
    const usuarioId = req.usuario.id;
    const resultado = await matrizAccesosService.obtenerPermisosPorContacto(usuarioId, contactoId);
    return res.json({ permisos: resultado });
  } catch (e) {
    return handleError(res, e);
  }
}

module.exports = {
  obtenerMatrizCategoria,
  obtenerMatrizRecuerdos,
  guardarMatriz,
  eliminarPermiso,
  obtenerPermisosContacto,
};
