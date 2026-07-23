const ContactoModel = require('../models/contacto.model');
const matrizAccesosService = require('./matriz_accesos.service');

const ContactoService = {
    async registrarContacto(titular_id, datos) {
        // 1. Sanitización de datos de entrada
        const nombre = datos.nombre_contacto?.trim();
        const correo1 = datos.correo_contacto1?.trim().toLowerCase();
        const correo2 = datos.correo_contacto2?.trim().toLowerCase() || null;
        const telefono = datos.telefono_contacto?.trim() || null;
        const curp_rfc = datos.curp_rfc?.trim().toUpperCase();
        const parentesco = datos.parentesco?.trim() || null;

        // 2. Regla DFR: Validar campos obligatorios básicos[cite: 2]
        if (!nombre || !correo1 || !curp_rfc) {
            throw { status: 400, message: "Los campos Nombre, Correo 1 y CURP/RFC son estrictamente obligatorios." };
        }

        // 3. Regla DFR: Evitar correos duplicados para el mismo titular[cite: 2]
        const existeContacto = await ContactoModel.buscarPorCorreo(titular_id, correo1);
        if (existeContacto) {
            throw { status: 409, message: "Este contacto ya está registrado en tu directorio." }; // Mensaje exacto de DFR[cite: 2]
        }

        // 4. Delegar la inserción al modelo
        const nuevoId = await ContactoModel.insertar({
            titular_id,
            nombre_contacto: nombre,
            correo_contacto1: correo1,
            correo_contacto2: correo2,
            telefono_contacto: telefono,
            curp_rfc: curp_rfc,
            parentesco
        });

        return { contactoId: nuevoId };
    },

    async obtenerDirectorio(titular_id) {
        return await ContactoModel.listarTodos(titular_id);
    },

    async obtenerDetalleContacto(id, titular_id) {
        const contacto = await ContactoModel.buscarPorId(id, titular_id);
        if (!contacto) {
            throw { status: 404, message: "Contacto no encontrado." };
        }
        return contacto;
    },

    async actualizarDatosContacto(id, titular_id, datos) {
        const correo1 = datos.correo_contacto1?.trim().toLowerCase();

        // Regla DFR: Al editar, el nuevo correo no debe colisionar con otro contacto del mismo titular[cite: 2]
        if (correo1) {
            const colision = await ContactoModel.buscarPorCorreoExcluyendoId(titular_id, correo1, id);
            if (colision) {
                throw { status: 409, message: "El correo principal ya pertenece a otro contacto de tu directorio." };
            }
        }

        const modificado = await ContactoModel.modificar(id, titular_id, {
            nombre_contacto: datos.nombre_contacto?.trim(),
            correo_contacto1: correo1,
            correo_contacto2: datos.correo_contacto2?.trim().toLowerCase() || null,
            telefono_contacto: datos.telefono_contacto?.trim() || null,
            parentesco: datos.parentesco?.trim() || null
        });

        if (!modificado) {
            throw { status: 404, message: "Contacto no encontrado o no autorizado para modificación." };
        }

        return { message: "Los datos del contacto han sido actualizados correctamente." }; // Mensaje exacto DFR[cite: 2]
    },

    async removerContacto(id, titular_id) {
        const eliminado = await ContactoModel.borrar(id, titular_id);
        if (!eliminado) {
            throw { status: 404, message: "Contacto no encontrado." };
        }

        // Limpiar todos los permisos de la matriz para este contacto
        await matrizAccesosService.limpiarPermisosPorContacto(id);

        return { message: "El contacto han sido eliminado y su acceso revocado correctamente." }; // Mensaje exacto DFR[cite: 2]
    }
};

module.exports = ContactoService;