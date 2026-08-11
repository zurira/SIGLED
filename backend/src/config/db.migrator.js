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

    // ── Agregar columna curp a usuarios si no existe ──────────────
    const [colsCurp] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'usuarios'
        AND COLUMN_NAME = 'curp'
    `);
    if (colsCurp.length === 0) {
      await conn.execute(`
        ALTER TABLE usuarios
        ADD COLUMN curp VARCHAR(20) NULL AFTER nombre_completo
      `);
      console.log('Columna curp agregada a usuarios');
    }

    // ── Columna contrasena_temporal ───────────────────────────────
    const [colsContrTemp] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'usuarios'
        AND COLUMN_NAME = 'contrasena_temporal'
    `);
    if (colsContrTemp.length === 0) {
      await conn.execute(`
        ALTER TABLE usuarios
        ADD COLUMN contrasena_temporal TINYINT(1) NOT NULL DEFAULT 0
        AFTER contrasena
      `);
      console.log('Columna contrasena_temporal agregada a usuarios');
    }

    // ── Columnas nombre_madre / nombre_padre en perfil ────────────
    const [colsMadre] = await conn.execute(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'perfil'
        AND COLUMN_NAME = 'nombre_madre'
    `);
    if (colsMadre.length === 0) {
      await conn.execute(`
        ALTER TABLE perfil
        ADD COLUMN nombre_madre VARCHAR(150) NULL AFTER nombre_padres,
        ADD COLUMN nombre_padre VARCHAR(150) NULL AFTER nombre_madre
      `);
      console.log('Columnas nombre_madre y nombre_padre agregadas a perfil');
    }

    //
    await conn.execute(`INSERT IGNORE INTO roles (nombre) VALUES ('ADMIN_EMPRESA')`);
    console.log('Rol ADMIN_EMPRESA verificado');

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

    try {
      await conn.execute(`CREATE INDEX idx_documentos_estado ON documentos(usuario_id, estado_documento)`);
      console.log('Índice idx_documentos_estado creado');
    } catch (e) { /* ya existe */ }

    await conn.execute(`
      UPDATE documentos SET estado_documento = 'publicado'
      WHERE publicado = TRUE AND estado_documento = 'borrador'
    `);
    await conn.execute(`
      UPDATE documentos SET estado_documento = 'borrador'
      WHERE publicado = FALSE AND estado_documento = 'borrador'
    `);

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

    await conn.execute(`INSERT IGNORE INTO roles (nombre) VALUES ('ADMIN_EMPRESA')`);
    console.log('Rol ADMIN_EMPRESA verificado');


    await conn.execute(`
      INSERT IGNORE INTO tipos_informativo (id, nombre) VALUES
        (1, 'Cuenta digital'),
        (2, 'Correo electrónico'),
        (3, 'Red social'),
        (4, 'Suscripción'),
        (5, 'Almacenamiento en la nube'),
        (6, 'Banca en línea'),
        (7, 'Otro')
    `);
    console.log('Tipos de informativo sincronizados');

    await conn.execute(`
      INSERT IGNORE INTO tipos_cuenta_financiera (id, nombre) VALUES
        (1, 'Cuenta de Ahorro'),
        (2, 'Cuenta de Nómina'),
        (3, 'Cuenta de Cheques'),
        (4, 'Tarjeta de Crédito'),
        (5, 'Inversión'),
        (6, 'Otra')
    `);
    console.log('Tipos de cuenta financiera sincronizados');

    // ── Corregir títulos de AFORE: cualquier doc PREVISION con registro en afore ──
    // Se actualiza siempre que el título NO siga ya el patrón "AFORE ..."
    await conn.execute(`
      UPDATE documentos d
      JOIN afore a ON a.documento_id = d.id
      SET d.titulo = CONCAT('AFORE ',
        COALESCE(NULLIF(TRIM(a.nombre_administradora), ''),
                 NULLIF(TRIM(a.institucion_seguridad_social), ''),
                 'Sin nombre'))
      WHERE d.titulo NOT LIKE 'AFORE %'
    `);

    // ── Corregir títulos de Seguro: cualquier doc PREVISION con registro en seguros ──
    await conn.execute(`
      UPDATE documentos d
      JOIN seguros s ON s.documento_id = d.id
      SET d.titulo = CONCAT('Seguro — ', COALESCE(NULLIF(TRIM(s.aseguradora), ''), 'Sin aseguradora'))
      WHERE d.titulo NOT LIKE 'Seguro%'
        AND d.titulo NOT LIKE 'Póliza%'
    `);

    // ── Corregir documentos PREVISION huérfanos (sin afore ni seguro): renombrar para que sean visibles ──
    await conn.execute(`
      UPDATE documentos d
      JOIN categorias c ON c.id = d.categoria_id AND UPPER(c.nombre) = 'PREVISION'
      LEFT JOIN afore a ON a.documento_id = d.id
      LEFT JOIN seguros s ON s.documento_id = d.id
      SET d.titulo = CONCAT('Previsión — ', DATE_FORMAT(d.creado_en, '%d/%m/%Y'))
      WHERE a.id IS NULL AND s.id IS NULL
        AND (d.titulo = 'Previsión' OR d.titulo = 'Prevision' OR d.titulo = '')
    `);
    // ── Corregir títulos de Finanzas con banco vacío ("Cuenta ") ──
    await conn.execute(`
      UPDATE documentos d
      JOIN finanzas f ON f.documento_id = d.id
      JOIN categorias c ON c.id = d.categoria_id AND UPPER(c.nombre) = 'FINANZAS'
      LEFT JOIN tipos_cuenta_financiera tc ON tc.id = f.tipo_cuenta_id
      SET d.titulo = CONCAT(
        COALESCE(NULLIF(TRIM(tc.nombre),''), 'Cuenta'),
        CASE WHEN TRIM(f.banco) != '' THEN CONCAT(' ', TRIM(f.banco)) ELSE '' END
      )
      WHERE d.titulo = 'Cuenta ' OR d.titulo = '' OR d.titulo IS NULL
        OR d.titulo REGEXP '^Cuenta\\s*$'
    `);
    console.log('Títulos de AFORE y Seguro corregidos');
    console.log('Títulos de Finanzas normalizados');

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
    try {
      await conn.execute(`CREATE INDEX idx_notif_usuario ON notificaciones(usuario_id, leida, creado_en)`);
    } catch (e) { /* ya existe */ }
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
    try {
      await conn.execute(`CREATE INDEX idx_attempts_correo ON login_attempts(correo, creado_en)`);
    } catch (e) { /* ya existe */ }
    console.log('Tabla login_attempts verificada/creada');

    // accesos_log - auditoría de acciones en el sistema
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS accesos_log (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id  INT NOT NULL,
        accion      VARCHAR(50) NOT NULL,
        recurso     VARCHAR(255) NOT NULL,
        ip          VARCHAR(64) NOT NULL,
        creado_en   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    try {
      await conn.execute(`CREATE INDEX idx_accesos_usuario ON accesos_log(usuario_id, creado_en)`);
    } catch (e) { /* ya existe */ }
    console.log('Tabla accesos_log verificada/creada');


    // ── Tabla: legado_sesiones
    // Sesiones de acceso al legado para contactos sin cuenta.
    // Cada sesión dura 8h y se crea validando CURP del contacto.
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS legado_sesiones (
        id              INT AUTO_INCREMENT PRIMARY KEY,
        token_acceso    VARCHAR(600) NOT NULL,
        contacto_id     INT NOT NULL,
        titular_id      INT NOT NULL,
        solicitud_id    INT NOT NULL,
        permiso         ENUM('LECTURA','LECTURA_DESCARGA') NOT NULL,
        session_token   VARCHAR(255) UNIQUE NOT NULL,
        ip_acceso       VARCHAR(64) NULL,
        expira_en       TIMESTAMP NOT NULL,
        creado_en       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (contacto_id)  REFERENCES contactos(id)  ON DELETE CASCADE,
        FOREIGN KEY (titular_id)   REFERENCES usuarios(id)   ON DELETE CASCADE,
        FOREIGN KEY (solicitud_id) REFERENCES liberacion_solicitudes(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    try {
      await conn.execute(
        'CREATE INDEX idx_legado_session ON legado_sesiones(session_token, expira_en)'
      );
    } catch { /* índice ya existe */ }
    console.log('Tabla legado_sesiones verificada/creada');

    // ── Tabla: liberacion_tokens_cancelacion
    // Tokens de un solo uso para que el titular cancele la liberación.
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS liberacion_tokens_cancelacion (
        id           INT AUTO_INCREMENT PRIMARY KEY,
        solicitud_id INT NOT NULL,
        token        VARCHAR(600) NOT NULL,
        usado        TINYINT(1) NOT NULL DEFAULT 0,
        expira_en    TIMESTAMP NOT NULL,
        creado_en    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (solicitud_id) REFERENCES liberacion_solicitudes(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log('Tabla liberacion_tokens_cancelacion verificada/creada');

    // Si la tabla ya existía con token TEXT, actualizamos la columna a VARCHAR(600)
    try {
      await conn.execute(
        `ALTER TABLE liberacion_tokens_cancelacion MODIFY COLUMN token VARCHAR(600) NOT NULL`
      );
    } catch (e) { /* ya es VARCHAR o no existe — ignorar */ }

    // Agregar columna creado_en si no existe (tabla creada antes de esta migración)
    try {
      await conn.execute(
        `ALTER TABLE liberacion_tokens_cancelacion ADD COLUMN creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP`
      );
    } catch (e) { /* ya existe — ignorar */ }

    console.log('Migraciones completadas correctamente.');

  } catch (error) {
    console.error('Error durante las migraciones:', error.message);
  } finally {
    conn.release();
  }
}

module.exports = { ejecutarMigraciones };
