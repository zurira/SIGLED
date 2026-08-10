const path = require('path');

const RESULTADO = { COINCIDE: 'COINCIDE', DISCREPANCIA: 'DISCREPANCIA', NO_LEGIBLE: 'NO_LEGIBLE' };

function normalizar(texto) {
  if (!texto) return '';
  return texto
    .normalize('NFD')                          // descomponer acentos
    .replace(/[\u0300-\u036f]/g, '')           // quitar diacríticos
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')              // solo alfanumérico
    .replace(/\s+/g, ' ')
    .trim();
}

// Verifica si un texto aparece dentro de otro (parcial)
function contiene(haystack, needle) {
  const h = normalizar(haystack);
  const n = normalizar(needle);
  if (!n) return false;
  // Considerar match si al menos 80% de las palabras del needle están en haystack
  const palabras = n.split(' ').filter(p => p.length > 2);
  if (palabras.length === 0) return h.includes(n);
  const encontradas = palabras.filter(p => h.includes(p));
  return encontradas.length / palabras.length >= 0.8;
}

// ─── Extraer texto de archivo (PDF o imagen) ─────────────────
async function extraerTexto(rutaArchivo) {
  try {
    const ext = path.extname(rutaArchivo).toLowerCase();

    if (['.jpg', '.jpeg', '.png'].includes(ext)) {
      // Tesseract para imágenes
      const { createWorker } = require('tesseract.js');
      const worker = await createWorker('spa'); // español
      const { data: { text } } = await worker.recognize(rutaArchivo);
      await worker.terminate();
      return text;
    }

    if (ext === '.pdf') {
      // Para PDFs usamos pdf-parse si está disponible, sino fallback a NO_LEGIBLE
      try {
        const pdfParse = require('pdf-parse');
        const fs       = require('fs');
        const buffer   = fs.readFileSync(rutaArchivo);
        const data     = await pdfParse(buffer);
        return data.text;
      } catch {
        // pdf-parse no instalado o PDF corrupto
        return null;
      }
    }

    return null;
  } catch (err) {
    console.warn('[OCR] Error al extraer texto:', err.message);
    return null;
  }
}

// ─── Validar acta de defunción ────────────────────────────────
// Compara el texto extraído contra los datos del titular en BD
async function validarActa({ rutaArchivo, nombreTitular, curpTitular }) {
  const texto = await extraerTexto(rutaArchivo);

  // Si no se pudo extraer texto → NO_LEGIBLE (avanza de todas formas)
  if (!texto || texto.trim().length < 50) {
    console.log('[OCR] Texto insuficiente — marcando NO_LEGIBLE');
    return { resultado: RESULTADO.NO_LEGIBLE, textoExtraido: texto ?? '' };
  }

  const textoNorm = normalizar(texto);

  // 1. Verificar que sea un acta de defunción (no nacimiento u otro)
  const esActaDefuncion = textoNorm.includes('DEFUNCION') ||
                          textoNorm.includes('FALLECIMIENTO') ||
                          textoNorm.includes('ACTA DE DEFUNCION');

  if (!esActaDefuncion) {
    console.log('[OCR] Documento no parece ser acta de defunción');
    return { resultado: RESULTADO.DISCREPANCIA, textoExtraido: texto, razon: 'No es acta de defunción' };
  }

  // 2. Verificar nombre del titular en el texto
  const nombreCoincide = contiene(textoNorm, nombreTitular);

  // 3. Verificar CURP si está disponible
  const curpNorm       = normalizar(curpTitular);
  const curpCoincide   = curpNorm ? textoNorm.includes(curpNorm) : true;

  if (nombreCoincide && curpCoincide) {
    return { resultado: RESULTADO.COINCIDE, textoExtraido: texto };
  }

  if (nombreCoincide && !curpCoincide) {
    // Nombre coincide pero CURP no — puede ser calidad de imagen
    // Marcamos COINCIDE con advertencia (beneficio de la duda)
    return { resultado: RESULTADO.COINCIDE, textoExtraido: texto, advertencia: 'CURP no encontrado en texto' };
  }

  // Ni nombre ni CURP coinciden
  return {
    resultado: RESULTADO.DISCREPANCIA,
    textoExtraido: texto,
    razon: `Nombre "${nombreTitular}" no encontrado en acta`,
  };
}

module.exports = { RESULTADO, validarActa, extraerTexto };
