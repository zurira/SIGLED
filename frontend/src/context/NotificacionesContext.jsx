// ============================================================
// NotificacionesContext
// - Carga contador inicial desde REST
// - Abre WebSocket autenticado para actualizaciones en tiempo real
// - Expone { notificaciones, noLeidas, cargar, marcarLeida, marcarTodas }
// ============================================================
import React, {
  createContext, useContext, useState,
  useEffect, useRef, useCallback,
} from 'react';
import { useAuth } from './AuthContext';
import {
  getNotificaciones,
  getContador,
  marcarLeida   as apiMarcarLeida,
  marcarTodasLeidas as apiMarcarTodas,
  eliminarNotificacion as apiEliminar,
} from '../services/notificaciones.service';

const NotificacionesContext = createContext(null);

const WS_BASE = import.meta.env.VITE_WS_URL || 'ws://localhost:4000/ws';
const RECONECTAR_MS = 5000;

export const NotificacionesProvider = ({ children }) => {
  const { autenticado }        = useAuth() || {};
  const [notificaciones, setNotificaciones] = useState([]);
  const [noLeidas, setNoLeidas]             = useState(0);
  const wsRef   = useRef(null);
  const timerRef = useRef(null);

  // ── Cargar lista completa desde REST ──────────────────────
  const cargar = useCallback(async () => {
    if (!autenticado) return;
    try {
      const data = await getNotificaciones();
      setNotificaciones(data.notificaciones ?? []);
      setNoLeidas(data.no_leidas ?? 0);
    } catch {
      // silencioso — no interrumpir la app
    }
  }, [autenticado]);

  // ── Conectar WebSocket ────────────────────────────────────
  const conectarWs = useCallback(() => {
    const token = localStorage.getItem('token');
    if (!token || !autenticado) return;

    // Evitar conexiones duplicadas
    if (wsRef.current && wsRef.current.readyState < 2) return;

    const url = `${WS_BASE}?token=${token}`;
    const ws  = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WS] Conectado a notificaciones');
      if (timerRef.current) clearTimeout(timerRef.current);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        if (msg.tipo === 'NUEVA_NOTIFICACION') {
          // Prepend en la lista
          setNotificaciones(prev => [msg.notificacion, ...prev]);
          setNoLeidas(prev => prev + 1);
        }

        if (msg.tipo === 'CONTADOR_NOTIFICACIONES') {
          setNoLeidas(msg.total ?? 0);
        }
      } catch { /* mensaje no JSON */ }
    };

    ws.onerror = () => {
      console.warn('[WS] Error de conexión — reintentando en 5s');
    };

    ws.onclose = () => {
      console.log('[WS] Desconectado');
      if (autenticado) {
        timerRef.current = setTimeout(conectarWs, RECONECTAR_MS);
      }
    };
  }, [autenticado]);

  // ── Efectos de ciclo de vida ──────────────────────────────
  useEffect(() => {
    if (autenticado) {
      cargar();
      conectarWs();
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (wsRef.current)    wsRef.current.close();
    };
  }, [autenticado, cargar, conectarWs]);

  // ── Acciones expuestas ────────────────────────────────────
  const marcarLeida = async (id) => {
    try {
      await apiMarcarLeida(id);
      setNotificaciones(prev =>
        prev.map(n => n.id === id ? { ...n, leida: true } : n)
      );
      setNoLeidas(prev => Math.max(0, prev - 1));
    } catch { /* silencioso */ }
  };

  const marcarTodas = async () => {
    try {
      await apiMarcarTodas();
      setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })));
      setNoLeidas(0);
    } catch { /* silencioso */ }
  };

  const eliminar = async (id) => {
    try {
      await apiEliminar(id);
      const notif = notificaciones.find(n => n.id === id);
      setNotificaciones(prev => prev.filter(n => n.id !== id));
      if (notif && !notif.leida) setNoLeidas(prev => Math.max(0, prev - 1));
    } catch { /* silencioso */ }
  };

  return (
    <NotificacionesContext.Provider
      value={{ notificaciones, noLeidas, cargar, marcarLeida, marcarTodas, eliminar }}
    >
      {children}
    </NotificacionesContext.Provider>
  );
};

export const useNotificaciones = () => {
  const ctx = useContext(NotificacionesContext);
  if (!ctx) throw new Error('useNotificaciones debe usarse dentro de NotificacionesProvider');
  return ctx;
};
