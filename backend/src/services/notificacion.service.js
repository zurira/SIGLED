const notifModel  = require('../models/notificacion.model');
const emailService = require('./email.service');
const { TIPOS } = notifModel;

// El wsManager se inyecta al arrancar el servidor para evitar
// dependencias circulares
let wsManager = null;
function setWsManager(manager) { wsManager = manager; }


function nombreDescriptivo(tituloDoc) {
  if (!tituloDoc) return 'Documento';
  const t = tituloDoc.toLowerCase().trim();

  // Identidad
  if (t.includes('ine') || t.includes('credencial') || t.includes('elector'))
    return 'Identificación Oficial (INE)';
  if (t.includes('pasaporte'))
    return 'Pasaporte';
  if (t.includes('curp'))
    return 'CURP';
  if (t.includes('acta de nacimiento') || t.includes('acta nacimiento'))
    return 'Acta de Nacimiento';
  if (t.includes('cédula') || t.includes('cedula') || t.includes('cédula profesional'))
    return 'Cédula Profesional';
  if (t.includes('visa'))
    return 'Visa';
  if (t.includes('cartilla'))
    return 'Cartilla Militar';

  // Fiscal
  if (t.includes('e.firma') || t.includes('efirma') || t.includes('e firma'))
    return 'e.firma (Firma Electrónica)';
  if (t.includes('perfil fiscal') || t.includes('rfc') || t.includes('fiscal'))
    return 'Perfil Fiscal';

  // Previsión
  if (t.startsWith('afore'))
    return tituloDoc; // ya es descriptivo: "AFORE SURA"
  if (t.startsWith('seguro'))
    return tituloDoc; // ya es descriptivo: "Seguro — GNP"

  // Finanzas
  if (t.includes('cuenta') || t.includes('banco') || t.includes('clabe'))
    return 'Cuenta Bancaria';
  if (t.includes('tarjeta'))
    return 'Tarjeta Bancaria';
  if (t.includes('inversion') || t.includes('inversión') || t.includes('cetes'))
    return 'Inversión';

  // Bienes
  if (t.includes('inmueble') || t.includes('casa') || t.includes('depto') || t.includes('terreno'))
    return 'Bien Inmueble';
  if (t.includes('vehículo') || t.includes('vehiculo') || t.includes('auto') || t.includes('moto'))
    return 'Vehículo';
  if (t.includes('bien mueble'))
    return 'Bien Mueble';

  // Informativos
  if (t.includes('correo') || t.includes('email'))
    return 'Correo Electrónico';
  if (t.includes('red social') || t.includes('instagram') || t.includes('facebook') || t.includes('twitter'))
    return 'Red Social';
  if (t.includes('cuenta digital'))
    return 'Cuenta Digital';

  // Testamento / Recuerdos
  if (t.includes('testamento'))
    return 'Testamento';
  if (t.includes('recuerdo') || t.includes('carta') || t.includes('legado'))
    return 'Recuerdo Personal';

  const sinExtension = tituloDoc.replace(/\.(pdf|jpg|jpeg|png|docx|doc|xml|key|cer)$/i, '').trim();

  if (sinExtension !== tituloDoc) return sinExtension;

  return tituloDoc;
}


function emitirAlUsuario(usuarioId, payload) {
  if (wsManager) wsManager.emitirAlUsuario(usuarioId, payload);
}

async function crearYEmitir({ usuarioId, tipoId, titulo, mensaje,
                               referenciaId = null, referenciaTipo = null,
                               enviarCorreo = false, correoDestinatario = null,
                               correoAsunto = null, correoHtml = null }) {
  // guardaen BD
  const id = await notifModel.crear({ usuarioId, tipoId, titulo, mensaje, referenciaId, referenciaTipo });

  // emkite por WebSocket (tiempo real)
  emitirAlUsuario(usuarioId, {
    tipo: 'NUEVA_NOTIFICACION',
    notificacion: { id, titulo, mensaje, tipo: tipoId, leida: false, fecha_emision: new Date() },
  });

  // enviar correo si corresponde
  if (enviarCorreo && correoDestinatario) {
    try {
      await emailService.enviarNotificacion(correoDestinatario, correoAsunto || titulo, correoHtml || mensaje);
    } catch (e) {
      console.warn('No se pudo enviar correo de notificación:', e.message);
    }
  }

  return id;
}


// Error al cargar archivo
async function notificarErrorArchivo(usuarioId, nombreArchivo, razonError, correoUsuario) {
  return crearYEmitir({
    usuarioId,
    tipoId: TIPOS.ERROR_ARCHIVO,
    titulo: 'Error al cargar archivo',
    mensaje: `El archivo "${nombreArchivo}" no pudo cargarse: ${razonError}. Por favor verifica el formato e intenta de nuevo.`,
    referenciaTipo: 'ARCHIVO',
    enviarCorreo: true,
    correoDestinatario: correoUsuario,
    correoAsunto: 'Error en carga de archivo — SIGLED',
    correoHtml: emailService.templateErrorArchivo(nombreArchivo, razonError),
  });
}

// Documento próximo a vencer -cron
async function notificarVencimiento(usuarioId, documentoId, tituloDoc, fechaVencimiento, correoUsuario, nombreUsuario, estadoDoc) {
  // Evitar duplicar la misma notificación en el mismo día
  const existe = await notifModel.existeNotifVencimiento(usuarioId, documentoId);
  if (existe) return null;

  const diasRestantes = Math.ceil((new Date(fechaVencimiento) - new Date()) / (1000 * 60 * 60 * 24));
  const esBorrador    = estadoDoc !== 'publicado';
  const nombreDoc     = nombreDescriptivo(tituloDoc);

  const sufijoBorrador = esBorrador ? ' (registro en borrador — recuerda completarlo)' : '';
  const mensaje = `${nombreDoc} vence en ${diasRestantes} día${diasRestantes !== 1 ? 's' : ''}. Actualízalo antes de que expire.${sufijoBorrador}`;

  return crearYEmitir({
    usuarioId,
    tipoId: TIPOS.VENCIMIENTO,
    titulo: 'Documento próximo a vencer',
    mensaje,
    referenciaId: documentoId,
    referenciaTipo: 'DOCUMENTO',
    enviarCorreo: true,
    correoDestinatario: correoUsuario,
    correoAsunto: `${nombreDoc} próximo a vencer`,
    correoHtml: emailService.templateVencimiento(nombreUsuario, nombreDoc, fechaVencimiento, diasRestantes, esBorrador),
  });
}

// Acceso fallido — tras umbral de 3 intentos
async function notificarAccesoFallido(usuarioId, ip, correoUsuario) {
  return crearYEmitir({
    usuarioId,
    tipoId: TIPOS.ACCESO_FALLIDO,
    titulo: 'Intentos de acceso fallidos',
    mensaje: `Se detectaron 3 o más intentos fallidos de inicio de sesión desde la IP ${ip}. Si no fuiste tú, cambia tu contraseña.`,
    referenciaTipo: 'SEGURIDAD',
    enviarCorreo: true,
    correoDestinatario: correoUsuario,
    correoAsunto: 'Alerta de seguridad — intentos de acceso fallidos',
    correoHtml: emailService.templateAccesoFallido(ip),
  });
}

// Evento de Liberación confirmado
async function notificarLiberacion(usuarioId, correoUsuario, nombreUsuario) {
  return crearYEmitir({
    usuarioId,
    tipoId: TIPOS.LIBERACION,
    titulo: 'Evento de Liberación activado',
    mensaje: 'El Evento de Liberación ha sido confirmado. Los contactos autorizados recibirán acceso a sus documentos asignados.',
    referenciaTipo: 'LIBERACION',
    enviarCorreo: true,
    correoDestinatario: correoUsuario,
    correoAsunto: 'Evento de Liberación confirmado — SIGLED',
    correoHtml: emailService.templateLiberacion(nombreUsuario),
  });
}

// Recordatorio de revisión de contactos (mensual)
async function notificarRecordatorioContactos(usuarioId) {
  return crearYEmitir({
    usuarioId,
    tipoId: TIPOS.RECORDATORIO_CONTACTO,
    titulo: 'Recordatorio: revisa tus contactos',
    mensaje: 'Es momento de verificar que los datos de acceso de tus contactos de confianza estén vigentes.',
    referenciaTipo: 'CONTACTOS',
  });
}

// Resumen mensual (cron)
async function notificarResumenMensual(usuarioId, docsVencer, correoUsuario, nombreUsuario) {
  return crearYEmitir({
    usuarioId,
    tipoId: TIPOS.RESUMEN_MENSUAL,
    titulo: 'Resumen mensual de tu bóveda',
    mensaje: `Tienes ${docsVencer} documento${docsVencer !== 1 ? 's' : ''} próximo${docsVencer !== 1 ? 's' : ''} a vencer este mes. Revisa tu bóveda.`,
    referenciaTipo: 'RESUMEN',
    enviarCorreo: true,
    correoDestinatario: correoUsuario,
    correoAsunto: 'Resumen mensual — SIGLED',
    correoHtml: emailService.templateResumenMensual(nombreUsuario, docsVencer),
  });
}

// Notificación de sistema genérica
async function notificarSistema(usuarioId, titulo, mensaje) {
  return crearYEmitir({ usuarioId, tipoId: TIPOS.SISTEMA, titulo, mensaje });
}


async function listar(usuarioId, soloNoLeidas = false) {
  return notifModel.listarPorUsuario(usuarioId, { soloNoLeidas });
}

async function contarNoLeidas(usuarioId) {
  return notifModel.contarNoLeidas(usuarioId);
}

async function marcarLeida(id, usuarioId) {
  const ok = await notifModel.marcarLeida(id, usuarioId);
  if (!ok) throw { status: 404, message: 'Notificación no encontrada.' };
  // Emitir actualización de conteo
  const nuevoCont = await notifModel.contarNoLeidas(usuarioId);
  emitirAlUsuario(usuarioId, { tipo: 'CONTADOR_NOTIFICACIONES', total: nuevoCont });
  return true;
}

async function marcarTodasLeidas(usuarioId) {
  await notifModel.marcarTodasLeidas(usuarioId);
  emitirAlUsuario(usuarioId, { tipo: 'CONTADOR_NOTIFICACIONES', total: 0 });
  return true;
}

async function eliminar(id, usuarioId) {
  const ok = await notifModel.eliminar(id, usuarioId);
  if (!ok) throw { status: 404, message: 'Notificación no encontrada.' };
  return true;
}


async function registrarIntento(correo, ip, exitoso) {
  await notifModel.registrarIntento({ correo, ip, exitoso });
}

async function verificarBloqueoCuenta(correo) {
  const intentos = await notifModel.contarIntentosFallidos(correo, 15);
  return intentos >= 3;
}

module.exports = {
  setWsManager,
  notificarErrorArchivo,
  notificarVencimiento,
  notificarAccesoFallido,
  notificarLiberacion,
  notificarRecordatorioContactos,
  notificarResumenMensual,
  notificarSistema,
  listar,
  contarNoLeidas,
  marcarLeida,
  marcarTodasLeidas,
  eliminar,
  registrarIntento,
  verificarBloqueoCuenta,
};
