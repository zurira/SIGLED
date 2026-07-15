-- ============================================================
-- Migración: Agregar soporte para estados de documentos y versionado
-- Aplicar en la base de datos SIGLED
-- ============================================================

-- 1. Agregar columna estado_documento a la tabla documentos
ALTER TABLE documentos ADD COLUMN estado_documento ENUM('borrador', 'publicado', 'por_corregir') 
DEFAULT 'borrador' AFTER publicado;

-- 2. Agregar columna actualizado_en para seguimiento de cambios
ALTER TABLE documentos ADD COLUMN actualizado_en TIMESTAMP 
DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER creado_en;

-- 3. Crear índice para búsquedas rápidas por estado
CREATE INDEX idx_documentos_estado ON documentos(usuario_id, estado_documento);

-- 4. Migrar datos existentes: mapear publicado a estado_documento
UPDATE documentos SET estado_documento = 'publicado' WHERE publicado = TRUE;
UPDATE documentos SET estado_documento = 'borrador' WHERE publicado = FALSE;

-- ============================================================
-- Fin de migración
-- ============================================================
