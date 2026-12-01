// Modales de alta: invitar profesional y registrar paciente.
import React, { useState } from 'react';
import s from './clinicas.module.css';
import { ESPECIALIDADES } from './seed';
import { useDemo } from './store';
import { Btn, Field, Icon, Modal } from './ui';
import { useUI } from './uiContext';
import { nuevoId, todayISO } from './utils';

const esEmail = v => /^\S+@\S+\.\S+$/.test(v.trim());
const espera = ms => new Promise(r => setTimeout(r, ms));

export function InvitarProfesionalModal({ onClose }) {
  const { state, dispatch } = useDemo();
  const { toast } = useUI();
  const [f, setF] = useState({ nombre: '', email: '', especialidadId: 'clinica', sedeId: state.sedes[0].id });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });

  const enviar = async () => {
    const e = {};
    if (f.nombre.trim().length < 3) e.nombre = 'Ingresá el nombre completo.';
    if (!esEmail(f.email)) e.email = 'Ingresá un email válido.';
    else if (state.profesionales.some(p => p.email.toLowerCase() === f.email.trim().toLowerCase())) e.email = 'Ya hay un profesional con ese email.';
    setErrores(e);
    if (Object.keys(e).length) return;
    setEnviando(true);
    await espera(700);
    dispatch({
      type: 'addProfesional',
      profesional: {
        id: nuevoId('p'),
        nombre: f.nombre.trim(),
        especialidadId: f.especialidadId,
        sedes: [f.sedeId],
        estado: 'invitado',
        tipoAgenda: 'pendiente',
        compartido: 'Todavía no vinculó su cuenta',
        email: f.email.trim(),
        telefono: '',
        matricula: 'A completar por el profesional',
        consultorios: { [f.sedeId]: state.sedes.find(x => x.id === f.sedeId).consultorios[0] },
        horario: [],
        bloqueos: [],
        invitado: todayISO(),
      },
    });
    dispatch({ type: 'notificar', notificacion: { texto: `Se envió una invitación a ${f.nombre.trim()}.`, tipo: 'profesional' } });
    toast({ titulo: 'Invitación enviada', texto: `${f.nombre.trim()} recibirá el acceso en ${f.email.trim()} (simulado).` });
    onClose();
  };

  return (
    <Modal
      titulo="Invitar profesional"
      subtitulo="El profesional recibe un enlace para vincular su cuenta de TurnoHub y elegir qué disponibilidad comparte con la clínica."
      onClose={onClose}
      ancho={560}
      cerrarAfuera={false}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            Cancelar
          </Btn>
          <Btn icon="mail" onClick={enviar} loading={enviando}>
            {enviando ? 'Enviando…' : 'Enviar invitación'}
          </Btn>
        </>
      }
    >
      <div className={s.formGrid}>
        <div className={s.span2}>
          <Field label="Nombre y apellido" htmlFor="inv-nombre" error={errores.nombre}>
            <input id="inv-nombre" value={f.nombre} onChange={set('nombre')} placeholder="Ej.: Dra. Carla Méndez" data-autofocus />
          </Field>
        </div>
        <div className={s.span2}>
          <Field label="Email" htmlFor="inv-email" error={errores.email} hint="En esta demo no se envían emails reales.">
            <input id="inv-email" type="email" value={f.email} onChange={set('email')} placeholder="nombre@ejemplo.com" />
          </Field>
        </div>
        <Field label="Especialidad" htmlFor="inv-esp">
          <select id="inv-esp" value={f.especialidadId} onChange={set('especialidadId')}>
            {ESPECIALIDADES.map(e => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Sede" htmlFor="inv-sede">
          <select id="inv-sede" value={f.sedeId} onChange={set('sedeId')}>
            {state.sedes.map(x => (
              <option key={x.id} value={x.id}>
                {x.nombre} — {x.barrio}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className={s.infoBox}>
        <Icon name="link" size={18} />
        <p>
          Si ya usa TurnoHub en su consultorio particular, conserva su cuenta: solo comparte con la clínica los días y horarios que elija.
        </p>
      </div>
    </Modal>
  );
}

export function NuevoPacienteModal({ onClose, onCreado }) {
  const { state, dispatch } = useDemo();
  const { toast } = useUI();
  const [f, setF] = useState({ nombre: '', email: '', telefono: '', sedePreferida: state.sedeActiva !== 'todas' ? state.sedeActiva : state.sedes[0].id });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });

  const guardar = async () => {
    const e = {};
    if (f.nombre.trim().split(/\s+/).length < 2) e.nombre = 'Ingresá nombre y apellido.';
    if (f.email && !esEmail(f.email)) e.email = 'El email no parece válido.';
    if (f.email && state.pacientes.some(p => p.email.toLowerCase() === f.email.trim().toLowerCase())) e.email = 'Ya existe un paciente con ese email.';
    if (f.telefono && f.telefono.replace(/\D/g, '').length < 8) e.telefono = 'El teléfono debe tener al menos 8 dígitos.';
    if (!f.email && !f.telefono) e.email = 'Ingresá al menos un email o un teléfono.';
    setErrores(e);
    if (Object.keys(e).length) return;
    setGuardando(true);
    await espera(550);
    const paciente = { id: nuevoId('pac'), nombre: f.nombre.trim(), email: f.email.trim(), telefono: f.telefono.trim(), alta: todayISO(), sedePreferida: f.sedePreferida };
    dispatch({ type: 'addPaciente', paciente });
    toast({ titulo: 'Paciente registrado', texto: `${paciente.nombre} ya puede recibir turnos.` });
    onClose();
    onCreado && onCreado(paciente);
  };

  return (
    <Modal
      titulo="Registrar paciente"
      subtitulo="Solo datos de contacto. La demo no guarda información médica."
      onClose={onClose}
      ancho={520}
      cerrarAfuera={false}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            Cancelar
          </Btn>
          <Btn icon="check" onClick={guardar} loading={guardando}>
            Registrar paciente
          </Btn>
        </>
      }
    >
      <div className={s.formGrid}>
        <div className={s.span2}>
          <Field label="Nombre y apellido" htmlFor="np-nombre" error={errores.nombre}>
            <input id="np-nombre" value={f.nombre} onChange={set('nombre')} placeholder="Ej.: Laura Benítez" data-autofocus />
          </Field>
        </div>
        <Field label="Email" htmlFor="np-email" error={errores.email}>
          <input id="np-email" type="email" value={f.email} onChange={set('email')} placeholder="nombre@ejemplo.com" />
        </Field>
        <Field label="Teléfono" htmlFor="np-tel" error={errores.telefono}>
          <input id="np-tel" type="tel" value={f.telefono} onChange={set('telefono')} placeholder="+54 11 5555-0000" />
        </Field>
        <div className={s.span2}>
          <Field label="Sede habitual" htmlFor="np-sede">
            <select id="np-sede" value={f.sedePreferida} onChange={set('sedePreferida')}>
              {state.sedes.map(x => (
                <option key={x.id} value={x.id}>
                  {x.nombre} — {x.barrio}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>
    </Modal>
  );
}
