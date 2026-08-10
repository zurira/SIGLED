const pool = require('../config/db');

async function crearIdentidad(documentoId, nombrePadre, nombreMadre, conn = null) {
  const c = conn || pool;
  await c.execute(
      `INSERT INTO identidad (documento_id, nombre_padre, nombre_madre) VALUES (?, ?, ?)`,
      [documentoId, nombrePadre || null, nombreMadre || null]
  );
}

async function listarIdentidad(usuarioId) {
  const [expedientes] = await pool.execute(
      `SELECT d.id AS documento_id, d.titulo, d.descripcion, d.publicado, d.estado_documento, d.creado_en, d.fecha_vencimiento,
              i.id AS identidad_id, i.nombre_padre, i.nombre_madre
       FROM documentos d
       JOIN identidad i ON i.documento_id = d.id
       WHERE d.usuario_id = ?
       ORDER BY d.creado_en DESC`,
      [usuarioId]
  );

  const obligatorios = ['ACTA_NACIMIENTO', 'CURP', 'INE'];
  
  for (let exp of expedientes) {
      const [archivos] = await pool.execute(
          `SELECT a.id, a.tipo_documento_id, a.curp_texto, a.ruta_almacenamiento, a.nombre_archivo, a.fecha_vencimiento,
                  tdi.nombre AS tipo_nombre
           FROM identidad_archivos a
           JOIN tipos_documento_identidad tdi ON a.tipo_documento_id = tdi.id
           WHERE a.identidad_id = ?`,
          [exp.identidad_id]
      );
      
      const tiposExistentes = new Set(archivos.map((a) => a.tipo_nombre));
      const checklist = obligatorios.map((nombre) => ({
        nombre,
        completo: tiposExistentes.has(nombre),
      }));
      
      exp.archivos = archivos;
      exp.checklist = checklist;
  }

  return { expedientes };
}

async function listarTipos() {
  const [rows] = await pool.execute(`SELECT id, nombre FROM tipos_documento_identidad`);
  return rows;
}

module.exports = {
  crearIdentidad,
  listarIdentidad,
  listarTipos,
};