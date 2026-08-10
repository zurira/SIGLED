//construcción del objeto con multer
function buildArchivoData(file) {
    if (!file) return null;
    return {
        nombre_archivo: file.originalname,
        // Guardamos /api/uploads/ para que todas las solicitudes de archivo
        // pasen por el middleware de autenticación y verificación de propiedad.
        ruta_almacenamiento: `/api/uploads/${file.filename}`,
        tipo_mime: file.mimetype,
        tamano_bytes: file.size,
    };
}

//parseo de string a JSON
function parseSafeJson(value, fallback = []) {
    if (!value) return fallback;
    if (typeof value === 'object') return value; // Si ya viene parseado (ej. pruebas automatizadas)
    try {
        return JSON.parse(value);
    } catch (e) {
        return fallback;
    }
}

module.exports = {
    buildArchivoData,
    parseSafeJson
};