function buildArchivoData(file) {
  if (!file) return null;
  return {
    nombre_archivo: file.originalname,
    ruta_almacenamiento: `/uploads/${file.filename}`,
    tipo_mime: file.mimetype,
    tamano_bytes: file.size,
  };
}

function parseJsonField(value, fallback = []) {
  if (!value) return fallback;
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function parseBoolean(value) {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return false;
}

function ensureString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

module.exports = {
  buildArchivoData,
  parseJsonField,
  parseBoolean,
  ensureString,
};
