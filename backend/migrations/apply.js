#!/usr/bin/env node
/**
 * Script para aplicar migración SQL
 * Ejecutar desde: node backend/migrations/apply.js
 */

const pool = require('../src/config/db');

const migrationSQL = `
  -- 1. Agregar columna estado_documento
  ALTER TABLE documentos ADD COLUMN IF NOT EXISTS estado_documento ENUM('borrador', 'publicado', 'por_corregir') 
  DEFAULT 'borrador' AFTER publicado;

  -- 2. Agregar columna actualizado_en
  ALTER TABLE documentos ADD COLUMN IF NOT EXISTS actualizado_en TIMESTAMP 
  DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER creado_en;

  -- 3. Crear índice
  CREATE INDEX IF NOT EXISTS idx_documentos_estado ON documentos(usuario_id, estado_documento);

  -- 4. Migrar datos existentes
  UPDATE documentos SET estado_documento = 'publicado' WHERE publicado = TRUE;
  UPDATE documentos SET estado_documento = 'borrador' WHERE publicado = FALSE;
`;

async function applyMigration() {
  try {
    console.log('🔄 Aplicando migración de documentos...');
    
    // Ejecutar cada statement por separado
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('--'));

    for (const statement of statements) {
      console.log(`  ▶️  ${statement.substring(0, 50)}...`);
      await pool.execute(statement);
    }

    console.log('\n✅ Migración completada exitosamente!');
    console.log('   - Columna estado_documento agregada');
    console.log('   - Columna actualizado_en agregada');
    console.log('   - Datos migradores: publicado → estado_documento');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error aplicando migración:', error.message);
    process.exit(1);
  }
}

applyMigration();
