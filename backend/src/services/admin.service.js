 bcrypt      = require('bcrypt');
const adminModel  = require('../models/admin.model');
const usuarioModel = require('../models/usuario.model');
const emailService = require('./email.service');
const db          = require('../config/db');

const SALT_ROUNDS = 12;

// Metricas

async function obtenerMetricas() {
  return adminModel.obtenerMetricas();
}

//Titulares

async function listarTitulares(opciones) {
  return adminModel.listarTitulares(opciones);
}

async function obtenerTitular(id) {
  const titular = await adminModel.obtenerTitular(id);
  if (!titular) throw { status: 404, message: 'Titular no encontrado.' };
  return titular;
}

async function crearTitular({ nombre_completo, correo, adminId = null, adminIp = null }) {
  if (!nombre_completo?.trim()) throw { status: 400, message: 'El nombre completo es obligatorio.' };
  if (!correo?.trim())          throw { status: 400, message: 'El correo es obligatorio.' };

  const [[existente]] = await db.query(
    'SELECT id FROM usuarios WHERE correo = ?', [correo.trim().toLowerCase()]
  );
  if (existente) throw { status: 409, message: 'Ya existe un usuario con ese correo.' };

  const contrasenaTemp = generarContrasenaTemp();
  const hash           = await bcrypt.hash(contrasenaTemp, SALT_ROUNDS);

  const id = await adminModel.crearTitular({
    nombre_completo: nombre_completo.trim(),
    correo:          correo.trim().toLowerCase(),
    contrasena_hash: hash,
  });

  // Registrar auditoria
  await adminModel.registrarAuditoria({
    admin_id:  adminId,
    accion:    'CREAR_TITULAR',
    entidad:   'usuarios',
    entidad_id: id,
    detalle:   `Titular creado: ${nombre_completo.trim()} (${correo.trim().toLowerCase()})`,
    ip:        adminIp,
  });

  // Enviar credenciales por correo
  try {
    await emailService.enviarNotificacion(
      correo.trim().toLowerCase(),
      'Bienvenido a SecureLegacy — Tus credenciales de acceso',
      emailService.templateCredencialesTemporales(
        nombre_completo.trim(),
        correo.trim().toLowerCase(),
        contrasenaTemp
      )
    );
  } catch (e) {
    console.warn('[Admin] No se pudo enviar correo de credenciales:', e.message);
  }

  return { id, correo: correo.trim().toLowerCase(), contrasenaTemp };
}

async function actualizarTitular(id, datos, adminId = null, adminIp = null) {
  const titular = await adminModel.obtenerTitular(id);
  if (!titular) throw { status: 404, message: 'Titular no encontrado.' };
  await adminModel.actualizarTitular(id, datos);
  await adminModel.registrarAuditoria({
    admin_id: adminId, accion: 'EDITAR_TITULAR',
    entidad: 'usuarios', entidad_id: id,
    detalle: `Titular editado: ${titular.nombre_completo}`, ip: adminIp,
  });
}

async function eliminarTitular(id, adminId = null, adminIp = null) {
  const titular = await adminModel.obtenerTitular(id);
  if (!titular) throw { status: 404, message: 'Titular no encontrado.' };
  await adminModel.eliminarTitular(id);
  await adminModel.registrarAuditoria({
    admin_id: adminId, accion: 'ELIMINAR_TITULAR',
    entidad: 'usuarios', entidad_id: id,
    detalle: `Titular eliminado (soft): ${titular.nombre_completo}`, ip: adminIp,
  });
}

async function restablecerAccesoTitular(id, nuevoCorreo, adminId = null, adminIp = null) {
  if (!nuevoCorreo?.trim()) throw { status: 400, message: 'El nuevo correo es obligatorio.' };
  const titular = await adminModel.obtenerTitular(id);
  if (!titular) throw { status: 404, message: 'Titular no encontrado.' };

  const correoLimpio = nuevoCorreo.trim().toLowerCase();
  if (correoLimpio !== titular.correo) {
    const [[existente]] = await db.query('SELECT id FROM usuarios WHERE correo = ?', [correoLimpio]);
    if (existente) throw { status: 409, message: 'Ya existe un usuario con el nuevo correo.' };
  }

  const contrasenaTemp = generarContrasenaTemp();
  const hash = await bcrypt.hash(contrasenaTemp, SALT_ROUNDS);

  await usuarioModel.restablecerAccesoForzado(id, correoLimpio, hash);

  await adminModel.registrarAuditoria({
    admin_id: adminId, accion: 'RESTABLECER_ACCESO_TITULAR',
    entidad: 'usuarios', entidad_id: id,
    detalle: `Acceso restablecido para: ${titular.nombre_completo}. Nuevo correo: ${correoLimpio}`, ip: adminIp,
  });

  try {
    await emailService.enviarNotificacion(
      correoLimpio,
      'SecureLegacy — Restablecimiento de acceso',
      emailService.templateCredencialesTemporales(
        titular.nombre_completo,
        correoLimpio,
        contrasenaTemp
      )
    );
  } catch (e) {
    console.warn('[Admin] No se pudo enviar correo de credenciales en restablecimiento:', e.message);
  }

  return { id, correo: correoLimpio, contrasenaTemp };
}


async function bloquearUsuario(id, horasBloqueo = 24, adminId = null, adminIp = null) {
  const titular = await adminModel.obtenerTitular(id);
  if (!titular) throw { status: 404, message: 'Titular no encontrado.' };
  await adminModel.bloquearUsuario(id, horasBloqueo);
  await adminModel.registrarAuditoria({
    admin_id: adminId, accion: 'BLOQUEAR_TITULAR',
    entidad: 'usuarios', entidad_id: id,
    detalle: `Cuenta bloqueada ${horasBloqueo}h: ${titular.nombre_completo}`, ip: adminIp,
  });
}

async function desbloquearUsuario(id, adminId = null, adminIp = null) {
  const titular = await adminModel.obtenerTitular(id);
  if (!titular) throw { status: 404, message: 'Titular no encontrado.' };
  await adminModel.desbloquearUsuario(id);
  await adminModel.registrarAuditoria({
    admin_id: adminId, accion: 'DESBLOQUEAR_TITULAR',
    entidad: 'usuarios', entidad_id: id,
    detalle: `Cuenta desbloqueada: ${titular.nombre_completo}`, ip: adminIp,
  });
}

async function activarTitular(id, adminId = null, adminIp = null) {
  const titular = await adminModel.obtenerTitular(id);
  if (!titular) throw { status: 404, message: 'Titular no encontrado.' };
  await adminModel.cambiarEstadoTitular(id, true);
  await adminModel.registrarAuditoria({
    admin_id: adminId, accion: 'ACTIVAR_TITULAR',
    entidad: 'usuarios', entidad_id: id,
    detalle: `Titular activado: ${titular.nombre_completo}`, ip: adminIp,
  });
}

// ___ Liberaciones ___

async function listarLiberacionesActivas() {
  return adminModel.listarLiberacionesActivas();
}

// ___ Notificaciones ___

async function obtenerNotificaciones(usuario_id, soloNoLeidas = false) {
  return adminModel.obtenerNotificaciones(usuario_id, { soloNoLeidas });
}

async function marcarNotificacionLeida(notificacion_id, usuario_id) {
  await adminModel.marcarNotificacionLeida(notificacion_id, usuario_id);
}

async function marcarTodasLeidas(usuario_id) {
  await adminModel.marcarTodasLeidas(usuario_id);
}

// ___ Perfil ___

async function obtenerPerfil(usuario_id) {
  const perfil = await adminModel.obtenerPerfil(usuario_id);
  if (!perfil) throw { status: 404, message: 'Perfil no encontrado.' };
  return perfil;
}

async function actualizarPerfil(usuario_id, datos, adminId = null, adminIp = null) {
  await adminModel.actualizarPerfil(usuario_id, datos);
  await adminModel.registrarAuditoria({
    admin_id: adminId, accion: 'EDITAR_PERFIL',
    entidad: 'perfil', entidad_id: usuario_id,
    detalle: 'Perfil del admin actualizado', ip: adminIp,
  });
}

async function cambiarContrasena(usuario_id, { contrasena_actual, contrasena_nueva }, adminId = null, adminIp = null) {
  const [[row]] = await db.query(`SELECT contrasena FROM usuarios WHERE id = ?`, [usuario_id]);
  if (!row) throw { status: 404, message: 'Usuario no encontrado.' };

  const valida = await bcrypt.compare(contrasena_actual, row.contrasena);
  if (!valida) throw { status: 401, message: 'La contrasena actual es incorrecta.' };

  const hash = await bcrypt.hash(contrasena_nueva, SALT_ROUNDS);
  await db.query(
    `UPDATE usuarios SET contrasena = ?, contrasena_temporal = 0 WHERE id = ?`,
    [hash, usuario_id]
  );
  await adminModel.registrarAuditoria({
    admin_id: adminId, accion: 'CAMBIAR_CONTRASENA',
    entidad: 'usuarios', entidad_id: usuario_id,
    detalle: 'Admin cambio su contrasena', ip: adminIp,
  });
}

// ___ Metricas para superadmin externo ___

async function obtenerMetricasExternas() {
  const metricas = await adminModel.obtenerMetricas();
  return {
    usuarios_activos:     metricas.usuarios.activos,
    usuarios_total:       metricas.usuarios.total,
    documentos_total:     metricas.documentos.total,
    liberaciones_activas: metricas.liberaciones.en_votacion + metricas.liberaciones.en_curso,
    docs_proximos_vencer: metricas.docs_proximos_vencer,
    servidor:             process.env.EMPRESA_NOMBRE || 'Instancia SIGLED',
    timestamp:            new Date().toISOString(),
  };
}

// ___ Utilidad ___

function generarContrasenaTemp() {
  const letras  = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz';
  const numeros = '23456789';
  let pass = '';
  for (let i = 0; i < 4; i++) pass += letras[Math.floor(Math.random() * letras.length)];
  for (let i = 0; i < 4; i++) pass += numeros[Math.floor(Math.random() * numeros.length)];
  return pass.split('').sort(() => Math.random() - 0.5).join('');
}

module.exports = {
  obtenerMetricas,
  listarTitulares,
  obtenerTitular,
  crearTitular,
  actualizarTitular,
  eliminarTitular,
  bloquearUsuario,
  desbloquearUsuario,
  activarTitular,
  listarLiberacionesActivas,
  obtenerNotificaciones,
  marcarNotificacionLeida,
  marcarTodasLeidas,
  obtenerPerfil,
  actualizarPerfil,
  cambiarContrasena,
  obtenerMetricasExternas,
  restablecerAccesoTitular,
};
