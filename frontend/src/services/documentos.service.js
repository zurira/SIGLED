import api from './api';

// Configuración para subidas multipart
const multipartConfig = {
  headers: {
    'Content-Type': 'multipart/form-data',
  },
};

// ─── Identidad ────────────────────────────────────────────────────────────
export const getIdentidad = async () => {
  const res = await api.get('/documentos/identidad');
  return res.data;
};

export const addIdentidad = async (formData) => {
  const res = await api.post('/documentos/identidad', formData, multipartConfig);
  return res.data;
};

export const updateIdentidad = async (id, formData) => {
  const res = await api.put(`/documentos/identidad/${id}`, formData, multipartConfig);
  return res.data;
};

export const deleteIdentidad = async (id) => {
  const res = await api.delete(`/documentos/identidad/${id}`);
  return res.data;
};

// ─── Finanzas ─────────────────────────────────────────────────────────────
export const getFinanzas = async () => {
  const res = await api.get('/documentos/finanzas');
  return res.data;
};

export const addFinanza = async (formData) => {
  const res = await api.post('/documentos/finanzas', formData, multipartConfig);
  return res.data;
};

export const getFinanzaDetail = async (id) => {
  const res = await api.get(`/documentos/finanzas/${id}`);
  return res.data;
};

export const updateFinanza = async (id, formData) => {
  const res = await api.put(`/documentos/finanzas/${id}`, formData, multipartConfig);
  return res.data;
};

export const deleteFinanza = async (id) => {
  const res = await api.delete(`/documentos/finanzas/${id}`);
  return res.data;
};

// ─── Bienes ───────────────────────────────────────────────────────────────
export const getBienes = async () => {
  const res = await api.get('/documentos/bienes');
  return res.data;
};

export const getBienDetail = async (id) => {
  const res = await api.get(`/documentos/bienes/${id}/detail`);
  return res.data;
};

export const addInmueble = async (formData) => {
  const res = await api.post('/documentos/bienes/inmueble', formData, multipartConfig);
  return res.data;
};

export const updateInmueble = async (id, formData) => {
  const res = await api.put(`/documentos/bienes/inmueble/${id}`, formData, multipartConfig);
  return res.data;
};

export const addMueble = async (formData) => {
  const res = await api.post('/documentos/bienes/mueble', formData, multipartConfig);
  return res.data;
};

export const updateMueble = async (id, formData) => {
  const res = await api.put(`/documentos/bienes/mueble/${id}`, formData, multipartConfig);
  return res.data;
};

export const addRecibo = async (formData) => {
  const res = await api.post('/documentos/bienes/recibo', formData, multipartConfig);
  return res.data;
};

export const getRecibos = async (inmuebleId) => {
  const res = await api.get(`/documentos/bienes/${inmuebleId}/recibos`);
  return res.data;
};

export const deleteBien = async (id) => {
  const res = await api.delete(`/documentos/bienes/${id}`);
  return res.data;
};

// ─── Servicios de Bienes ──────────────────────────────────────────────────
export const getServicios = async (inmuebleId) => {
  const res = await api.get(`/documentos/bienes/${inmuebleId}/servicios`);
  return res.data;
};

export const addServicio = async (inmuebleId, servicioData) => {
  const res = await api.post(`/documentos/bienes/${inmuebleId}/servicios`, servicioData);
  return res.data;
};


export const updateServicio = async (inmuebleId, servicioId, servicioData) => {
  const res = await api.put(`/documentos/bienes/${inmuebleId}/servicios/${servicioId}`, servicioData);
  return res.data;
};

export const deleteServicio = async (inmuebleId, servicioId) => {
  const res = await api.delete(`/documentos/bienes/${inmuebleId}/servicios/${servicioId}`);
  return res.data;
};

// ─── Fiscal ───────────────────────────────────────────────────────────────
export const getFiscales = async () => {
  const res = await api.get('/documentos/fiscal');
  return res.data;
};

export const addFiscal = async (formData) => {
  const res = await api.post('/documentos/fiscal', formData, multipartConfig);
  return res.data;
};

export const getFiscalDetail = async (id) => {
  const res = await api.get(`/documentos/fiscal/${id}`);
  return res.data;
};

export const updateFiscal = async (id, formData) => {
  const res = await api.put(`/documentos/fiscal/${id}`, formData, multipartConfig);
  return res.data;
};

export const deleteFiscal = async (id) => {
  const res = await api.delete(`/documentos/fiscal/${id}`);
  return res.data;
};

// ─── Informativos ─────────────────────────────────────────────────────────
export const getInformativos = async () => {
  const res = await api.get('/documentos/informativos');
  return res.data;
};

export const addInformativo = async (formData) => {
  const res = await api.post('/documentos/informativos', formData, multipartConfig);
  return res.data;
};

export const getInformativoDetail = async (id) => {
  const res = await api.get(`/documentos/informativos/${id}`);
  return res.data;
};

export const updateInformativo = async (id, formData) => {
  const res = await api.put(`/documentos/informativos/${id}`, formData, multipartConfig);
  return res.data;
};

export const deleteInformativo = async (id) => {
  const res = await api.delete(`/documentos/informativos/${id}`);
  return res.data;
};

// ─── Previsión ────────────────────────────────────────────────────────────
export const getPrevision = async () => {
  const res = await api.get('/documentos/prevision');
  return res.data;
};

export const addSeguro = async (formData) => {
  const res = await api.post('/documentos/prevision/seguro', formData, multipartConfig);
  return res.data;
};

export const updateSeguro = async (id, formData) => {
  const res = await api.put(`/documentos/prevision/seguro/${id}`, formData, multipartConfig);
  return res.data;
};

export const addAfore = async (formData) => {
  const res = await api.post('/documentos/prevision/afore', formData, multipartConfig);
  return res.data;
};

export const updateAfore = async (id, formData) => {
  const res = await api.put(`/documentos/prevision/afore/${id}`, formData, multipartConfig);
  return res.data;
};

export const getPrevisionDetail = async (id) => {
  const res = await api.get(`/documentos/prevision/${id}`);
  return res.data;
};

export const deletePrevision = async (id) => {
  const res = await api.delete(`/documentos/prevision/${id}`);
  return res.data;
};

// ─── Testamento ──────────────────────────────────────────────────────────
export const getTestamentos = async () => {
  const res = await api.get('/documentos/testamento');
  return res.data;
};

export const getTestamentoDetail = async (documentoId) => {
  const res = await api.get(`/documentos/testamento/${documentoId}`);
  return res.data;
};

export const addTestamento = async (formData) => {
  const res = await api.post('/documentos/testamento', formData, multipartConfig);
  return res.data;
};

export const updateTestamento = async (id, formData) => {
  const res = await api.put(`/documentos/testamento/${id}`, formData, multipartConfig);
  return res.data;
};

export const deleteTestamento = async (id) => {
  const res = await api.delete(`/documentos/testamento/${id}`);
  return res.data;
};

// ─── General ───────────────────────────────────────────────────────────────
export const togglePublicar = async (documentoId, publicado) => {
  const res = await api.patch(`/documentos/publicar/${documentoId}`, { publicado });
  return res.data;
};

/**
 * Actualizar estado del documento
 * estado: 'borrador' | 'publicado' | 'por_corregir'
 */
export const updateDocumentState = async (documentoId, estado) => {
  const res = await api.patch(`/documentos/${documentoId}/estado`, { estado_documento: estado });
  return res.data;
};

/**
 * Reemplazar archivo de un documento
 */
export const replaceDocumentFile = async (documentoId, formData) => {
  const res = await api.put(`/documentos/${documentoId}/reemplazar`, formData, multipartConfig);
  return res.data;
};

/**
 * Eliminar documento solo si está en borrador o por_corregir
 */
export const deleteDocumentSafe = async (documentoId) => {
  const res = await api.delete(`/documentos/${documentoId}`);
  return res.data;
};

export const requiereVencimiento = (tipoDocumentoId) => {
  const id = Number(tipoDocumentoId);
  return [3, 4, 6].includes(id); // 3: INE, 4: Pasaporte, 6: Visa
};

// ─── Finanzas Individual Files ──────────────────────────────────────────────
export const addFinanzaArchivo = async (documentoId, formData) => {
  const res = await api.post(`/documentos/finanzas/${documentoId}/archivos`, formData, multipartConfig);
  return res.data;
};

export const replaceFinanzaArchivo = async (documentoId, archivoId, formData) => {
  const res = await api.put(`/documentos/finanzas/${documentoId}/archivos/${archivoId}`, formData, multipartConfig);
  return res.data;
};

export const deleteFinanzaArchivo = async (documentoId, archivoId) => {
  const res = await api.delete(`/documentos/finanzas/${documentoId}/archivos/${archivoId}`);
  return res.data;
};





// ─── Matriz de Accesos ──────────────────────────────────────────────────────
/**
 * Obtener matriz de accesos para una categoría
 * @param {string} categoria - IDENTIDAD, FINANZAS, BIENES, FISCAL, INFORMATIVOS, PREVISION
 */
export const obtenerMatrizCategoria = async (categoria) => {
  const res = await api.get(`/documentos/matriz/categoria/${categoria}`);
  return res.data;
};

/**
 * Obtener matriz de accesos para recuerdos
 */
export const obtenerMatrizRecuerdos = async () => {
  const res = await api.get('/documentos/matriz/recuerdos');
  return res.data;
};

/**
 * Guardar permisos de la matriz
 * @param {array} permisos - [{ contactoId, documentoId, recuerdoId, permiso }]
 */
export const guardarMatrizPermisos = async (permisos) => {
  const res = await api.post('/documentos/matriz', { permisos });
  return res.data;
};

/**
 * Eliminar permiso individual
 * @param {number} contactoId
 * @param {number} documentoId
 */
export const eliminarPermisoMatriz = async (contactoId, documentoId) => {
  const res = await api.delete(`/documentos/matriz/${contactoId}/${documentoId}`);
  return res.data;
};

/**
 * Obtener resumen de permisos asignados a un contacto
 * @param {number} contactoId
 */
export const obtenerPermisosContacto = async (contactoId) => {
  const res = await api.get(`/documentos/matriz/contacto/${contactoId}`);
  return res.data;
};
