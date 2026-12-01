// Modales del flujo de turnos: nuevo, detalle, reprogramación y cancelación.
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import s from './clinicas.module.css';
import { ESPECIALIDADES, SERVICIOS } from './seed';
import { especialidadesById, horariosLibres, proximaDisponibilidad, serviciosById, useDemo } from './store';
import { Avatar, Btn, EstadoBadge, Field, Icon, Modal } from './ui';
import { BASE, useUI } from './uiContext';
import { capitalizar, enmascararEmail, enmascararTelefono, fechaLarga, fechaCorta, nuevoId, todayISO } from './utils';

const espera = ms => new Promise(r => setTimeout(r, ms));

export function SelectorHorarios({ libres, valor, onChange, cargando }) {
  if (cargando) return <div className={s.slotsSkeleton} aria-label="Buscando horarios" />;
  if (!libres.length) return null;
  const manana = libres.filter(h => h.hora < '13:00');
  const tarde = libres.filter(h => h.hora >= '13:00');
  const grupo = (titulo, lista) =>
    lista.length > 0 && (
      <div className={s.slotGroup}>
        <span className={s.slotGroupLabel}>{titulo}</span>
        <div className={s.slots} role="radiogroup" aria-label={`Horarios de la ${titulo.toLowerCase()}`}>
          {lista.map(h => (
            <button
              key={h.hora}
              type="button"
              role="radio"
              aria-checked={valor === h.hora}
              className={`${s.slot} ${valor === h.hora ? s.slotActivo : ''}`}
              onClick={() => onChange(h.hora)}
            >
              {h.hora}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <div>
      {grupo('Mañana', manana)}
      {grupo('Tarde', tarde)}
    </div>
  );
}

export function NuevoTurnoModal({ prefill = {}, onClose }) {
  const { state, dispatch, profesionalesById, pacientesById } = useDemo();
  const { toast } = useUI();
  const activos = state.profesionales.filter(p => p.estado === 'activo');

  const profInicial = prefill.profesionalId ? profesionalesById[prefill.profesionalId] : null;
  const [pacienteId, setPacienteId] = useState(prefill.pacienteId || '');
  const [nuevoPac, setNuevoPac] = useState(null); // {nombre, email, telefono}
  const [especialidadId, setEspecialidadId] = useState(profInicial ? profInicial.especialidadId : '');
  const [servicioId, setServicioId] = useState(
    profInicial ? SERVICIOS.find(x => x.especialidadId === profInicial.especialidadId).id : ''
  );
  const [profesionalId, setProfesionalId] = useState(prefill.profesionalId || '');
  const [sedeId, setSedeId] = useState(prefill.sedeId && prefill.sedeId !== 'todas' ? prefill.sedeId : '');
  const [fecha, setFecha] = useState(prefill.fecha && prefill.fecha >= todayISO() ? prefill.fecha : todayISO());
  const [hora, setHora] = useState(prefill.hora || '');
  const [estado, setEstado] = useState('confirmado');
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [buscando, setBuscando] = useState(false);

  const prof = profesionalesById[profesionalId];
  const profesOpciones = activos.filter(p => !especialidadId || p.especialidadId === especialidadId);
  const sedesOpciones = prof ? state.sedes.filter(x => prof.sedes.includes(x.id) && prof.horario.some(b => b.sedeId === x.id)) : state.sedes;

  // Sede por defecto según el profesional
  useEffect(() => {
    if (prof && (!sedeId || !prof.sedes.includes(sedeId))) setSedeId(prof.sedes[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profesionalId]);

  // Pequeño estado de carga al cambiar los criterios (simula la consulta de disponibilidad)
  useEffect(() => {
    if (!profesionalId) return undefined;
    setBuscando(true);
    const t = setTimeout(() => setBuscando(false), 280);
    return () => clearTimeout(t);
  }, [profesionalId, sedeId, fecha]);

  const libres = useMemo(
    () => (profesionalId && sedeId && fecha ? horariosLibres(state, profesionalId, fecha, sedeId) : []),
    [state, profesionalId, sedeId, fecha]
  );
  const proxima = useMemo(
    () => (profesionalId && !libres.length ? proximaDisponibilidad(state, profesionalId, sedeId || 'todas', fecha) : null),
    [state, profesionalId, sedeId, fecha, libres.length]
  );

  useEffect(() => {
    if (hora && !buscando && !libres.some(h => h.hora === hora)) setHora('');
  }, [libres, hora, buscando]);

  const validar = () => {
    const e = {};
    if (nuevoPac) {
      if (nuevoPac.nombre.trim().length < 3) e.paciente = 'Ingresá nombre y apellido.';
      else if (!/^\S+@\S+\.\S+$/.test(nuevoPac.email) && nuevoPac.telefono.replace(/\D/g, '').length < 8)
        e.paciente = 'Ingresá un email o un teléfono válido.';
    } else if (!pacienteId) e.paciente = 'Elegí un paciente.';
    if (!servicioId) e.servicio = 'Elegí un servicio.';
    if (!profesionalId) e.profesional = 'Elegí un profesional.';
    if (!sedeId) e.sede = 'Elegí una sede.';
    if (!hora) e.hora = 'Elegí un horario disponible.';
    setErrores(e);
    return !Object.keys(e).length;
  };

  const confirmar = async () => {
    if (!validar()) return;
    setGuardando(true);
    await espera(650);
    let pid = pacienteId;
    if (nuevoPac) {
      pid = nuevoId('pac');
      dispatch({
        type: 'addPaciente',
        paciente: { id: pid, nombre: nuevoPac.nombre.trim(), email: nuevoPac.email.trim(), telefono: nuevoPac.telefono.trim(), alta: todayISO(), sedePreferida: sedeId },
      });
    }
    dispatch({
      type: 'addTurno',
      turno: {
        id: nuevoId('t'),
        fecha,
        hora,
        pacienteId: pid,
        profesionalId,
        servicioId,
        sedeId,
        consultorio: prof.consultorios[sedeId],
        estado,
        origen: 'recepcion',
        creado: todayISO(),
      },
    });
    const nombrePac = nuevoPac ? nuevoPac.nombre : pacientesById[pid].nombre;
    toast({ titulo: 'Turno creado', texto: `${nombrePac} · ${fechaLarga(fecha)}, ${hora} h con ${prof.nombre}` });
    onClose();
  };

  const pacientesOrdenados = [...state.pacientes].sort((a, b) => a.nombre.localeCompare(b.nombre));

  return (
    <Modal
      titulo="Nuevo turno"
      subtitulo="Elegí paciente, profesional y un horario disponible."
      onClose={onClose}
      ancho={680}
      cerrarAfuera={false}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            Cancelar
          </Btn>
          <Btn icon="check" onClick={confirmar} loading={guardando}>
            {guardando ? 'Guardando…' : 'Confirmar turno'}
          </Btn>
        </>
      }
    >
      <div className={s.formGrid}>
        <div className={s.span2}>
          {nuevoPac ? (
            <fieldset className={s.inlineBox}>
              <legend>Paciente nuevo</legend>
              <div className={s.formGrid3}>
                <input aria-label="Nombre y apellido" placeholder="Nombre y apellido" value={nuevoPac.nombre} onChange={e => setNuevoPac({ ...nuevoPac, nombre: e.target.value })} data-autofocus />
                <input aria-label="Email" type="email" placeholder="email@ejemplo.com" value={nuevoPac.email} onChange={e => setNuevoPac({ ...nuevoPac, email: e.target.value })} />
                <input aria-label="Teléfono" placeholder="+54 11 5555-0000" value={nuevoPac.telefono} onChange={e => setNuevoPac({ ...nuevoPac, telefono: e.target.value })} />
              </div>
              {errores.paciente && <span className={s.fieldError}>{errores.paciente}</span>}
              <button type="button" className={s.linkBtn} onClick={() => setNuevoPac(null)}>
                Elegir un paciente existente
              </button>
            </fieldset>
          ) : (
            <Field label="Paciente" htmlFor="nt-paciente" error={errores.paciente}>
              <div className={s.inputWithAction}>
                <select id="nt-paciente" value={pacienteId} onChange={e => setPacienteId(e.target.value)} data-autofocus>
                  <option value="">Seleccioná un paciente…</option>
                  {pacientesOrdenados.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} · {enmascararTelefono(p.telefono)}
                    </option>
                  ))}
                </select>
                <Btn variant="soft" icon="usuarioMas" onClick={() => setNuevoPac({ nombre: '', email: '', telefono: '' })}>
                  Nuevo
                </Btn>
              </div>
            </Field>
          )}
        </div>

        <Field label="Especialidad" htmlFor="nt-esp">
          <select
            id="nt-esp"
            value={especialidadId}
            onChange={e => {
              const v = e.target.value;
              setEspecialidadId(v);
              setServicioId(v ? SERVICIOS.find(x => x.especialidadId === v).id : '');
              if (prof && prof.especialidadId !== v) setProfesionalId('');
            }}
          >
            <option value="">Todas las especialidades</option>
            {ESPECIALIDADES.filter(e => activos.some(p => p.especialidadId === e.id)).map(e => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Servicio" htmlFor="nt-serv" error={errores.servicio}>
          <select id="nt-serv" value={servicioId} onChange={e => setServicioId(e.target.value)} disabled={!especialidadId}>
            <option value="">{especialidadId ? 'Seleccioná…' : 'Elegí primero la especialidad'}</option>
            {SERVICIOS.filter(x => x.especialidadId === especialidadId).map(x => (
              <option key={x.id} value={x.id}>
                {x.nombre} · {x.duracion} min
              </option>
            ))}
          </select>
        </Field>

        <Field label="Profesional" htmlFor="nt-prof" error={errores.profesional}>
          <select
            id="nt-prof"
            value={profesionalId}
            onChange={e => {
              const p = profesionalesById[e.target.value];
              setProfesionalId(e.target.value);
              if (p && p.especialidadId !== especialidadId) {
                setEspecialidadId(p.especialidadId);
                setServicioId(SERVICIOS.find(x => x.especialidadId === p.especialidadId).id);
              }
            }}
          >
            <option value="">Seleccioná…</option>
            {profesOpciones.map(p => (
              <option key={p.id} value={p.id}>
                {p.nombre} — {especialidadesById[p.especialidadId].nombre}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Sede" htmlFor="nt-sede" error={errores.sede}>
          <select id="nt-sede" value={sedeId} onChange={e => setSedeId(e.target.value)}>
            <option value="">Seleccioná…</option>
            {sedesOpciones.map(x => (
              <option key={x.id} value={x.id}>
                {x.nombre} — {x.barrio}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Fecha" htmlFor="nt-fecha" hint={capitalizar(fechaLarga(fecha))}>
          <input id="nt-fecha" type="date" min={todayISO()} value={fecha} onChange={e => e.target.value && setFecha(e.target.value)} />
        </Field>

        <Field label="Estado inicial" htmlFor="nt-estado" hint={estado === 'pendiente' ? 'Se le pedirá confirmación al paciente (simulado).' : 'El turno queda confirmado.'}>
          <select id="nt-estado" value={estado} onChange={e => setEstado(e.target.value)}>
            <option value="confirmado">Confirmado</option>
            <option value="pendiente">Pendiente de confirmación</option>
          </select>
        </Field>

        <div className={s.span2}>
          <span className={s.labelLike}>Horario disponible</span>
          {!profesionalId ? (
            <p className={s.helperBox}>
              <Icon name="info" size={16} /> Elegí un profesional para ver sus horarios libres.
            </p>
          ) : (
            <>
              <SelectorHorarios libres={libres} valor={hora} onChange={setHora} cargando={buscando} />
              {!buscando && !libres.length && (
                <div className={s.helperBox}>
                  <Icon name="reloj" size={16} />
                  <span>
                    Sin horarios libres ese día en la sede elegida.
                    {proxima && (
                      <>
                        {' '}
                        Próximo disponible:{' '}
                        <button
                          type="button"
                          className={s.linkBtn}
                          onClick={() => {
                            setFecha(proxima.fecha);
                            setSedeId(proxima.sedeId);
                            setHora(proxima.hora);
                          }}
                        >
                          {fechaLarga(proxima.fecha)}, {proxima.hora} h
                        </button>
                      </>
                    )}
                  </span>
                </div>
              )}
              {errores.hora && <span className={s.fieldError}>{errores.hora}</span>}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function DetalleTurnoModal({ id, onClose }) {
  const { state, dispatch, pacientesById, profesionalesById, sedesById } = useDemo();
  const { toast, reprogramar, cancelar } = useUI();
  const navigate = useNavigate();
  const t = state.turnos.find(x => x.id === id);
  if (!t) return null;
  const pac = pacientesById[t.pacienteId];
  const prof = profesionalesById[t.profesionalId];
  const sede = sedesById[t.sedeId];
  const serv = serviciosById[t.servicioId];

  const cambiarEstado = (estado, titulo) => {
    dispatch({ type: 'updateTurno', id, cambios: { estado } });
    toast({ titulo, texto: `${pac.nombre} · ${t.hora} h` });
  };

  const editable = t.estado !== 'cancelado' && t.estado !== 'atendido';

  return (
    <Modal
      titulo="Detalle del turno"
      subtitulo={`${capitalizar(fechaLarga(t.fecha))} · ${t.hora} h`}
      onClose={onClose}
      ancho={600}
      footer={
        editable ? (
          <>
            <Btn variant="dangerGhost" icon="prohibido" onClick={() => cancelar(id)}>
              Cancelar turno
            </Btn>
            <span className={s.flexSpacer} />
            <Btn variant="soft" icon="calendarioMas" onClick={() => reprogramar(id)}>
              Reprogramar
            </Btn>
            {t.estado === 'pendiente' && (
              <Btn icon="check" onClick={() => cambiarEstado('confirmado', 'Turno confirmado')}>
                Confirmar
              </Btn>
            )}
            {t.estado === 'confirmado' && (
              <Btn icon="sala" onClick={() => cambiarEstado('espera', 'Paciente en sala de espera')}>
                Marcar llegada
              </Btn>
            )}
            {t.estado === 'espera' && (
              <Btn icon="check" onClick={() => cambiarEstado('atendido', 'Turno marcado como atendido')}>
                Marcar atendido
              </Btn>
            )}
          </>
        ) : (
          <Btn variant="ghost" onClick={onClose}>
            Cerrar
          </Btn>
        )
      }
    >
      <div className={s.detalleHead}>
        <Avatar nombre={pac.nombre} size={48} />
        <div>
          <strong>{pac.nombre}</strong>
          <span>
            {enmascararEmail(pac.email)} · {enmascararTelefono(pac.telefono)}
          </span>
        </div>
        <EstadoBadge estado={t.estado} />
      </div>
      <dl className={s.dl}>
        <div>
          <dt>Profesional</dt>
          <dd>{prof.nombre}</dd>
        </div>
        <div>
          <dt>Servicio</dt>
          <dd>
            {serv.nombre} · {especialidadesById[prof.especialidadId].nombre}
          </dd>
        </div>
        <div>
          <dt>Sede y consultorio</dt>
          <dd>
            {sede.nombre} ({sede.barrio}) · {t.consultorio}
          </dd>
        </div>
        <div>
          <dt>Duración</dt>
          <dd>{serv.duracion} minutos</dd>
        </div>
        <div>
          <dt>Origen</dt>
          <dd>{t.origen === 'online' ? 'Reserva online del paciente' : 'Cargado por recepción'}</dd>
        </div>
        <div>
          <dt>Creado</dt>
          <dd>{fechaCorta(t.creado)}</dd>
        </div>
        {t.motivoCancelacion && (
          <div className={s.span2}>
            <dt>Motivo de cancelación</dt>
            <dd>{t.motivoCancelacion}</dd>
          </div>
        )}
      </dl>
      <button
        type="button"
        className={s.linkBtn}
        onClick={() => {
          onClose();
          navigate(`${BASE}/pacientes?paciente=${pac.id}`);
        }}
      >
        Ver historial de turnos del paciente →
      </button>
    </Modal>
  );
}

export function ReprogramarModal({ id, onClose }) {
  const { state, dispatch, pacientesById, profesionalesById, sedesById } = useDemo();
  const { toast } = useUI();
  const t = state.turnos.find(x => x.id === id);
  const prof = t && profesionalesById[t.profesionalId];
  const [sedeId, setSedeId] = useState(t ? t.sedeId : '');
  const [fecha, setFecha] = useState(t && t.fecha >= todayISO() ? t.fecha : todayISO());
  const [hora, setHora] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const libres = useMemo(() => (t ? horariosLibres(state, t.profesionalId, fecha, sedeId, { ignorarTurnoId: id }) : []), [state, t, fecha, sedeId, id]);
  if (!t) return null;
  const pac = pacientesById[t.pacienteId];

  const confirmar = async () => {
    if (!hora) return setError('Elegí un nuevo horario.');
    setGuardando(true);
    await espera(600);
    dispatch({ type: 'updateTurno', id, cambios: { fecha, hora, sedeId, consultorio: prof.consultorios[sedeId], estado: 'confirmado' } });
    toast({ titulo: 'Turno reprogramado', texto: `${pac.nombre} · ${fechaLarga(fecha)}, ${hora} h` });
    onClose();
  };

  return (
    <Modal
      titulo="Reprogramar turno"
      subtitulo={`${pac.nombre} con ${prof.nombre} · hoy figura ${fechaLarga(t.fecha)}, ${t.hora} h`}
      onClose={onClose}
      ancho={600}
      cerrarAfuera={false}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            Volver
          </Btn>
          <Btn icon="check" onClick={confirmar} loading={guardando}>
            Guardar nuevo horario
          </Btn>
        </>
      }
    >
      <div className={s.formGrid}>
        <Field label="Sede" htmlFor="rp-sede">
          <select id="rp-sede" value={sedeId} onChange={e => setSedeId(e.target.value)}>
            {prof.sedes.map(x => (
              <option key={x} value={x}>
                {sedesById[x].nombre} — {sedesById[x].barrio}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nueva fecha" htmlFor="rp-fecha" hint={capitalizar(fechaLarga(fecha))}>
          <input id="rp-fecha" type="date" min={todayISO()} value={fecha} onChange={e => {
            if (!e.target.value) return;
            setFecha(e.target.value);
            setHora('');
          }} />
        </Field>
        <div className={s.span2}>
          <span className={s.labelLike}>Horarios libres</span>
          <SelectorHorarios libres={libres} valor={hora} onChange={h => {
            setHora(h);
            setError('');
          }} />
          {!libres.length && (
            <p className={s.helperBox}>
              <Icon name="reloj" size={16} /> {prof.nombre} no tiene horarios libres ese día en esta sede. Probá otra fecha.
            </p>
          )}
          {error && <span className={s.fieldError}>{error}</span>}
          <p className={s.fieldHint}>Se avisará al paciente del cambio por los canales configurados (simulado).</p>
        </div>
      </div>
    </Modal>
  );
}

const MOTIVOS = ['Lo pidió el paciente', 'Lo pidió el profesional', 'Error de carga', 'Otro motivo'];

export function CancelarDialog({ id, onClose, onCancelado }) {
  const { state, dispatch, pacientesById, profesionalesById } = useDemo();
  const { toast } = useUI();
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [avisar, setAvisar] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const t = state.turnos.find(x => x.id === id);
  if (!t) return null;
  const pac = pacientesById[t.pacienteId];
  const prof = profesionalesById[t.profesionalId];

  const confirmar = async () => {
    setGuardando(true);
    await espera(500);
    dispatch({ type: 'updateTurno', id, cambios: { estado: 'cancelado', motivoCancelacion: motivo } });
    toast({
      titulo: 'Turno cancelado',
      texto: `${pac.nombre} · ${fechaLarga(t.fecha)}, ${t.hora} h${avisar ? '. Aviso al paciente simulado.' : ''}`,
      tipo: 'warn',
    });
    onCancelado && onCancelado();
    onClose();
  };

  return (
    <Modal
      titulo="¿Cancelar este turno?"
      subtitulo="El horario vuelve a quedar disponible para otros pacientes."
      onClose={onClose}
      ancho={480}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} data-autofocus>
            No, volver
          </Btn>
          <Btn variant="danger" icon="prohibido" onClick={confirmar} loading={guardando}>
            Sí, cancelar turno
          </Btn>
        </>
      }
    >
      <div className={s.cancelResumen}>
        <Icon name="alerta" size={20} />
        <div>
          <strong>{pac.nombre}</strong>
          <span>
            {capitalizar(fechaLarga(t.fecha))}, {t.hora} h · {prof.nombre}
          </span>
        </div>
      </div>
      <Field label="Motivo" htmlFor="cx-motivo">
        <select id="cx-motivo" value={motivo} onChange={e => setMotivo(e.target.value)}>
          {MOTIVOS.map(m => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </Field>
      <label className={s.checkRow}>
        <input type="checkbox" checked={avisar} onChange={e => setAvisar(e.target.checked)} />
        Avisar al paciente por email y WhatsApp (simulado)
      </label>
    </Modal>
  );
}
