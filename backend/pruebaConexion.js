const pool = require('./src/config/db');

async function probarConexion() {
  try {
    const [rows] = await pool.query('SELECT 1 + 1 AS resultado');
    console.log('✅ Conexión exitosa. Resultado de prueba:', rows[0].resultado);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al conectar:', error.message);
    process.exit(1);
  }
}

probarConexion();