const finanzasService = require('../services/finanzas.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

async function listar(req, res) {
  try {
    return res.json(await finanzasService.listar(req.usuario.id));
  } catch (e) { return handleError(res, e); }
}

async function registrar(req, res) {
  try {
    const id = await finanzasService.registrar(req.usuario.id, req.body, req.file);
    return res.status(201).json({ mensaje: 'Cuenta bancaria registrada correctamente.', documento_id: id });
  } catch (e) { return handleError(res, e); }
}

async function obtener(req, res) {
  try {
    return res.json(await finanzasService.obtener(req.params.documentoId));
  } catch (e) { return handleError(res, e); }
}

async function actualizar(req, res) {
  try {
    await finanzasService.actualizar(req.params.documentoId, req.usuario.id, req.body, req.file);
    return res.json({ mensaje: 'La cuenta bancaria ha sido actualizada correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function eliminar(req, res) {
  try {
    await finanzasService.eliminar(req.params.id, req.usuario.id);
    return res.json({ mensaje: 'Cuenta bancaria eliminada correctamente.' });
  } catch (e) { return handleError(res, e); }
}

// ─── Archivos individuales ────────────────────────────────────────────────

async function subirArchivo(req, res) {
  try {
    const id = await finanzasService.agregarArchivo(
      req.params.documentoId,
      req.usuario.id,
      req.file,
      req.body.tipo_doc
    );
    return res.status(201).json({ mensaje: 'Archivo agregado correctamente.', archivo_id: id });
  } catch (e) { return handleError(res, e); }
}

async function eliminarArchivo(req, res) {
  try {
    await finanzasService.eliminarArchivo(
      req.params.documentoId,
      req.params.archivoId,
      req.usuario.id
    );
    return res.json({ mensaje: 'Archivo eliminado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function reemplazarArchivo(req, res) {
  try {
    await finanzasService.reemplazarArchivo(
      req.params.documentoId,
      req.params.archivoId,
      req.usuario.id,
      req.file
    );
    return res.json({ mensaje: 'Archivo reemplazado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

module.exports = { listar, registrar, obtener, actualizar, eliminar, subirArchivo, eliminarArchivo, reemplazarArchivo };
