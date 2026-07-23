const matrizAccesosModel = require('../models/matriz_accesos.model');
const contactoModel     = require('../models/contacto.model');

const MatrizAccesosService = {

  // ─── Obtener matriz por categoría ────────────────────────────────────────
  async obtenerMatrizPorCategoria(usuarioId, categoria) {
    return matrizAccesosModel.obtenerMatrizPorCategoria(
      usuarioId,
      categoria.toUpperCase()
    );
  },

  // ─── Obtener matriz para recuerdos ───────────────────────────────────────
  async obtenerMatrizRecuerdos(usuarioId) {
    return matrizAccesosModel.obtenerMatrizRecuerdos(usuarioId);
  },

  // ─── Obtener resumen de permisos de un contacto ─────────────────────────
  async obtenerPermisosPorContacto(usuarioId, contactoId) {
    // Validar que el contacto pertenece al usuario
    const contacto = await contactoModel.buscarPorId(contactoId, usuarioId);
    if (!contacto) throw { status: 403, message: 'Contacto no autorizado.' };
    return matrizAccesosModel.obtenerPermisosPorContacto(contactoId);
  },

  // ─── Guardar matriz completa (bulk upsert) ───────────────────────────────
  async guardarMatriz(usuarioId, permisos) {
    if (!permisos.length) return true;

    // Validar que todos los contactos pertenecen al usuario
    const contactosIds = [...new Set(permisos.map(p => Number(p.contactoId)))];
    for (const contactoId of contactosIds) {
      const contacto = await contactoModel.buscarPorId(contactoId, usuarioId);
      if (!contacto) {
        throw { status: 403, message: `Contacto ${contactoId} no autorizado.` };
      }
    }

    // Guardar / eliminar cada permiso
    for (const p of permisos) {
      if (p.permiso === 'NINGUNO') {
        await matrizAccesosModel.eliminarPermiso(p.contactoId, p.documentoId, p.recuerdoId);
      } else {
        await matrizAccesosModel.guardarPermiso(
          p.contactoId,
          p.documentoId ?? null,
          p.recuerdoId ?? null,
          p.permiso
        );
      }
    }

    return true;
  },

  // ─── Eliminar permiso individual ─────────────────────────────────────────
  async eliminarPermiso(usuarioId, contactoId, documentoId) {
    const contacto = await contactoModel.buscarPorId(contactoId, usuarioId);
    if (!contacto) throw { status: 403, message: 'Contacto no autorizado.' };
    await matrizAccesosModel.eliminarPermiso(contactoId, documentoId, null);
    return true;
  },

  // ─── Limpiar permisos al eliminar contacto ───────────────────────────────
  async limpiarPermisosPorContacto(contactoId) {
    await matrizAccesosModel.limpiarPermisosPorContacto(contactoId);
    return true;
  },
};

module.exports = MatrizAccesosService;
