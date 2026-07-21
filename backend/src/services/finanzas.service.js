const documentoModel = require('../models/documento.model');
const finanzasModel = require('../models/finanzas.model');
const { buildArchivoData, parseJsonField, parseBoolean } = require('../utils/documentos.util');
const path = require('path');

// ─── Listar cuentas del usuario (con cuenta enmascarada) ──────────────────
async function listar(usuarioId) {
  const cuentas = await finanzasModel.listarConMascara(usuarioId);
  return { documentos: cuentas };
}

// ─── Registrar nueva cuenta bancaria ──────────────────────────────────────
async function registrar(usuarioId, body, file) {
  const { clabe, banco, descripcion, estado_documento } = body;
  const esPublicado = estado_documento === 'publicado';

  // Solo exigir CLABE válida al publicar
  if (esPublicado) {
    if (!clabe || !/^\d{18}$/.test(clabe)) {
      throw { status: 400, message: 'La CLABE debe contener exactamente 18 dígitos numéricos.' };
    }
    const existeClabe = await finanzasModel.clabeExiste(clabe);
    if (existeClabe) {
      throw { status: 409, message: 'CLABE ya existente, introduzca otra.' };
    }
  }

  const categoriaId = await documentoModel.obtenerCategoriaId('FINANZAS');
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, `Cuenta ${banco}`, descripcion || '', null
  );

  // Aplicar estado (borrador | publicado)
  if (estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, estado_documento);
  }

  const finanzaId = await finanzasModel.crearFinanza(documentoId, body);

  const beneficiarios = parseJsonField(body.beneficiarios);
  if (beneficiarios.length > 0) {
    await finanzasModel.guardarBeneficiarios(finanzaId, beneficiarios);
  }

  const inversiones = parseJsonField(body.inversiones);
  if (inversiones.length > 0) {
    await finanzasModel.guardarInversiones(finanzaId, inversiones);
  }

  // Archivo de contrato adjunto (si viene en el mismo request)
  if (file) {
    await finanzasModel.agregarArchivo(finanzaId, {
      tipo_doc: body.tipo_doc_archivo || 'CONTRATO',
      titulo: file.originalname,
      ruta_almacenamiento: `/uploads/${file.filename}`,
      nombre_archivo: file.filename,
    });
  }

  return documentoId;
}

// ─── Obtener una cuenta con detalle completo ──────────────────────────────
async function obtener(documentoId) {
  const finanza = await finanzasModel.obtenerFinanza(documentoId);
  if (!finanza) throw { status: 404, message: 'Cuenta no encontrada.' };
  const beneficiarios = await finanzasModel.listarBeneficiarios(finanza.id);
  const inversiones = await finanzasModel.listarInversiones(finanza.id);
  const archivos = await finanzasModel.listarArchivos(finanza.id);
  return { finanza, beneficiarios, inversiones, archivos };
}

// ─── Actualizar cuenta bancaria ────────────────────────────────────────────
async function actualizar(documentoId, usuarioId, body, file) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };

  const finanza = await finanzasModel.obtenerFinanza(documentoId);
  await finanzasModel.actualizarFinanza(finanza.id, body);

  const beneficiarios = parseJsonField(body.beneficiarios);
  await finanzasModel.guardarBeneficiarios(finanza.id, beneficiarios);

  const inversiones = parseJsonField(body.inversiones);
  await finanzasModel.guardarInversiones(finanza.id, inversiones);

  // Actualizar estado si viene
  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
  }

  // Nuevo archivo adjunto en el update (agrega uno nuevo)
  if (file) {
    await finanzasModel.agregarArchivo(finanza.id, {
      tipo_doc: body.tipo_doc_archivo || 'CONTRATO',
      titulo: file.originalname,
      ruta_almacenamiento: `/uploads/${file.filename}`,
      nombre_archivo: file.filename,
    });
  }
}

// ─── Eliminar cuenta bancaria completa ────────────────────────────────────
async function eliminar(documentoId, usuarioId) {
  const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
  if (!eliminado) throw { status: 404, message: 'Cuenta no encontrada.' };
}

// ─── CRUD de archivos individuales ───────────────────────────────────────

async function agregarArchivo(documentoId, usuarioId, file, tipDoc) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  if (!file) throw { status: 400, message: 'No se recibió ningún archivo.' };

  const finanza = await finanzasModel.obtenerFinanza(documentoId);
  if (!finanza) throw { status: 404, message: 'Cuenta no encontrada.' };

  const archivoId = await finanzasModel.agregarArchivo(finanza.id, {
    tipo_doc: tipDoc || 'CONTRATO',
    titulo: file.originalname,
    ruta_almacenamiento: `/uploads/${file.filename}`,
    nombre_archivo: file.filename,
  });
  return archivoId;
}

async function eliminarArchivo(documentoId, archivoId, usuarioId) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  await finanzasModel.eliminarArchivo(archivoId);
}

async function reemplazarArchivo(documentoId, archivoId, usuarioId, file) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  if (!file) throw { status: 400, message: 'No se recibió ningún archivo.' };

  await finanzasModel.reemplazarArchivo(archivoId, {
    titulo: file.originalname,
    ruta_almacenamiento: `/uploads/${file.filename}`,
    nombre_archivo: file.filename,
  });
}

module.exports = { listar, registrar, obtener, actualizar, eliminar, agregarArchivo, eliminarArchivo, reemplazarArchivo };
