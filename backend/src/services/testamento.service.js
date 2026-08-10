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

async function registrar(usuarioId, body, files) {
  const {
    tipo_testamento, notario_nombre, notaria_numero, lugar_firma, fecha_firma, instrumento_numero, notas
  } = body;

  if (!tipo_testamento || !notario_nombre || !notaria_numero || !lugar_firma || !fecha_firma || !instrumento_numero) {
    throw { status: 400, message: 'Faltan campos obligatorios para registrar el testamento.' };
  }

  const herederos = JSON.parse(body.herederos || '[]');
  const albaceas = JSON.parse(body.albaceas || '[]');

  const categoriaId = await documentoModel.obtenerCategoriaId('TESTAMENTO');

  // Crear documento sin archivo inicial
  const titulo = `Testamento - Notario ${notario_nombre}`;
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, titulo, notas, null
  );

  // Estado de publicación / documento
  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
    // Si se publica, actualizar también el flag publicado
    if (body.estado_documento === 'publicado') {
      await documentoModel.actualizarPublicado(documentoId, usuarioId, true);
    }
  }
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, body.publicado === 'true');
  }

  // Guardar todos los archivos enviados
  for (const file of (files || [])) {
    const archivoData = buildArchivoData(file);
    if (archivoData) await documentoModel.guardarArchivo(documentoId, archivoData);
  }

  // Crear registro de testamento específico
  const testamentoId = await testamentoModel.crearTestamento(documentoId, body);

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

async function actualizar(documentoId, usuarioId, body, files) {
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
