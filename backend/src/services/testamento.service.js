// ============================================================
// Servicio de Testamento — Bóveda SIGLED
// ============================================================

const documentoModel = require('../models/documento.model');
const testamentoModel = require('../models/testamento.model');

function buildArchivoData(file) {
  if (!file) return null;
  return {
    nombre_archivo: file.originalname,
    ruta_almacenamiento: `/uploads/${file.filename}`,
    tipo_mime: file.mimetype,
    tamano_bytes: file.size,
  };
}

async function listar(usuarioId) {
  const testamentos = await testamentoModel.listarTestamentos(usuarioId);
  return { testamentos };
}

async function registrar(usuarioId, body, file) {
  const {
    tipo_testamento, notario_nombre, notaria_numero, lugar_firma, fecha_firma, instrumento_numero, notas
  } = body;

  if (!tipo_testamento || !notario_nombre || !notaria_numero || !lugar_firma || !fecha_firma || !instrumento_numero) {
    throw { status: 400, message: 'Faltan campos obligatorios para registrar el testamento.' };
  }

  const herederos = JSON.parse(body.herederos || '[]');
  const albaceas = JSON.parse(body.albaceas || '[]');

  const categoriaId = await documentoModel.obtenerCategoriaId('TESTAMENTO');
  const archivoData = buildArchivoData(file);

  // Crear documento general (titulo: "Testamento - Notario [Nombre]")
  const titulo = `Testamento - Notario ${notario_nombre}`;
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, titulo, notas, archivoData
  );

  // Estado de publicación
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, body.publicado === 'true');
  }

  // Crear registro de testamento específico
  const testamentoId = await testamentoModel.crearTestamento(documentoId, body);

  // Guardar herederos y albaceas
  if (herederos.length > 0) {
    await testamentoModel.guardarHerederos(testamentoId, herederos);
  }
  if (albaceas.length > 0) {
    await testamentoModel.guardarAlbaceas(testamentoId, albaceas);
  }

  return documentoId;
}

async function obtener(documentoId, usuarioId) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };

  const testamento = await testamentoModel.obtenerTestamento(documentoId);
  if (!testamento) throw { status: 404, message: 'Testamento no encontrado.' };

  const herederos = await testamentoModel.listarHerederos(testamento.id);
  const albaceas = await testamentoModel.listarAlbaceas(testamento.id);
  const archivos = await documentoModel.listarArchivos(documentoId);

  return { testamento, herederos, albaceas, archivos };
}

async function actualizar(documentoId, usuarioId, body, file) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };

  const testamento = await testamentoModel.obtenerTestamento(documentoId);
  if (!testamento) throw { status: 404, message: 'Testamento no encontrado.' };

  // Actualizar los datos del testamento
  await testamentoModel.actualizarTestamento(testamento.id, body);

  // Actualizar estado_documento si viene
  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
  }

  // Subir nuevo archivo si llega uno
  if (file) {
    const archivoData = buildArchivoData(file);
    await documentoModel.reemplazarDocumento(documentoId, usuarioId, archivoData);
  }

  // Actualizar herederos y albaceas si vienen
  if (body.herederos) {
    const herederos = JSON.parse(body.herederos);
    await testamentoModel.guardarHerederos(testamento.id, herederos);
  }
  if (body.albaceas) {
    const albaceas = JSON.parse(body.albaceas);
    await testamentoModel.guardarAlbaceas(testamento.id, albaceas);
  }
}

async function eliminar(documentoId, usuarioId) {
  const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
  if (!eliminado) throw { status: 404, message: 'Testamento no encontrado.' };
}

module.exports = {
  listar,
  registrar,
  obtener,
  actualizar,
  eliminar
};
