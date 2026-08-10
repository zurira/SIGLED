const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Carpeta local para almacenar temporalmente o de manera local los legados
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');

// Crear la carpeta si no existe
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Configuración de almacenamiento en disco
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    // Eliminar caracteres raros del nombre original
    const cleanOriginalName = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, `${uniqueSuffix}-${cleanOriginalName}`);
  }
});

// Filtro de tipos de archivos permitidos (PDF, JPG, JPEG, PNG, KEY, CER)
const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.key', '.cer'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Formato no permitido. Sube un archivo PDF, JPG, PNG, .key o .cer'), false);
  }
};

// Middleware configurado con límite de 10 MB
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10 Megabytes
  }
});

module.exports = upload;
