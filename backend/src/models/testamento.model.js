const pool = require('../config/db');

// Función de auto-inicialización de tablas de testamentos
async function inicializarTablas() {
  try {
    // 1. Crear tabla testamentos
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS testamentos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        documento_id INT UNIQUE NOT NULL,
        tipo_testamento VARCHAR(50) NOT NULL,
        notario_nombre VARCHAR(255) NOT NULL,
        notaria_numero VARCHAR(100) NOT NULL,
        lugar_firma VARCHAR(255) NOT NULL,
        fecha_firma DATE NOT NULL,
        instrumento_numero VARCHAR(100) NOT NULL,
        notas TEXT,
        FOREIGN KEY (documento_id) REFERENCES documentos(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 2. Crear tabla de herederos
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS testamento_herederos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        testamento_id INT NOT NULL,
        nombre VARCHAR(255) NOT NULL,
        parentesco VARCHAR(100) NOT NULL,
        asignacion VARCHAR(255) NOT NULL,
        FOREIGN KEY (testamento_id) REFERENCES testamentos(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 3. Crear tabla de albaceas
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS testamento_albaceas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        testamento_id INT NOT NULL,
        nombre VARCHAR(255) NOT NULL,
        telefono VARCHAR(50),
        FOREIGN KEY (testamento_id) REFERENCES testamentos(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 4. Asegurar que exista la categoría 'TESTAMENTO'
    const [rows] = await pool.execute("SELECT id FROM categorias WHERE nombre = 'TESTAMENTO'");
    if (rows.length === 0) {
      await pool.execute("INSERT INTO categorias (nombre) VALUES ('TESTAMENTO')");
    }
  } catch (error) {
    console.error("Error al inicializar tablas de testamento:", error);
  }
}

// Ejecutar inicialización asíncrona
inicializarTablas();

async function crearTestamento(documentoId, datos) {
  const {
    tipo_testamento, notario_nombre, notaria_numero, lugar_firma, fecha_firma, instrumento_numero, notas
  } = datos;

  const [result] = await pool.execute(
    `INSERT INTO testamentos (
      documento_id, tipo_testamento, notario_nombre, notaria_numero, lugar_firma, fecha_firma, instrumento_numero, notas
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      documentoId, tipo_testamento, notario_nombre, notaria_numero, lugar_firma, fecha_firma, instrumento_numero, notas || null
    ]
  );
  return result.insertId;
}

async function guardarHerederos(testamentoId, herederos) {
  await pool.execute(`DELETE FROM testamento_herederos WHERE testamento_id = ?`, [testamentoId]);
  for (const h of herederos) {
    await pool.execute(
      `INSERT INTO testamento_herederos (testamento_id, nombre, parentesco, asignacion) VALUES (?, ?, ?, ?)`,
      [testamentoId, h.nombre, h.parentesco, h.asignacion]
    );
  }
}

async function guardarAlbaceas(testamentoId, albaceas) {
  await pool.execute(`DELETE FROM testamento_albaceas WHERE testamento_id = ?`, [testamentoId]);
  for (const a of albaceas) {
    await pool.execute(
      `INSERT INTO testamento_albaceas (testamento_id, nombre, telefono) VALUES (?, ?, ?)`,
      [testamentoId, a.nombre, a.telefono || null]
    );
  }
}

async function obtenerTestamento(documentoId) {
  const [rows] = await pool.execute(
    `SELECT * FROM testamentos WHERE documento_id = ?`,
    [documentoId]
  );
  return rows[0] || null;
}

async function listarHerederos(testamentoId) {
  const [rows] = await pool.execute(
    `SELECT * FROM testamento_herederos WHERE testamento_id = ?`,
    [testamentoId]
  );
  return rows;
}

async function listarAlbaceas(testamentoId) {
  const [rows] = await pool.execute(
    `SELECT * FROM testamento_albaceas WHERE testamento_id = ?`,
    [testamentoId]
  );
  return rows;
}

async function listarTestamentos(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT d.id AS documento_id, d.titulo, d.publicado, d.estado_documento, d.creado_en,
            t.id, t.tipo_testamento, t.notario_nombre, t.fecha_firma,
            a.nombre_archivo, a.ruta_almacenamiento, a.tipo_mime
     FROM testamentos t
     JOIN documentos d ON d.id = t.documento_id
     LEFT JOIN archivos a ON a.documento_id = d.id
     WHERE d.usuario_id = ?
     ORDER BY d.creado_en DESC`,
    [usuarioId]
  );
  return rows;
}

async function actualizarTestamento(testamentoId, datos) {
  const {
    tipo_testamento, notario_nombre, notaria_numero, lugar_firma, fecha_firma, instrumento_numero, notas
  } = datos;
  await pool.execute(
    `UPDATE testamentos SET
       tipo_testamento = ?, notario_nombre = ?, notaria_numero = ?,
       lugar_firma = ?, fecha_firma = ?, instrumento_numero = ?, notas = ?
     WHERE id = ?`,
    [
      tipo_testamento, notario_nombre, notaria_numero,
      lugar_firma, fecha_firma, instrumento_numero, notas || null,
      testamentoId
    ]
  );
}

module.exports = {
  crearTestamento,
  actualizarTestamento,
  guardarHerederos,
  guardarAlbaceas,
  obtenerTestamento,
  listarHerederos,
  listarAlbaceas,
  listarTestamentos
};
