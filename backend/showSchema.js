const pool = require('./src/config/db');

async function showSchema() {
  try {
    const tables = ['documentos', 'identidad', 'archivos', 'tipos_documento_identidad'];
    for (const t of tables) {
      console.log(`--- Table: ${t} ---`);
      try {
        const [columns] = await pool.query(`SHOW COLUMNS FROM ${t}`);
        columns.forEach(c => {
          console.log(`  ${c.Field}: ${c.Type} | Null: ${c.Null} | Key: ${c.Key} | Default: ${c.Default}`);
        });
      } catch (err) {
        console.log(`Error showing table ${t}:`, err.message);
      }
      console.log();
    }
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

showSchema();
