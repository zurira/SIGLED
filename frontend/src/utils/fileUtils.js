/**
 * Builds the raw API URL for a stored file.
 * Does NOT include a token — use fetchFileBlob() to get a safe blob URL instead.
 */
export const buildFileUrl = (pathOrFilename) => {
  if (!pathOrFilename) return '';
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

  // Already absolute (blob, http, https)
  if (
    pathOrFilename.startsWith('http://') ||
    pathOrFilename.startsWith('https://') ||
    pathOrFilename.startsWith('blob:')
  ) {
    return pathOrFilename;
  }

  // Normalise: strip /api/uploads  →  keep only the filename part
  // Handles: '/api/uploads/foo.png', '/uploads/foo.png', 'foo.png'
  let filename = pathOrFilename;
  if (filename.startsWith('/api/uploads/')) {
    filename = filename.slice('/api/uploads/'.length);
  } else if (filename.startsWith('/uploads/')) {
    filename = filename.slice('/uploads/'.length);
  } else if (filename.startsWith('/')) {
    filename = filename.slice(1);
  }

  return `${apiBase}/uploads/${filename}`;
};

/**
 * Fetches a protected file with the JWT token and returns an object-URL (blob).
 * Use this to safely display or download files from the authenticated API.
 *
 * @param {string} pathOrFilename  - stored path from DB  OR  already-built API URL
 * @returns {Promise<string>}      - blob: URL ready to use as <img src> or <a href>
 */
export const fetchFileBlob = async (pathOrFilename) => {
  if (!pathOrFilename) return '';

  // If it's already a local blob or an external absolute URL, return as-is
  if (pathOrFilename.startsWith('blob:')) return pathOrFilename;

  const url = buildFileUrl(pathOrFilename);
  const token = localStorage.getItem('token');

  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, { headers });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`Error al obtener archivo (${res.status}): ${text}`);
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
};

/**
 * Triggers a file download using a fetch with the JWT token.
 *
 * @param {string} pathOrFilename  - stored path from DB
 * @param {string} nombreDescarga  - suggested filename for the download
 */
export const downloadFile = async (pathOrFilename, nombreDescarga = 'descarga') => {
  try {
    const blobUrl = await fetchFileBlob(pathOrFilename);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = nombreDescarga;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Free memory after a short delay
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
  } catch (err) {
    console.error('[downloadFile]', err);
    alert('No se pudo descargar el archivo. ' + err.message);
  }
};
