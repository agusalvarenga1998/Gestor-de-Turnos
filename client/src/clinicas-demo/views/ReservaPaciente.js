// Experiencia pública de reserva (sin inicio de sesión). Al confirmar, el turno aparece en el panel.
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import s from '../clinicas.module.css';
import { ESPECIALIDADES, SERVICIOS } from '../seed';
import { especialidadesById, horariosLibres, useDemo } from '../store';
import { Avatar, Btn, Field, Icon, Logo, Segmentado } from '../ui';
import { BASE, useUI } from '../uiContext';
import { SelectorHorarios } from '../TurnoModals';
import { addDays, ahoraMinutos, capitalizar, DIAS_CORTOS, fechaLarga, fromISO, MESES, minutos, nuevoId, todayISO, weekday } from '../utils';

const PASOS = ['Especialidad', 'Sede', 'Disponibilidad', 'Horario', 'Tus datos', 'Confirmar'];
const esEmail = v => /^\S+@\S+\.\S+$/.test(v.trim());

export default function ReservaPaciente() {
  const { state, dispatch, profesionalesById, sedesById } = useDemo();
  const { toast } = useUI();
  const navigate = useNavigate();
  const reglas = state.config.reglas;
  const clinica = state.config.clinica;
  const activos = state.profesionales.filter(p => p.estado === 'activo');

  const [paso, setPaso] = useState(1);
  const [modo, setModo] = useState('especialidad');
  const [especialidadId, setEspecialidadId] = useState('');
  const [profElegido, setProfElegido] = useState('');
  const [sedeId, setSedeId] = useState('');
  const [fecha, setFecha] = useState('');
  const [slot, setSlot] = useState(null); // { hora, profesionalId }
  const [datos, setDatos] = useState({ nombre: '', email: '', telefono: '' });
  const [acepta, setAcepta] = useState(true);
  const [errores, setErrores] = useState({});
  const [confirmando, setConfirmando] = useState(false);
  const [resultado, setResultado] = useState(null);

  const candidatos = useMemo(
    () => activos.filter(p => (profElegido ? p.id === profElegido : p.especialidadId === especialidadId)),
    [activos, profElegido, especialidadId]
  );
  const sedesPosibles = state.sedes.filter(x => candidatos.some(p => p.horario.some(b => b.sedeId === x.id)));

  const minimoMin = reglas.anticipacionHoras * 60;
  const libresDe = (f, profs = candidatos) =>
    profs
      .map(p => ({
        p,
        slots: horariosLibres(state, p.id, f, sedeId).filter(h => f !== todayISO() || minutos(h.hora) >= ahoraMinutos() + minimoMin),
      }))
      .filter(x => x.slots.length);

  const diasVentana = Math.min(14, reglas.ventanaDias || 14);
  const dias = useMemo(
    () =>
      Array.from({ length: diasVentana }, (_, i) => addDays(todayISO(), i)).map(f => ({
        fecha: f,
        libres: sedeId ? libresDe(f).reduce((a, x) => a + x.slots.length, 0) : 0,
      })),
    [state, sedeId, candidatos, diasVentana] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const reiniciar = () => {
    setPaso(1);
    setEspecialidadId('');
    setProfElegido('');
    setSedeId('');
    setFecha('');
    setSlot(null);
    setDatos({ nombre: '', email: '', telefono: '' });
    setErrores({});
    setResultado(null);
    window.scrollTo(0, 0);
  };

  const ir = n => {
    setPaso(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const elegirEspecialidad = id => {
    setEspecialidadId(id);
    setProfElegido('');
    setSedeId('');
    setFecha('');
    setSlot(null);
    ir(2);
  };
  const elegirProfesional = p => {
    setProfElegido(p.id);
    setEspecialidadId(p.especialidadId);
    setSedeId('');
    setFecha('');
    setSlot(null);
    ir(2);
  };

  const validarDatos = () => {
    const e = {};
    if (datos.nombre.trim().split(/\s+/).length < 2) e.nombre = 'Ingresá tu nombre y apellido.';
    if (!esEmail(datos.email)) e.email = 'Ingresá un email válido.';
    if (datos.telefono.replace(/\D/g, '').length < 8) e.telefono = 'Ingresá un teléfono con código de área.';
    setErrores(e);
    if (!Object.keys(e).length) ir(6);
  };

  const confirmar = async () => {
    setConfirmando(true);
    await new Promise(r => setTimeout(r, 1100));
    let pac = state.pacientes.find(p => p.email.toLowerCase() === datos.email.trim().toLowerCase());
    if (!pac) {
      pac = { id: nuevoId('pac'), nombre: datos.nombre.trim(), email: datos.email.trim(), telefono: datos.telefono.trim(), alta: todayISO(), sedePreferida: sedeId };
      dispatch({ type: 'addPaciente', paciente: pac });
    }
    const prof = profesionalesById[slot.profesionalId];
    const estado = reglas.requiereConfirmacion ? 'pendiente' : 'confirmado';
    const turno = {
      id: nuevoId('t'),
      fecha,
      hora: slot.hora,
      pacienteId: pac.id,
      profesionalId: prof.id,
      servicioId: SERVICIOS.find(x => x.especialidadId === prof.especialidadId).id,
      sedeId,
      consultorio: prof.consultorios[sedeId],
      estado,
      origen: 'online',
      creado: todayISO(),
    };
    dispatch({ type: 'addTurno', turno });
    dispatch({
      type: 'notificar',
      notificacion: { texto: `${pac.nombre} reservó un turno online con ${prof.nombre} para el ${fechaLarga(fecha)} a las ${slot.hora} h.`, tipo: 'online' },
    });
    setResultado({ turno, codigo: `TH-${turno.id.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase()}`, estado });
    setConfirmando(false);
    ir(7);
  };

  const prof = slot && profesionalesById[slot.profesionalId];
  const sede = sedesById[sedeId];
  const esp = especialidadesById[especialidadId];

  const resumen = (
    <aside className={`${s.card} ${s.bookingSummary}`} aria-label="Resumen de tu reserva">
      <h3>Tu reserva</h3>
      <dl>
        <div>
          <dt>Especialidad</dt>
          <dd>{esp ? esp.nombre : '—'}</dd>
        </div>
        <div>
          <dt>Profesional</dt>
          <dd>{prof ? prof.nombre : profElegido ? profesionalesById[profElegido].nombre : 'A elegir'}</dd>
        </div>
        <div>
          <dt>Sede</dt>
          <dd>{sede ? `${sede.nombre} · ${sede.barrio}` : '—'}</dd>
        </div>
        <div>
          <dt>Día y horario</dt>
          <dd>{fecha ? `${capitalizar(fechaLarga(fecha))}${slot ? `, ${slot.hora} h` : ''}` : '—'}</dd>
        </div>
      </dl>
      <p className={s.privacyNote}>
        <Icon name="candado" size={14} /> No pedimos información médica para reservar.
      </p>
    </aside>
  );

  let cuerpo;
  if (!reglas.reservaOnline) {
    cuerpo = (
      <div className={s.card}>
        <h2>La reserva online está pausada</h2>
        <p className={s.muted}>
          Comunicate con {clinica.nombre} al {clinica.telefono}. (Se puede reactivar desde Configuración → Reservas y cancelaciones.)
        </p>
      </div>
    );
  } else if (paso === 7 && resultado) {
    const t = resultado.turno;
    const p = profesionalesById[t.profesionalId];
    const x = sedesById[t.sedeId];
    cuerpo = (
      <div className={`${s.card} ${s.confirmCard}`}>
        <span className={s.confirmIcon}>
          <Icon name="check" size={34} strokeWidth={2.6} />
        </span>
        <h2>{resultado.estado === 'pendiente' ? '¡Recibimos tu solicitud!' : '¡Listo, tu turno está reservado!'}</h2>
        <p className={s.muted}>
          {resultado.estado === 'pendiente'
            ? 'La clínica va a confirmarlo en breve. Te avisamos por email y WhatsApp (simulado).'
            : `Te enviamos la confirmación a ${datos.email} (simulado).`}
        </p>
        <div className={s.confirmTicket}>
          <div className={s.ticketDate}>
            <span>{DIAS_CORTOS[weekday(t.fecha)]}</span>
            <strong>{fromISO(t.fecha).getDate()}</strong>
            <span>{MESES[fromISO(t.fecha).getMonth()].slice(0, 3)}</span>
          </div>
          <dl>
            <div>
              <dt>Cuándo</dt>
              <dd>
                {capitalizar(fechaLarga(t.fecha))}, {t.hora} h
              </dd>
            </div>
            <div>
              <dt>Con</dt>
              <dd>
                {p.nombre} · {especialidadesById[p.especialidadId].nombre}
              </dd>
            </div>
            <div>
              <dt>Dónde</dt>
              <dd>
                {x.nombre} — {x.direccion} · {t.consultorio}
              </dd>
            </div>
            <div>
              <dt>Código</dt>
              <dd className={s.mono}>{resultado.codigo}</dd>
            </div>
          </dl>
        </div>
        <p className={s.fieldHint}>Podés cancelar sin cargo hasta {reglas.cancelacionHoras} h antes del turno.</p>
        <div className={s.confirmActions}>
          <Btn
            variant="soft"
            icon="calendarioMas"
            onClick={() => toast({ titulo: 'Agregar al calendario (simulado)', texto: 'En la versión real se descarga el evento o se abre tu calendario.', tipo: 'info' })}
          >
            Agregar al calendario
          </Btn>
          <Btn icon="volver" onClick={reiniciar}>
            Volver al inicio
          </Btn>
        </div>
        <button type="button" className={s.linkBtn} onClick={() => navigate(`${BASE}/turnos?fecha=${t.fecha}`)}>
          Ver este turno en el panel interno de la clínica →
        </button>
      </div>
    );
  } else {
    cuerpo = (
      <div className={s.bookingLayout}>
        <div className={s.card}>
          {paso === 1 && (
            <>
              <h2 className={s.stepTitle}>¿Con quién querés atenderte?</h2>
              <Segmentado
                etiqueta="Buscar por"
                valor={modo}
                onChange={setModo}
                opciones={[
                  { value: 'especialidad', label: 'Por especialidad' },
                  { value: 'profesional', label: 'Por profesional' },
                ]}
              />
              {modo === 'especialidad' ? (
                <div className={s.choiceGrid}>
                  {ESPECIALIDADES.filter(e => activos.some(p => p.especialidadId === e.id)).map(e => {
                    const n = activos.filter(p => p.especialidadId === e.id).length;
                    return (
                      <button key={e.id} type="button" className={`${s.choice} ${especialidadId === e.id && !profElegido ? s.choiceActive : ''}`} onClick={() => elegirEspecialidad(e.id)}>
                        <span className={s.choiceIcon}>
                          <Icon name="profesionales" size={20} />
                        </span>
                        <strong>{e.nombre}</strong>
                        <small>{n === 1 ? '1 profesional' : `${n} profesionales`}</small>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className={s.choiceGrid}>
                  {activos.map(p => (
                    <button key={p.id} type="button" className={`${s.choice} ${s.choiceRow} ${profElegido === p.id ? s.choiceActive : ''}`} onClick={() => elegirProfesional(p)}>
                      <Avatar nombre={p.nombre} size={42} />
                      <span>
                        <strong>{p.nombre}</strong>
                        <small>{especialidadesById[p.especialidadId].nombre}</small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {paso === 2 && (
            <>
              <h2 className={s.stepTitle}>Elegí la sede</h2>
              <div className={s.choiceGrid}>
                {sedesPosibles.map(x => (
                  <button
                    key={x.id}
                    type="button"
                    className={`${s.choice} ${s.choiceSede} ${sedeId === x.id ? s.choiceActive : ''}`}
                    onClick={() => {
                      setSedeId(x.id);
                      setFecha('');
                      setSlot(null);
                      ir(3);
                    }}
                  >
                    <span className={s.choiceIcon}>
                      <Icon name="pin" size={20} />
                    </span>
                    <strong>
                      {x.nombre} · {x.barrio}
                    </strong>
                    <small>{x.direccion}</small>
                    <small>{x.horario}</small>
                  </button>
                ))}
              </div>
            </>
          )}

          {paso === 3 && (
            <>
              <h2 className={s.stepTitle}>Disponibilidad de las próximas dos semanas</h2>
              <p className={s.muted}>Elegí un día con horarios libres.</p>
              <div className={s.dayGrid}>
                {dias.map(d => {
                  const f = fromISO(d.fecha);
                  return (
                    <button
                      key={d.fecha}
                      type="button"
                      className={`${s.dayCard} ${fecha === d.fecha ? s.dayActive : ''}`}
                      disabled={!d.libres}
                      onClick={() => {
                        setFecha(d.fecha);
                        setSlot(null);
                        ir(4);
                      }}
                      aria-label={`${fechaLarga(d.fecha)}: ${d.libres ? `${d.libres} horarios libres` : 'sin disponibilidad'}`}
                    >
                      <span>{d.fecha === todayISO() ? 'Hoy' : DIAS_CORTOS[f.getDay()]}</span>
                      <strong>{f.getDate()}</strong>
                      <small>{MESES[f.getMonth()].slice(0, 3)}</small>
                      <em>{d.libres ? `${d.libres} libres` : 'Sin turnos'}</em>
                    </button>
                  );
                })}
              </div>
              {dias.every(d => !d.libres) && <p className={s.helperBox}>No hay disponibilidad en esta sede en las próximas dos semanas. Probá con otra sede.</p>}
            </>
          )}

          {paso === 4 && (
            <>
              <h2 className={s.stepTitle}>{capitalizar(fechaLarga(fecha))}: elegí un horario</h2>
              {libresDe(fecha).map(({ p, slots }) => (
                <div key={p.id} className={s.slotProf}>
                  <div className={s.slotProfHead}>
                    <Avatar nombre={p.nombre} size={34} />
                    <span>
                      <strong>{p.nombre}</strong>
                      <small>
                        {especialidadesById[p.especialidadId].nombre} · {p.consultorios[sedeId]}
                      </small>
                    </span>
                  </div>
                  <SelectorHorarios
                    libres={slots}
                    valor={slot && slot.profesionalId === p.id ? slot.hora : ''}
                    onChange={h => setSlot({ hora: h, profesionalId: p.id })}
                  />
                </div>
              ))}
              {libresDe(fecha).length === 0 && <p className={s.helperBox}>Ese día ya no tiene horarios libres. Volvé y elegí otro.</p>}
            </>
          )}

          {paso === 5 && (
            <>
              <h2 className={s.stepTitle}>Tus datos de contacto</h2>
              <p className={s.muted}>Usá datos ficticios: es una demo.</p>
              <div className={s.formGrid}>
                <div className={s.span2}>
                  <Field label="Nombre y apellido" htmlFor="rp-nombre" error={errores.nombre}>
                    <input id="rp-nombre" autoComplete="off" value={datos.nombre} onChange={e => setDatos({ ...datos, nombre: e.target.value })} placeholder="Ej.: Laura Benítez" />
                  </Field>
                </div>
                <Field label="Email" htmlFor="rp-email" error={errores.email}>
                  <input id="rp-email" type="email" autoComplete="off" value={datos.email} onChange={e => setDatos({ ...datos, email: e.target.value })} placeholder="nombre@ejemplo.com" />
                </Field>
                <Field label="Teléfono" htmlFor="rp-tel" error={errores.telefono}>
                  <input id="rp-tel" type="tel" autoComplete="off" value={datos.telefono} onChange={e => setDatos({ ...datos, telefono: e.target.value })} placeholder="+54 11 5555-0000" />
                </Field>
              </div>
              <label className={s.checkRow}>
                <input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} />
                Quiero recibir recordatorios por email y WhatsApp (simulado)
              </label>
              <button
                type="button"
                className={s.linkBtn}
                onClick={() => setDatos({ nombre: 'Laura Benítez', email: 'laura.benitez@example.com', telefono: '+54 11 5555-0777' })}
              >
                Completar con datos de ejemplo
              </button>
            </>
          )}

          {paso === 6 && prof && (
            <>
              <h2 className={s.stepTitle}>Revisá y confirmá tu turno</h2>
              <dl className={s.dl}>
                <div>
                  <dt>Profesional</dt>
                  <dd>
                    {prof.nombre} · {especialidadesById[prof.especialidadId].nombre}
                  </dd>
                </div>
                <div>
                  <dt>Día y horario</dt>
                  <dd>
                    {capitalizar(fechaLarga(fecha))}, {slot.hora} h
                  </dd>
                </div>
                <div>
                  <dt>Sede</dt>
                  <dd>
                    {sede.nombre} — {sede.direccion}
                  </dd>
                </div>
                <div>
                  <dt>Consultorio</dt>
                  <dd>{prof.consultorios[sedeId]}</dd>
                </div>
                <div>
                  <dt>Paciente</dt>
                  <dd>{datos.nombre}</dd>
                </div>
                <div>
                  <dt>Contacto</dt>
                  <dd>
                    {datos.email} · {datos.telefono}
                  </dd>
                </div>
              </dl>
              <p className={s.helperBox}>
                <Icon name="info" size={16} /> Podés cancelar sin cargo hasta {reglas.cancelacionHoras} h antes.
                {reglas.requiereConfirmacion && ' La clínica confirmará tu turno.'}
              </p>
            </>
          )}

          {paso > 1 && (
            <div className={s.stepNav}>
              <Btn variant="ghost" icon="izq" onClick={() => ir(paso - 1)} disabled={confirmando}>
                Volver
              </Btn>
              {paso === 4 && (
                <Btn onClick={() => ir(5)} disabled={!slot}>
                  Continuar
                </Btn>
              )}
              {paso === 5 && <Btn onClick={validarDatos}>Revisar turno</Btn>}
              {paso === 6 && (
                <Btn icon="check" onClick={confirmar} loading={confirmando}>
                  {confirmando ? 'Reservando…' : 'Confirmar turno'}
                </Btn>
              )}
            </div>
          )}
        </div>
        {resumen}
      </div>
    );
  }

  return (
    <div className={s.public}>
      <header className={s.publicHeader}>
        <div className={s.publicBrand}>
          <Logo compacto />
          <div>
            <strong>{clinica.nombre}</strong>
            <small>Reservá tu turno online · con TurnoHub</small>
          </div>
        </div>
        <span className={s.demoPill}>
          <Icon name="chispa" size={14} /> Demo · Datos ficticios
        </span>
        <Btn variant="soft" icon="volver" onClick={() => navigate(BASE)}>
          <span className={s.hideSm}>Volver al panel interno</span>
          <span className={s.onlySm}>Panel</span>
        </Btn>
      </header>

      <p className={s.demoStripMobile}>
        <Icon name="chispa" size={13} /> Demo · Datos ficticios
      </p>
      <main className={s.publicMain}>
        {paso <= 6 && reglas.reservaOnline && (
          <>
            <div className={s.publicIntro}>
              <h1>Reservá tu turno</h1>
              <p>Sin registrarte y en menos de un minuto.</p>
            </div>
            <ol className={s.stepper} aria-label="Pasos de la reserva">
              {PASOS.map((label, i) => {
                const n = i + 1;
                const estado = n < paso ? 'done' : n === paso ? 'current' : 'todo';
                return (
                  <li key={label} className={s['step_' + estado]} aria-current={estado === 'current' ? 'step' : undefined}>
                    <span className={s.stepDot}>{estado === 'done' ? <Icon name="check" size={13} strokeWidth={3} /> : n}</span>
                    <span className={s.stepLabel}>{label}</span>
                  </li>
                );
              })}
            </ol>
          </>
        )}
        {cuerpo}
      </main>
      <footer className={s.publicFoot}>
        {clinica.nombre} · {clinica.telefono} · Demo de TurnoHub Clínicas con datos ficticios
      </footer>
    </div>
  );
}
