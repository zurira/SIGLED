const perfilModel = require('../models/perfil.model');
const usuarioModel = require('../models/usuario.model');
const bcrypt = require('bcrypt');
const pool = require('../config/db');

/**
 * GET /api/perfil
 * Retorna datos del titular + porcentaje de completitud del perfil.
 */
async function obtenerPerfil(req, res) {
  try {
    const usuarioId = req.usuario.id;
    const perfil = await perfilModel.obtenerPerfil(usuarioId);
    if (!perfil) {
      return res.status(404).json({ error: 'Perfil no encontrado.' });
    }
    const porcentaje = perfilModel.calcularCompletitud(perfil);
    return res.json({ perfil, porcentaje_completitud: porcentaje });
  } catch (error) {
    console.error('Error obtenerPerfil:', error);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
}

/**
 * PUT /api/perfil
 * Actualiza datos del perfil. Opcionalmente cambia contraseña.
 */
async function actualizarPerfil(req, res) {
  try {
    const usuarioId = req.usuario.id;
    const {
      telefono, estado_civil, direccion,
      ciudad_nacimiento, nacionalidad, nombre_padres,
      contrasena_actual, nueva_contrasena, confirmar_contrasena,
    } = req.body;

    // Guardar datos del perfil
    await perfilModel.guardarPerfil(usuarioId, {
      telefono, estado_civil, direccion,
      ciudad_nacimiento, nacionalidad, nombre_padres,
    });

    // Cambio de contraseña (opcional)
    if (contrasena_actual || nueva_contrasena) {
      if (!contrasena_actual || !nueva_contrasena || !confirmar_contrasena) {
        return res.status(400).json({
          error: 'Para cambiar la contraseña, debes proporcionar la contraseña actual y la nueva contraseña con confirmación.',
        });
      }

      if (nueva_contrasena !== confirmar_contrasena) {
        return res.status(400).json({ error: 'Las contraseñas no coinciden.' });
      }

      // Obtener hash actual
      const [userRows] = await pool.execute(
        `SELECT contrasena FROM usuarios WHERE id = ?`, [usuarioId]
      );
      const hashActual = userRows[0]?.contrasena;
      const valida = await bcrypt.compare(contrasena_actual, hashActual);

      if (!valida) {
        return res.status(401).json({ error: 'La contraseña actual no es correcta.' });
      }

      // Aplicar reglas de seguridad (mínimo 8 chars, mayúscula, número, especial)
      const regexSeguro = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
      if (!regexSeguro.test(nueva_contrasena)) {
        return res.status(400).json({
          error: 'La nueva contraseña debe tener al menos 8 caracteres, una mayúscula, un número y un carácter especial.',
        });
      }

      const nuevoHash = await bcrypt.hash(nueva_contrasena, 12);
      await pool.execute(
        `UPDATE usuarios SET contrasena = ? WHERE id = ?`,
        [nuevoHash, usuarioId]
      );
    }

    const perfilActualizado = await perfilModel.obtenerPerfil(usuarioId);
    const porcentaje = perfilModel.calcularCompletitud(perfilActualizado);

    return res.json({
      mensaje: 'Tu perfil ha sido actualizado correctamente.',
      perfil: perfilActualizado,
      porcentaje_completitud: porcentaje,
    });
  } catch (error) {
    console.error('Error actualizarPerfil:', error);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
}

module.exports = { obtenerPerfil, actualizarPerfil };
