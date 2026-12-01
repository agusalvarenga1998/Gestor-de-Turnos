// Estado de la demo: vive en el navegador (localStorage). No hay backend involucrado.
import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { crearDatosIniciales, bloquesDelDia, slotsDeBloque, bloqueoEn, ESPECIALIDADES, SERVICIOS } from './seed';
import { addDays, nuevoId, todayISO, yaPaso } from './utils';

const STORAGE_KEY = 'turnohub_clinicas_demo_v1';

function cargar() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      // Si los datos se generaron otro día, se regeneran para que "hoy" siempre tenga agenda.
      if (data && data.version === 1 && data.generado === todayISO()) return { ...data, sedeActiva: data.sedeActiva || 'todas' };
    }
  } catch (e) {
    /* datos corruptos: se regeneran */
  }
  return { ...crearDatosIniciales(), sedeActiva: 'todas' };
}

function reducer(state, action) {
  switch (action.type) {
    case 'reset':
      return { ...crearDatosIniciales(), sedeActiva: 'todas' };
    case 'sede':
      return { ...state, sedeActiva: action.sedeId };
    case 'addTurno':
      return { ...state, turnos: [...state.turnos, action.turno] };
    case 'updateTurno':
      return { ...state, turnos: state.turnos.map(t => (t.id === action.id ? { ...t, ...action.cambios } : t)) };
    case 'addPaciente':
      return { ...state, pacientes: [action.paciente, ...state.pacientes] };
    case 'addProfesional':
      return { ...state, profesionales: [...state.profesionales, action.profesional] };
    case 'updateProfesional':
      return { ...state, profesionales: state.profesionales.map(p => (p.id === action.id ? { ...p, ...action.cambios } : p)) };
    case 'addSede':
      return { ...state, sedes: [...state.sedes, action.sede] };
    case 'config':
      return { ...state, config: { ...state.config, [action.seccion]: { ...state.config[action.seccion], ...action.valores } } };
    case 'configRaw':
      return { ...state, config: { ...state.config, [action.seccion]: action.valor } };
    case 'notificar':
      return { ...state, notificaciones: [{ id: nuevoId('n'), cuando: 'Recién', leida: false, ...action.notificacion }, ...state.notificaciones] };
    case 'leerNotificaciones':
      return { ...state, notificaciones: state.notificaciones.map(n => ({ ...n, leida: true })) };
    default:
      return state;
  }
}

const DemoContext = createContext(null);

export function DemoProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, cargar);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* almacenamiento lleno o bloqueado: la demo sigue en memoria */
    }
  }, [state]);

  const value = useMemo(() => {
    const byId = list => Object.fromEntries(list.map(x => [x.id, x]));
    return {
      state,
      dispatch,
      pacientesById: byId(state.pacientes),
      profesionalesById: byId(state.profesionales),
      sedesById: byId(state.sedes),
    };
  }, [state]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export const useDemo = () => useContext(DemoContext);

export const especialidadesById = Object.fromEntries(ESPECIALIDADES.map(e => [e.id, e]));
export const serviciosById = Object.fromEntries(SERVICIOS.map(s => [s.id, s]));

export const turnoActivo = t => t.estado !== 'cancelado';

/**
 * Estado de cada horario de un profesional en una fecha.
 * Devuelve [{ hora, sedeId, estado: 'libre'|'ocupado'|'bloqueado'|'pasado', turno?, motivo? }]
 */
export function horariosDelDia(state, profId, fecha, sedeId = 'todas', { ignorarTurnoId } = {}) {
  const prof = state.profesionales.find(p => p.id === profId);
  if (!prof || prof.estado !== 'activo') return [];
  const out = [];
  bloquesDelDia(prof, fecha, sedeId).forEach(b => {
    slotsDeBloque(b).forEach(hora => {
      const turno = state.turnos.find(
        t => t.profesionalId === profId && t.fecha === fecha && t.hora === hora && turnoActivo(t) && t.id !== ignorarTurnoId
      );
      const bloqueo = bloqueoEn(prof, fecha, hora);
      let estado = 'libre';
      if (turno) estado = 'ocupado';
      else if (bloqueo) estado = 'bloqueado';
      else if (yaPaso(fecha, hora)) estado = 'pasado';
      out.push({ hora, sedeId: b.sedeId, estado, turno, motivo: bloqueo && bloqueo.motivo });
    });
  });
  return out.sort((a, b) => a.hora.localeCompare(b.hora));
}

export const horariosLibres = (state, profId, fecha, sedeId, opts) =>
  horariosDelDia(state, profId, fecha, sedeId, opts).filter(h => h.estado === 'libre');

/** Próximo horario libre (hasta 21 días). */
export function proximaDisponibilidad(state, profId, sedeId = 'todas', desde = todayISO()) {
  for (let i = 0; i <= 21; i++) {
    const fecha = addDays(desde, i);
    const libre = horariosLibres(state, profId, fecha, sedeId)[0];
    if (libre) return { fecha, ...libre };
  }
  return null;
}

export const ESTADOS = {
  confirmado: { label: 'Confirmado', tono: 'ok' },
  pendiente: { label: 'Pendiente', tono: 'warn' },
  espera: { label: 'En espera', tono: 'info' },
  cancelado: { label: 'Cancelado', tono: 'danger' },
  atendido: { label: 'Atendido', tono: 'muted' },
};
