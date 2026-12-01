import { createContext, useContext } from 'react';

export const BASE = '/clinicas-demo';

export const UIContext = createContext(null);

/**
 * Acciones de interfaz globales:
 * toast({titulo, texto, tipo}), proximamente(funcion), nuevoTurno(prefill), verTurno(id),
 * reprogramar(id), cancelar(id), invitarProfesional(), nuevoPaciente(onCreado)
 */
export const useUI = () => useContext(UIContext);
