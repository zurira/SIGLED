const documentoModel = require('../models/documento.model');
const previsionModel = require('../models/prevision.model');
const { buildArchivoData, parseJsonField, parseBoolean } = require('../utils/documentos.util');
const path = require('path');
const fs = require('fs');

// ─── Utilidad: eliminar archivo físico del disco ───────────────────────────
function borrarArchivoDisco(rutaRelativa) {
  if (!rutaRelativa) return;
  try {
    const nombreArchivo = path.basename(rutaRelativa);
    const rutaAbsoluta = path.join(__dirname, '..', '..', 'uploads', nombreArchivo);
    if (fs.existsSync(rutaAbsoluta)) fs.unlinkSync(rutaAbsoluta);
  } catch (err) {
    console.warn('No se pudo eliminar archivo físico:', rutaRelativa, err.message);
  }
}

async function listar(usuarioId) {
  const seguros = await previsionModel.listarSeguros(usuarioId);
  const afores = await previsionModel.listarAfores(usuarioId);
  return { seguros, afores };
}

async function registrarSeguro(usuarioId, body, files) {
  const beneficiarios = parseJsonField(body.beneficiarios);
  const sumaPorc = beneficiarios.reduce((acc, b) => acc + parseFloat(b.porcentaje || 0), 0);
  if (beneficiarios.length > 0 && Math.abs(sumaPorc - 100) > 0.01) {
    throw { status: 400, message: 'Los porcentajes de beneficiarios deben sumar 100%.' };
  }
  const categoriaId = await documentoModel.obtenerCategoriaId('PREVISION');
  const tituloSeguro = body.aseguradora
    ? `Seguro — ${body.aseguradora}`
    : 'Póliza de Seguro';
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, tituloSeguro, null, null
  );
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, body.publicado === 'true');
  }
  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
    if (body.estado_documento === 'publicado') {
      await documentoModel.actualizarPublicado(documentoId, usuarioId, true);
    }
  }
  // Guardar todos los archivos enviados
  for (const file of (files || [])) {
    const archivoData = buildArchivoData(file);
    if (archivoData) await documentoModel.guardarArchivo(documentoId, archivoData);
  }
  const seguroId = await previsionModel.crearSeguro(documentoId, body);
  if (beneficiarios.length > 0) {
    await previsionModel.guardarBeneficiariosSeguro(seguroId, beneficiarios);
  }
  return documentoId;
}

async function registrarAfore(usuarioId, body, files) {
  const { institucion_seguridad_social, nss, numero_expediente } = body;
  if ((institucion_seguridad_social === 'IMSS' || institucion_seguridad_social === 'AMBOS') && !nss) {
    throw { status: 400, message: 'El NSS es obligatorio para IMSS.' };
  }
  if ((institucion_seguridad_social === 'ISSSTE' || institucion_seguridad_social === 'AMBOS') && !numero_expediente) {
    throw { status: 400, message: 'El número de expediente es obligatorio para ISSSTE.' };
  }
  const categoriaId = await documentoModel.obtenerCategoriaId('PREVISION');
  const tituloAfore = body.nombre_administradora
    ? `AFORE ${body.nombre_administradora}`
    : `AFORE ${body.institucion_seguridad_social || 'IMSS'}`;
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, tituloAfore, null, null
  );
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, parseBoolean(body.publicado));
  }
  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
    if (body.estado_documento === 'publicado') {
      await documentoModel.actualizarPublicado(documentoId, usuarioId, true);
    }
  }
  // Guardar todos los archivos enviados
  for (const file of (files || [])) {
    const archivoData = buildArchivoData(file);
    if (archivoData) await documentoModel.guardarArchivo(documentoId, archivoData);
  }
  const beneficiarios = parseJsonField(body.beneficiarios);
  const bodyConBenef = { ...body, beneficiarios: JSON.stringify(beneficiarios) };
  await previsionModel.crearAfore(documentoId, bodyConBenef);
  return documentoId;
}

async function obtener(documentoId, usuarioId) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  const seguro = await previsionModel.obtenerSeguro(documentoId);
  if (seguro) {
    const beneficiarios = await previsionModel.listarBeneficiariosSeguro(seguro.id);
    const archivos = await documentoModel.listarArchivos(documentoId);
    return { tipo: 'seguro', seguro, beneficiarios, archivos };
  }
  const afore = await previsionModel.obtenerAfore(documentoId);
  if (afore) {
    const archivos = await documentoModel.listarArchivos(documentoId);
    return { tipo: 'afore', afore, archivos };
  }
  throw { status: 404, message: 'Registro no encontrado.' };
}

async function eliminar(documentoId, usuarioId) {
  const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
  if (!eliminado) throw { status: 404, message: 'Registro no encontrado.' };
}

// ─── Actualizar póliza de seguro ──────────────────────────────────────────
async function actualizarSeguro(documentoId, usuarioId, body, files) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };

  const seguro = await previsionModel.obtenerSeguro(documentoId);
  if (!seguro) throw { status: 404, message: 'Póliza no encontrada.' };

  // Eliminar archivos marcados para borrar
  if (body.archivos_eliminar) {
    let ids = [];
    try { ids = JSON.parse(body.archivos_eliminar); } catch (e) {}
    for (const archivoId of ids) {
      await documentoModel.eliminarArchivo(archivoId, documentoId);
    }
  }

  // Guardar todos los nuevos archivos enviados
  for (const file of (files || [])) {
    const archivoData = buildArchivoData(file);
    if (archivoData) await documentoModel.guardarArchivo(documentoId, archivoData);
  }

  await previsionModel.actualizarSeguro(seguro.id, body);

  const beneficiarios = parseJsonField(body.beneficiarios);
  if (body.beneficiarios !== undefined) {
    const sumaPorc = beneficiarios.reduce((acc, b) => acc + parseFloat(b.porcentaje || 0), 0);
    if (beneficiarios.length > 0 && Math.abs(sumaPorc - 100) > 0.01) {
      throw { status: 400, message: 'Los porcentajes de beneficiarios deben sumar 100%.' };
    }
    await previsionModel.guardarBeneficiariosSeguro(seguro.id, beneficiarios);
  }

  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
  }
}

// ─── Actualizar AFORE ─────────────────────────────────────────────────────
async function actualizarAfore(documentoId, usuarioId, body, files) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };

  const afore = await previsionModel.obtenerAfore(documentoId);
  if (!afore) throw { status: 404, message: 'AFORE no encontrado.' };

  // Eliminar archivos marcados para borrar
  if (body.archivos_eliminar) {
    let ids = [];
    try { ids = JSON.parse(body.archivos_eliminar); } catch (e) {}
    for (const archivoId of ids) {
      await documentoModel.eliminarArchivo(archivoId, documentoId);
    }
  }

  // Guardar todos los nuevos archivos enviados
  for (const file of (files || [])) {
    const archivoData = buildArchivoData(file);
    if (archivoData) await documentoModel.guardarArchivo(documentoId, archivoData);
  }

  const beneficiarios = parseJsonField(body.beneficiarios);
  const bodyConBenef = { ...body, beneficiarios: JSON.stringify(beneficiarios) };
  await previsionModel.actualizarAfore(afore.id, bodyConBenef);

  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
  }
}

module.exports = {
  listar, registrarSeguro, registrarAfore, obtener, eliminar,
  actualizarSeguro, actualizarAfore,
};
