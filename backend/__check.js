const checks = [
  './src/models/admin.model',
  './src/services/admin.service',
  './src/controllers/admin.controller',
  './src/routes/admin.routes',
  './src/middlewares/admin.middleware',
  './src/models/usuario.model',
  './src/services/auth.service',
];
let ok = true;
for (const m of checks) {
  try { require(m); console.log('OK  ', m); }
  catch(e) { console.error('FAIL', m, '-', e.message); ok = false; }
}
process.exit(ok ? 0 : 1);
