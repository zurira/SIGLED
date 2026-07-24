const pool = require('./db');


async function ejecutarMigraciones() {
  const conn = await pool.getConnection();
  try {
    console.log('Ejecutando migraciones de base de datos...');

    await conn.execute(`
      INSERT IGNORE INTO categorias (nombre) VALUES ('TESTAMENTO')
    `);

    await conn.execute(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS testamento_herederos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        testamento_id INT NOT NULL,
        nombre VARCHAR(255) NOT NULL,
        parentesco VARCHAR(100) NOT NULL,
        asignacion VARCHAR(255) NOT NULL,
        FOREIGN KEY (testamento_id) REFERENCES testamentos(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS testamento_albaceas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        testamento_id INT NOT NULL,
        nombre VARCHAR(255) NOT NULL,
        telefono VARCHAR(50),
        FOREIGN KEY (testamento_id) REFERENCES testamentos(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS bienes_sucesores (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bien_inmueble_id INT NOT NULL,
        nombre VARCHAR(255) NOT NULL,
        FOREIGN KEY (bien_inmueble_id) REFERENCES bienes_inmuebles(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    const [colsInversion] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'finanzas_inversiones'
        AND COLUMN_NAME = 'tipo_registro'
    `);

    if (colsInversion.length === 0) {
      await conn.execute(`DROP TABLE IF EXISTS finanzas_inversiones`);
      await conn.execute(`
        CREATE TABLE finanzas_inversiones (
          id INT AUTO_INCREMENT PRIMARY KEY,
          finanza_id INT NOT NULL,
          tipo_registro ENUM('CETES', 'BURSATIL') NOT NULL DEFAULT 'CETES',
          tipo_inversion VARCHAR(50) NULL,
          nombre_portafolio VARCHAR(255) NULL,
          usuario_cifrado TEXT NULL,
          contrasena_cifrada TEXT NULL,
          valor_estimado DECIMAL(15, 2) NULL,
          clave_inversion VARCHAR(100) NULL,
          correo_asociado VARCHAR(255) NULL,
          telefono_asociado VARCHAR(50) NULL,
          tarjeta_asociada ENUM('DEBITO', 'CREDITO') NOT NULL DEFAULT 'DEBITO',
          beneficiarios_json TEXT NULL,
          fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (finanza_id) REFERENCES finanzas(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
      console.log('finanzas_inversiones migrada al nuevo esquema CETES/Bursátiles');
    }

    const [colsSeguro] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'seguros'
        AND COLUMN_NAME = 'tipo_seguro'
    `);
    if (colsSeguro.length === 0) {
      await conn.execute(`
        ALTER TABLE seguros
        ADD COLUMN tipo_seguro VARCHAR(50) NULL AFTER documento_id
      `);
      console.log('Campo tipo_seguro agregado a seguros');
    }

    // ── Agregar columna estado_documento a documentos si no existe ──
    const [colsDocumento] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'documentos'
        AND COLUMN_NAME = 'estado_documento'
    `);
    if (colsDocumento.length === 0) {
      await conn.execute(`
        ALTER TABLE documentos
        ADD COLUMN estado_documento ENUM('borrador', 'publicado', 'por_corregir')
        DEFAULT 'borrador' AFTER publicado
      `);
      console.log('Columna estado_documento agregada a documentos');
    }

    // ── Agregar columna actualizado_en a documentos si no existe ──
    const [colsActualizado] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'documentos'
        AND COLUMN_NAME = 'actualizado_en'
    `);
    if (colsActualizado.length === 0) {
      await conn.execute(`
        ALTER TABLE documentos
        ADD COLUMN actualizado_en TIMESTAMP
        DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER creado_en
      `);
      console.log('Columna actualizado_en agregada a documentos');
    }

    // ── Agregar servicios JSON a bienes_inmuebles si no existe
    const [colsServicios] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'bienes_inmuebles'
        AND COLUMN_NAME = 'servicios'
    `);
    if (colsServicios.length === 0) {
      await conn.execute(`ALTER TABLE bienes_inmuebles ADD COLUMN servicios JSON NULL AFTER email_arrendador`);
      console.log('Columna servicios (JSON) agregada a bienes_inmuebles');
    }

    // Agregar obligaciones JSON a bienes_muebles si no existe ──
    const [colsObligaciones] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'bienes_muebles'
        AND COLUMN_NAME = 'obligaciones'
    `);
    if (colsObligaciones.length === 0) {
      await conn.execute(`ALTER TABLE bienes_muebles ADD COLUMN obligaciones JSON NULL AFTER funcion`);
      console.log('Columna obligaciones (JSON) agregada a bienes_muebles');
    }

    //Crear tabla bienes_recibos si no existe
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS bienes_recibos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bien_inmueble_id INT NULL,
        bien_mueble_id INT NULL,
        tipo_servicio VARCHAR(255) NOT NULL,
        periodo_facturacion VARCHAR(255) NOT NULL,
        monto DECIMAL(10, 2) DEFAULT 0,
        documento_id INT NOT NULL,
        fecha_vencimiento_servicio DATE NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (bien_inmueble_id) REFERENCES bienes_inmuebles(id) ON DELETE CASCADE,
        FOREIGN KEY (bien_mueble_id) REFERENCES bienes_muebles(id) ON DELETE CASCADE,
        FOREIGN KEY (documento_id) REFERENCES documentos(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log('Tabla bienes_recibos verificada/creada');

    // Agregar bien_mueble_id a bienes_recibos si la tabla ya existía pero sin la columna
    const [colsBienMuebleId] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'bienes_recibos'
        AND COLUMN_NAME = 'bien_mueble_id'
    `);
    if (colsBienMuebleId.length === 0) {
      await conn.execute(`ALTER TABLE bienes_recibos ADD COLUMN bien_mueble_id INT NULL AFTER bien_inmueble_id`);
      await conn.execute(`ALTER TABLE bienes_recibos MODIFY COLUMN bien_inmueble_id INT NULL`);
      try {
         await conn.execute(`ALTER TABLE bienes_recibos ADD FOREIGN KEY (bien_mueble_id) REFERENCES bienes_muebles(id) ON DELETE CASCADE`);
      } catch (e) {}
      console.log('Columna bien_mueble_id agregada a bienes_recibos');
    }

    // Crear índice para búsquedas rápidas por estado
    try {
      await conn.execute(`
        CREATE INDEX IF NOT EXISTS idx_documentos_estado
        ON documentos(usuario_id, estado_documento)
      `);
      console.log('Índice idx_documentos_estado creado');
    } catch (e) {
      // El índice probablemente ya existe
    }

    // ── Migrar datos existentes: mapear publicado a estado_documento ──
    await conn.execute(`
      UPDATE documentos SET estado_documento = 'publicado'
      WHERE publicado = TRUE AND estado_documento = 'borrador'
    `);
    await conn.execute(`
      UPDATE documentos SET estado_documento = 'borrador'
      WHERE publicado = FALSE AND estado_documento = 'borrador'
    `);

    // Tabla: finanzas_archivos (múltiples contratos por cuenta)
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS finanzas_archivos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        finanza_id INT NOT NULL,
        tipo_doc ENUM('CONTRATO', 'OTRO') NOT NULL DEFAULT 'CONTRATO',
        titulo VARCHAR(255) NOT NULL,
        ruta_almacenamiento VARCHAR(500) NOT NULL,
        nombre_archivo VARCHAR(255) NOT NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (finanza_id) REFERENCES finanzas(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log('Tabla finanzas_archivos lista (múltiples contratos)');

    //  notificaciones
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS notificaciones (
        id           INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id   INT NOT NULL,
        tipo         ENUM(
                       'VENCIMIENTO',
                       'ERROR_ARCHIVO',
                       'LIBERACION',
                       'ACCESO_FALLIDO',
                       'RECORDATORIO_CONTACTO',
                       'RESUMEN_SEMANAL',
                       'SISTEMA'
                     ) NOT NULL DEFAULT 'SISTEMA',
        titulo       VARCHAR(255) NOT NULL,
        mensaje      TEXT NOT NULL,
        leida        TINYINT(1) NOT NULL DEFAULT 0,
        referencia_id   INT NULL COMMENT 'ID del documento relacionado',
        referencia_tipo VARCHAR(50) NULL COMMENT 'Tipo: DOCUMENTO, CONTACTO, etc.',
        creado_en    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await conn.execute(`
      CREATE INDEX IF NOT EXISTS idx_notif_usuario
      ON notificaciones(usuario_id, leida, creado_en)
    `);
    console.log('Tabla notificaciones verificada/creada');

    // login_attempts
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS login_attempts (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        correo      VARCHAR(255) NOT NULL,
        ip          VARCHAR(64)  NOT NULL DEFAULT '',
        exitoso     TINYINT(1)   NOT NULL DEFAULT 0,
        creado_en   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await conn.execute(`
      CREATE INDEX IF NOT EXISTS idx_attempts_correo
      ON login_attempts(correo, creado_en)
    `);
    console.log('abla login_attempts verificada/creada');

    console.log('Migraciones completadas correctamente.');

  } catch (error) {
    console.error('Error durante las migraciones:', error.message);
    // No lanzar el error — el servidor puede continuar con tablas existentes
  } finally {
    conn.release();
  }
}

module.exports = { ejecutarMigraciones };
