const crypto = require('crypto');
require('dotenv').config();

const SECRET = process.env.JWT_SECRET || 'fallback_secret_for_sigled_secure_2026';
// Generar una clave de 32 bytes estable mediante hashing sha256
const KEY = crypto.createHash('sha256').update(SECRET).digest();
const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16; // AES requiere 16 bytes de IV

/**
 * Encripta un texto usando AES-256-CBC con un IV aleatorio.
 * Retorna el resultado en formato "iv_hex:ciphertext_hex".
 * @param {string} text - Texto en plano a encriptar.
 * @returns {string} Texto cifrado.
 */
function encriptar(text) {
  if (!text) return '';   // cadena vacía para campos NOT NULL
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

/**
 * Desencripta un texto cifrado en formato "iv_hex:ciphertext_hex".
 * @param {string} encryptedText - Texto cifrado.
 * @returns {string} Texto original en plano.
 */
function desencriptar(encryptedText) {
  if (!encryptedText) return null;
  try {
    const parts = encryptedText.split(':');
    if (parts.length !== 2) return null;
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('Error al desencriptar dato:', error.message);
    return null;
  }
}

module.exports = {
  encriptar,
  desencriptar
};
