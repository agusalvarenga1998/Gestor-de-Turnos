import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import s from '../clinicas.module.css';
import { SLOT_MIN } from '../seed';
import { especialidadesById, horariosDelDia, useDemo } from '../store';
import { Avatar, Btn, Icon, Segmentado, Vacio } from '../ui';
import { useUI } from '../uiContext';
import { addDays, capitalizar, DIAS_CORTOS, fechaLarga, fromISO, hhmm, MESES, minutos, startOfWeek, todayISO, weekday } from '../utils';
import { SelectorFecha } from './Resumen';

function rangoHorario(listas) {
  const horas = listas.flat().map(h => minutos(h.hora));
  if (!horas.length) return [];
  const desde = Math.min(...horas);
  const hasta = Math.max(...horas);
  const out = [];
  for (let m = desde; m <= hasta; m += SLOT_MIN) out.push(hhmm(m));
  return out;
}

function Celda({ slot, fecha, profId, pacientesById, onNuevo, onVer, mostrarProf }) {
  if (!slot) return <div className={`${s.cell} ${s.cellOff}`} aria-hidden="true" />;
  if (slot.estado === 'ocupado') {
    const pac = pacientesById[slot.turno.pacienteId];
    return (
      <button
        type="button"
        className={`${s.cell} ${s.cellBusy} ${slot.turno.estado === 'pendiente' ? s.cellPend : ''} ${slot.turno.estado === 'espera' ? s.cellWait : ''}`}
        onClick={() => onVer(slot.turno.id)}
        aria-label={`${slot.hora} ocupado: ${pac.nombre}. Ver detalle`}
      >
        <span className={s.cellTime}>{slot.hora}</span>
        <span className={s.cellName}>{pac.nombre}</span>
      </button>
    );
  }
  if (slot.estado === 'bloqueado') {
    return (
      <div className={`${s.cell} ${s.cellBlocked}`} title={slot.motivo} aria-label={`${slot.hora} bloqueado: ${slot.motivo}`}>
        <span className={s.cellTime}>{slot.hora}</span>
        <span className={s.cellName}>{slot.motivo}</span>
      </div>
    );
  }
  if (slot.estado === 'pasado') {
    return (
      <div className={`${s.cell} ${s.cellPast}`} aria-label={`${slot.hora} horario pasado`}>
        <span className={s.cellTime}>{slot.hora}</span>
      </div>
    );
  }
  return (
    <button
      type="button"
      className={`${s.cell} ${s.cellFree}`}
      onClick={() => onNuevo({ profesionalId: profId, sedeId: slot.sedeId, fecha, hora: slot.hora })}
      aria-label={`${slot.hora} libre. Crear turno${mostrarProf ? ` con ${mostrarProf}` : ''}`}
    >
      <span className={s.cellTime}>{slot.hora}</span>
      <span className={s.cellFreeLabel}>
        <Icon name="mas" size={13} /> Libre
      </span>
    </button>
  );
}

function Leyenda() {
  return (
    <ul className={s.legend} aria-label="Referencias">
      <li>
        <span className={`${s.legendSwatch} ${s.cellFree}`} /> Disponible
      </li>
      <li>
        <span className={`${s.legendSwatch} ${s.cellBusy}`} /> Confirmado
      </li>
      <li>
        <span className={`${s.legendSwatch} ${s.cellBusy} ${s.cellPend}`} /> Pendiente
      </li>
      <li>
        <span className={`${s.legendSwatch} ${s.cellBusy} ${s.cellWait}`} /> En espera
      </li>
      <li>
        <span className={`${s.legendSwatch} ${s.cellBlocked}`} /> Bloqueado
      </li>
      <li>
        <span className={`${s.legendSwatch} ${s.cellOff}`} /> Fuera de horario
      </li>
    </ul>
  );
}

const etiquetaSemana = lunes => {
  const a = fromISO(lunes);
  const b = fromISO(addDays(lunes, 5));
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} al ${b.getDate()} de ${MESES[b.getMonth()]}`
    : `${a.getDate()} de ${MESES[a.getMonth()]} al ${b.getDate()} de ${MESES[b.getMonth()]}`;
};

export default function Agenda() {
  const { state, pacientesById, profesionalesById, sedesById } = useDemo();
  const { nuevoTurno, verTurno } = useUI();
  const [params, setParams] = useSearchParams();
  const activos = state.profesionales.filter(p => p.estado === 'activo');

  const [profId, setProfId] = useState(params.get('profesional') || activos[0].id);
  const [sede, setSede] = useState(state.sedeActiva);
  const [vista, setVista] = useState(params.get('vista') === 'dia' ? 'dia' : 'semana');
  const [fecha, setFecha] = useState(params.get('fecha') || todayISO());

  useEffect(() => setSede(state.sedeActiva), [state.sedeActiva]);
  useEffect(() => {
    if ([...params.keys()].length) setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const prof = profesionalesById[profId] && profesionalesById[profId].estado === 'activo' ? profesionalesById[profId] : activos[0];
  const lunes = startOfWeek(fecha);
  const dias = [0, 1, 2, 3, 4, 5].map(i => addDays(lunes, i));

  const semana = useMemo(() => dias.map(d => horariosDelDia(state, prof.id, d, sede)), [state, prof.id, sede, lunes]); // eslint-disable-line react-hooks/exhaustive-deps
  const filasSemana = rangoHorario(semana);

  const profesDia = vista === 'dia' ? activos : [];
  const dia = useMemo(
    () => profesDia.map(p => ({ p, slots: horariosDelDia(state, p.id, fecha, sede) })).filter(x => x.slots.length),
    [state, fecha, sede, vista] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const filasDia = rangoHorario(dia.map(x => x.slots));

  const libresSemana = semana.flat().filter(h => h.estado === 'libre').length;
  const ocupadosSemana = semana.flat().filter(h => h.estado === 'ocupado').length;

  return (
    <>
      <div className={s.pageHead}>
        <div>
          <h2>Agenda</h2>
          <p className={s.muted}>Tocá un espacio libre para crear un turno en ese horario.</p>
        </div>
        <div className={s.pageActions}>
          <Segmentado
            etiqueta="Tipo de vista"
            valor={vista}
            onChange={setVista}
            opciones={[
              { value: 'semana', label: 'Semana', icon: 'columnas' },
              { value: 'dia', label: 'Día', icon: 'lista' },
            ]}
          />
          <Btn icon="mas" onClick={() => nuevoTurno({ profesionalId: vista === 'semana' ? prof.id : undefined, sedeId: sede, fecha })}>
            Nuevo turno
          </Btn>
        </div>
      </div>

      <section className={`${s.card} ${s.filtersCard}`}>
        <div className={s.filters}>
          {vista === 'semana' && (
            <label className={s.filterField}>
              <span>Profesional</span>
              <select value={prof.id} onChange={e => setProfId(e.target.value)}>
                {activos.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} — {especialidadesById[p.especialidadId].nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className={s.filterField}>
            <span>Sede</span>
            <select value={sede} onChange={e => setSede(e.target.value)}>
              <option value="todas">Todas</option>
              {state.sedes.map(x => (
                <option key={x.id} value={x.id}>
                  {x.nombre} — {x.barrio}
                </option>
              ))}
            </select>
          </label>
          <div className={s.filterNav}>
            {vista === 'semana' ? (
              <div className={s.dateNav}>
                <button type="button" className={s.iconBtn} onClick={() => setFecha(addDays(lunes, -7))} aria-label="Semana anterior">
                  <Icon name="izq" />
                </button>
                <span className={s.dateLabel}>
                  <Icon name="agenda" size={16} /> Semana del {etiquetaSemana(lunes)}
                </span>
                <button type="button" className={s.iconBtn} onClick={() => setFecha(addDays(lunes, 7))} aria-label="Semana siguiente">
                  <Icon name="der" />
                </button>
                <Btn variant="ghost" size="sm" onClick={() => setFecha(todayISO())} disabled={startOfWeek(todayISO()) === lunes}>
                  Esta semana
                </Btn>
              </div>
            ) : (
              <SelectorFecha fecha={fecha} onChange={setFecha} id="agenda-dia" />
            )}
          </div>
        </div>
      </section>

      <section className={s.card}>
        {vista === 'semana' ? (
          <>
            <div className={s.agendaHead}>
              <div className={s.agendaProf}>
                <Avatar nombre={prof.nombre} size={40} />
                <div>
                  <strong>{prof.nombre}</strong>
                  <small>
                    {especialidadesById[prof.especialidadId].nombre} · {prof.sedes.map(x => sedesById[x].barrio).join(' y ')}
                  </small>
                </div>
              </div>
              <p className={s.muted}>
                {ocupadosSemana} turnos · {libresSemana} espacios libres esta semana
              </p>
            </div>
            {filasSemana.length === 0 ? (
              <Vacio
                icon="agenda"
                titulo="Sin horarios de atención en esta selección"
                texto={`${prof.nombre} no atiende en ${sede === 'todas' ? 'ninguna sede' : sedesById[sede].barrio} esta semana. Probá con otra sede.`}
                accion={
                  sede !== 'todas' && (
                    <Btn variant="soft" onClick={() => setSede('todas')}>
                      Ver todas las sedes
                    </Btn>
                  )
                }
              />
            ) : (
              <div className={s.gridScroll}>
                <div className={s.weekGrid} style={{ gridTemplateColumns: `64px repeat(6, minmax(118px, 1fr))` }} role="group" aria-label={`Agenda semanal de ${prof.nombre}`}>
                  <div className={s.gridCorner} />
                  {dias.map(d => (
                    <div key={d} className={`${s.gridDay} ${d === todayISO() ? s.gridToday : ''}`}>
                      <span>{DIAS_CORTOS[weekday(d)]}</span>
                      <strong>{fromISO(d).getDate()}</strong>
                    </div>
                  ))}
                  {filasSemana.map(hora => (
                    <React.Fragment key={hora}>
                      <div className={s.gridHour}>{hora.endsWith(':00') ? hora : ''}</div>
                      {dias.map((d, i) => (
                        <Celda
                          key={d + hora}
                          slot={semana[i].find(h => h.hora === hora)}
                          fecha={d}
                          profId={prof.id}
                          pacientesById={pacientesById}
                          onNuevo={nuevoTurno}
                          onVer={verTurno}
                        />
                      ))}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <div className={s.agendaHead}>
              <strong>{capitalizar(fechaLarga(fecha))}</strong>
              <p className={s.muted}>{dia.length} profesionales atienden este día</p>
            </div>
            {dia.length === 0 ? (
              <Vacio
                icon="agenda"
                titulo="Nadie atiende este día"
                texto="Elegí otro día o cambiá la sede."
                accion={
                  <Btn variant="soft" onClick={() => setFecha(addDays(fecha, 1))}>
                    Ver día siguiente
                  </Btn>
                }
              />
            ) : (
              <div className={s.gridScroll}>
                <div className={s.weekGrid} style={{ gridTemplateColumns: `64px repeat(${dia.length}, minmax(150px, 1fr))` }} role="group" aria-label="Agenda diaria por profesional">
                  <div className={s.gridCorner} />
                  {dia.map(({ p }) => (
                    <div key={p.id} className={s.gridDay}>
                      <button type="button" className={s.gridProfBtn} onClick={() => {
                        setProfId(p.id);
                        setVista('semana');
                      }} title="Ver semana de este profesional">
                        <Avatar nombre={p.nombre} size={26} />
                        <span>
                          <strong>{p.nombre.replace(/^(Dra?\.|Lic\.)\s/, '')}</strong>
                          <small>{especialidadesById[p.especialidadId].nombre}</small>
                        </span>
                      </button>
                    </div>
                  ))}
                  {filasDia.map(hora => (
                    <React.Fragment key={hora}>
                      <div className={s.gridHour}>{hora.endsWith(':00') ? hora : ''}</div>
                      {dia.map(({ p, slots }) => (
                        <Celda
                          key={p.id + hora}
                          slot={slots.find(h => h.hora === hora)}
                          fecha={fecha}
                          profId={p.id}
                          pacientesById={pacientesById}
                          onNuevo={nuevoTurno}
                          onVer={verTurno}
                          mostrarProf={p.nombre}
                        />
                      ))}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        <Leyenda />
      </section>
    </>
  );
}
