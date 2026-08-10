require('dotenv').config({ path: 'C:/Users/Zradd/Desktop/SIGLED/backend/.env' });
const mysql = require('mysql2/promise');

async function runMigrations() {
  try {
    const db = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      multipleStatements: true
    });

    console.log('Connected to DB');

    // 04_admin_profile.sql
    try {
      await db.query(`
        ALTER TABLE perfil
          ADD COLUMN empresa_nombre_comercial VARCHAR(150) NULL,
          ADD COLUMN empresa_logo_url VARCHAR(512) NULL,
          ADD COLUMN telefono VARCHAR(20) NULL,
          ADD COLUMN tfa_habilitado TINYINT(1) NOT NULL DEFAULT 0;
      `);
      console.log('04_admin_profile.sql applied');
    } catch(err) {
      console.log('04_admin_profile may already exist or other error:', err.message);
    }

    // 03_create_notificaciones.sql
    try {
      await db.query(`
        INSERT IGNORE INTO tipos_notificacion (nombre, descripcion) VALUES
        ('INICIO_LIBERACION', 'Se inició un evento de liberación de legado'),
        ('ESTADO_SOLICITUD', 'Cambio de estado en solicitud de liberación'),
        ('ERROR_TECNICO', 'Error técnico del sistema'),
        ('MENSAJE_SUPERADMIN', 'Mensaje del superadministrador');
      `);
      console.log('03_create_notificaciones_tipos.sql applied');
    } catch(err) {
      console.log('03 error', err.message);
    }

    // 01_create_audit_log.sql
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS audit_log (
          id INT AUTO_INCREMENT PRIMARY KEY,
          admin_id INT NULL,
          accion VARCHAR(100) NOT NULL,
          entidad VARCHAR(50) NULL,
          entidad_id INT NULL,
          detalle TEXT NULL,
          ip VARCHAR(45) NULL,
          creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (admin_id) REFERENCES usuarios(id) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      console.log('01_create_audit_log.sql applied');
    } catch(err) {
      console.log('01 error', err.message);
    }
    
    // 02_curp_sync.sql
    try {
      await db.query(`
        DROP TRIGGER IF EXISTS after_identidad_curp_insert;
      `);
      await db.query(`
        CREATE TRIGGER after_identidad_curp_insert
        AFTER INSERT ON identidad
        FOR EACH ROW
        BEGIN
            IF NEW.curp_texto IS NOT NULL THEN
                UPDATE usuarios SET curp = NEW.curp_texto WHERE id = NEW.usuario_id;
            END IF;
        END;
      `);
      
      await db.query(`
        DROP TRIGGER IF EXISTS after_identidad_curp_update;
      `);
      await db.query(`
        CREATE TRIGGER after_identidad_curp_update
        AFTER UPDATE ON identidad
        FOR EACH ROW
        BEGIN
            IF NEW.curp_texto != OLD.curp_texto THEN
                UPDATE usuarios SET curp = NEW.curp_texto WHERE id = NEW.usuario_id;
            END IF;
        END;
      `);
      console.log('02_curp_sync.sql applied');
    } catch(err) {
      console.log('02 error', err.message);
    }

    await db.end();
  } catch (e) {
    console.error('Connection Error:', e);
  }
}

runMigrations();
