// Asumiendo que tienes una URL base configurada o un archivo api.js, si no, usamos fetch directo
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const getContactos = async () => {
  const token = localStorage.getItem('token'); // O como manejes tu almacenamiento de token JWT
  const response = await fetch(`${API_URL}/contactos`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Error al obtener contactos');
  }
  return await response.json();
};

export const createContacto = async (datos) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/contactos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(datos)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Error al guardar el contacto');
  return data;
};