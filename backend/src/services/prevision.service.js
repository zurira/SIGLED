const documentoModel = require('../models/documento.model');
const previsionModel = require('../models/prevision.model');
const { buildArchivoData, parseJsonField, parseBoolean } = require('../utils/documentos.util');

async function listar(usuarioId) {
  const seguros = await previsionModel.listarSeguros(usuarioId);
  const afores = await previsionModel.listarAfores(usuarioId);
  return { seguros, afores };
}

async function registrarSeguro(usuarioId, body, file) {
  const beneficiarios = parseJsonField(body.beneficiarios);
  const sumaPorc = beneficiarios.reduce((acc, b) => acc + parseFloat(b.porcentaje || 0), 0);
  if (beneficiarios.length > 0 && Math.abs(sumaPorc - 100) > 0.01) {
    throw { status: 400, message: 'Los porcentajes de beneficiarios deben sumar 100%.' };
  }
  const categoriaId = await documentoModel.obtenerCategoriaId('PREVISION');
  const archivoData = buildArchivoData(file);
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, `Póliza ${body.aseguradora}`, null, archivoData
  );
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, body.publicado === 'true');
  }
  const seguroId = await previsionModel.crearSeguro(documentoId, body);
  if (beneficiarios.length > 0) {
    await previsionModel.guardarBeneficiariosSeguro(seguroId, beneficiarios);
  }
  return documentoId;
}

async function registrarAfore(usuarioId, body, file) {
  const { institucion_seguridad_social, nss, numero_expediente } = body;
  if ((institucion_seguridad_social === 'IMSS' || institucion_seguridad_social === 'AMBOS') && !nss) {
    throw { status: 400, message: 'El NSS es obligatorio para IMSS.' };
  }
  if ((institucion_seguridad_social === 'ISSSTE' || institucion_seguridad_social === 'AMBOS') && !numero_expediente) {
    throw { status: 400, message: 'El número de expediente es obligatorio para ISSSTE.' };
  }
  const categoriaId = await documentoModel.obtenerCategoriaId('PREVISION');
  const archivoData = buildArchivoData(file);
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, `AFORE ${body.nombre_administradora}`, null, archivoData
  );
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, parseBoolean(body.publicado));
  }

  const beneficiarios = parseJsonField(body.beneficiarios);
  // Guardar el campo beneficiarios como JSON serializado para compatibilidad con el modelo actual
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
    return { tipo: 'seguro', seguro, beneficiarios };
  }
  const afore = await previsionModel.obtenerAfore(documentoId);
  if (afore) return { tipo: 'afore', afore };
  throw { status: 404, message: 'Registro no encontrado.' };
}

async function eliminar(documentoId, usuarioId) {
  const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
  if (!eliminado) throw { status: 404, message: 'Registro no encontrado.' };
}

module.exports = { listar, registrarSeguro, registrarAfore, obtener, eliminar };
