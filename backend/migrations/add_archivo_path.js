const pool = require('../src/config/db');

async function run() {
  try {
    console.log('Adding archivo_path to documentos table if not exists...');
    
    // Check if column already exists
    const [columns] = await pool.query('SHOW COLUMNS FROM documentos');
    const hasArchivoPath = columns.some(c => c.Field === 'archivo_path');
    
    if (!hasArchivoPath) {
      await pool.query('ALTER TABLE documentos ADD COLUMN archivo_path VARCHAR(255) NULL AFTER descripcion');
      console.log('✅ Column archivo_path added successfully.');
    } else {
      console.log('ℹ️ Column archivo_path already exists.');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error executing migration:', error);
    process.exit(1);
  }
}

run();
