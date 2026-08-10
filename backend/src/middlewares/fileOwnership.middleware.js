const pool = require('../config/db');
const path = require('path');


async function verificarPropiedadArchivo(req, res, next) {
  try {
    const nombreArchivo = path.basename(req.path);

    if (!nombreArchivo) {
      return res.status(400).json({ error: 'Nombre de archivo inválido.' });
    }

    const rutaBuscada1 = `/api/uploads/${nombreArchivo}`;
    const rutaBuscada2 = `/uploads/${nombreArchivo}`;

    let propietarioId = null;

    const [rowsArchivos] = await pool.execute(
      `SELECT d.usuario_id
       FROM archivos a
       JOIN documentos d ON d.id = a.documento_id
       WHERE a.ruta_almacenamiento = ? OR a.ruta_almacenamiento = ?
       LIMIT 1`,
      [rutaBuscada1, rutaBuscada2]
    );

    if (rowsArchivos.length > 0) {
      propietarioId = rowsArchivos[0].usuario_id;
    } else {
      const [rowsIdentidad] = await pool.execute(
        `SELECT d.usuario_id
         FROM identidad_archivos a
         JOIN identidad i ON i.id = a.identidad_id
         JOIN documentos d ON d.id = i.documento_id
         WHERE a.ruta_almacenamiento = ? OR a.ruta_almacenamiento = ?
         LIMIT 1`,
        [rutaBuscada1, rutaBuscada2]
      );
      if (rowsIdentidad.length > 0) {
        propietarioId = rowsIdentidad[0].usuario_id;
      } else {
        const [rowsFinanzas] = await pool.execute(
          `SELECT d.usuario_id
           FROM finanzas_archivos a
           JOIN finanzas f ON f.id = a.finanza_id
           JOIN documentos d ON d.id = f.documento_id
           WHERE a.ruta_almacenamiento = ? OR a.ruta_almacenamiento = ?
           LIMIT 1`,
          [rutaBuscada1, rutaBuscada2]
        );
        if (rowsFinanzas.length > 0) {
          propietarioId = rowsFinanzas[0].usuario_id;
        }
      }
    }


    if (!propietarioId) {
      return res.status(404).json({ error: 'Archivo no encontrado.' });
    }

    if (propietarioId !== req.usuario.id) {
      return res.status(403).json({ error: 'No tienes permiso para acceder a este archivo.' });
    }

    // El archivo pertenece al usuario autenticado — continuar
    next();
  } catch (err) {
    console.error('[fileOwnership]', err);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
}

module.exports = { verificarPropiedadArchivo };
