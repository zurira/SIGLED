-- ============================================================
-- Migración: Nuevo esquema de finanzas_inversiones (CETES/Bursátiles)
-- Aplicar en la base de datos SIGLED
-- ============================================================

-- 1. Eliminar tabla de inversiones antigua y reemplazarla
DROP TABLE IF EXISTS finanzas_inversiones;

CREATE TABLE finanzas_inversiones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  finanza_id INT NOT NULL,

  -- Tipo de registro: CETES o BURSATIL
  tipo_registro ENUM('CETES', 'BURSATIL') NOT NULL DEFAULT 'CETES',

  -- Solo para bursátiles: ETF, ACCIONES, FONDOS, BONOS
  tipo_inversion VARCHAR(50) NULL,

  -- Nombre del portafolio/fondo (bursátiles)
  nombre_portafolio VARCHAR(255) NULL,

  -- Credenciales de acceso (cifradas)
  usuario_cifrado TEXT NULL,
  contrasena_cifrada TEXT NULL,

  -- Datos específicos de inversión
  valor_estimado DECIMAL(15, 2) NULL,
  clave_inversion VARCHAR(100) NULL,

  -- Datos de contacto/autenticación asociados
  correo_asociado VARCHAR(255) NULL,
  telefono_asociado VARCHAR(50) NULL,

  -- Tipo de tarjeta asociada: DEBITO o CREDITO
  tarjeta_asociada ENUM('DEBITO', 'CREDITO') NOT NULL DEFAULT 'DEBITO',

  -- Beneficiarios serializados como JSON array [{nombre, parentesco, porcentaje}]
  beneficiarios_json TEXT NULL,

  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (finanza_id) REFERENCES finanzas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- Migración: Tabla de sucesores para bienes inmuebles (terrenos)
-- ============================================================
CREATE TABLE IF NOT EXISTS bienes_sucesores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bien_inmueble_id INT NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  FOREIGN KEY (bien_inmueble_id) REFERENCES bienes_inmuebles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- Migración: Asegurar que la categoría TESTAMENTO existe
-- ============================================================
INSERT IGNORE INTO categorias (nombre) VALUES ('TESTAMENTO');

-- ============================================================
-- Migración: Tablas de testamento
-- ============================================================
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

CREATE TABLE IF NOT EXISTS testamento_herederos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  testamento_id INT NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  parentesco VARCHAR(100) NOT NULL,
  asignacion VARCHAR(255) NOT NULL,
  FOREIGN KEY (testamento_id) REFERENCES testamentos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS testamento_albaceas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  testamento_id INT NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  telefono VARCHAR(50),
  FOREIGN KEY (testamento_id) REFERENCES testamentos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
