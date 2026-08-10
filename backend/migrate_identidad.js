require('dotenv').config();
const mysql = require('mysql2/promise');

async function migrateIdentidad() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true
  });

  try {
    console.log('Connected to DB. Starting migration...');
    await db.query('BEGIN');

    // 1. Create the new child table
    await db.query(`
      CREATE TABLE IF NOT EXISTS identidad_archivos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        identidad_id INT NOT NULL,
        tipo_documento_id INT NOT NULL,
        curp_texto VARCHAR(18) NULL,
        ruta_almacenamiento VARCHAR(255) NOT NULL,
        nombre_archivo VARCHAR(255) NOT NULL,
        fecha_vencimiento DATE NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (identidad_id) REFERENCES identidad(id) ON DELETE CASCADE,
        FOREIGN KEY (tipo_documento_id) REFERENCES tipos_documento_identidad(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('Table identidad_archivos created.');

    // 2. Fetch all existing identity documents
    const [rows] = await db.query(`
      SELECT d.usuario_id, i.id as old_identidad_id, i.documento_id, i.tipo_documento_id, i.curp_texto,
             a.ruta_almacenamiento, a.nombre_archivo, d.fecha_vencimiento, i.nombre_padre, i.nombre_madre
      FROM identidad i
      JOIN documentos d ON i.documento_id = d.id
      LEFT JOIN archivos a ON a.documento_id = d.id
    `);

    // Group by user
    const userDocs = {};
    for (const row of rows) {
      if (!userDocs[row.usuario_id]) {
        userDocs[row.usuario_id] = [];
      }
      userDocs[row.usuario_id].push(row);
    }

    // 3. For each user, create ONE new parent document and migrate children
    const [catRow] = await db.query('SELECT id FROM categorias WHERE nombre = ?', ['IDENTIDAD']);
    const categoriaId = catRow[0].id;

    for (const [usuarioId, docs] of Object.entries(userDocs)) {
      let padre = null, madre = null;
      for (const d of docs) {
        if (d.nombre_padre) padre = d.nombre_padre;
        if (d.nombre_madre) madre = d.nombre_madre;
      }

      // Create new parent documento
      const [resDoc] = await db.query(`
        INSERT INTO documentos (usuario_id, categoria_id, titulo, estado_documento)
        VALUES (?, ?, ?, ?)
      `, [usuarioId, categoriaId, 'Expediente de Identidad Migrado', 'publicado']);
      const newDocId = resDoc.insertId;

      // Create new parent identidad
      const [resIdent] = await db.query(`
        INSERT INTO identidad (documento_id, tipo_documento_id, nombre_padre, nombre_madre)
        VALUES (?, ?, ?, ?)
      `, [newDocId, 1, padre, madre]); // Temporarily inserting 1 for tipo_documento_id to satisfy not-null constraint before we drop it
      const newIdentidadId = resIdent.insertId;

      // Create children
      for (const doc of docs) {
        if (doc.ruta_almacenamiento) {
          await db.query(`
            INSERT INTO identidad_archivos (identidad_id, tipo_documento_id, curp_texto, ruta_almacenamiento, nombre_archivo, fecha_vencimiento)
            VALUES (?, ?, ?, ?, ?, ?)
          `, [newIdentidadId, doc.tipo_documento_id, doc.curp_texto, doc.ruta_almacenamiento, doc.nombre_archivo, doc.fecha_vencimiento]);
        }
      }

      // Delete old records
      for (const doc of docs) {
        await db.query('DELETE FROM archivos WHERE documento_id = ?', [doc.documento_id]);
        await db.query('DELETE FROM identidad WHERE id = ?', [doc.old_identidad_id]);
        await db.query('DELETE FROM documentos WHERE id = ?', [doc.documento_id]);
      }
    }
    
    // 4. Alter table identidad to drop unused columns
    await db.query('DROP TRIGGER IF EXISTS after_identidad_curp_insert;');
    await db.query('DROP TRIGGER IF EXISTS after_identidad_curp_update;');

    await db.query('SET FOREIGN_KEY_CHECKS=0;');
    
    try {
        await db.query('ALTER TABLE identidad DROP FOREIGN KEY identidad_ibfk_2;');
    } catch (e) {}

    try { await db.query('ALTER TABLE identidad DROP COLUMN curp_texto;'); } catch (e) {}
    try { await db.query('ALTER TABLE identidad DROP COLUMN tipo_documento_id;'); } catch (e) {}
    
    await db.query('SET FOREIGN_KEY_CHECKS=1;');

    console.log('Migration completed successfully.');
    await db.query('COMMIT');

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Migration failed:', error);
  } finally {
    await db.end();
  }
}

migrateIdentidad();
