import { createContext, useContext, useState, useCallback } from 'react';
import RecuerdosService from '../services/recuerdos.service';

const RecuerdosContext = createContext();

export const RecuerdosProvider = ({ children }) => {
  const [recuerdos, setRecuerdos] = useState([]);

  // Memorizamos cargarRecuerdos con useCallback para que mantenga su referencia constante
  const cargarRecuerdos = useCallback(async () => {
    try {
      const data = await RecuerdosService.listar();
      // Evitamos meter respuestas anidadas de Axios
      const datosLimpios = data?.data ? data.data : data;
      setRecuerdos(Array.isArray(datosLimpios) ? datosLimpios : []);
    } catch (err) {
      console.error('Error cargando recuerdos', err);
      setRecuerdos([]);
    }
  }, []);

  const crearRecuerdo = async (recuerdo) => {
    await RecuerdosService.crear(recuerdo);
    await cargarRecuerdos();
  };

  const actualizarRecuerdo = async (id, recuerdo) => {
    await RecuerdosService.actualizar(id, recuerdo);
    await cargarRecuerdos();
  };

  const eliminarRecuerdo = async (id, usuarioId) => {
    await RecuerdosService.eliminar(id);
    await cargarRecuerdos();
  };

  return (
    <RecuerdosContext.Provider value={{ recuerdos, cargarRecuerdos, crearRecuerdo, actualizarRecuerdo, eliminarRecuerdo }}>
      {children}
    </RecuerdosContext.Provider>
  );
};

export const useRecuerdos = () => useContext(RecuerdosContext);