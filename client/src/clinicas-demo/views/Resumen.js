import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import s from '../clinicas.module.css';
import { bloquesDelDia } from '../seed';
import { especialidadesById, horariosDelDia, serviciosById, useDemo } from '../store';
import { Avatar, Btn, EstadoBadge, Icon, Segmentado, Vacio } from '../ui';
import { BASE, useUI } from '../uiContext';
import { addDays, capitalizar, fechaLarga, fechaRelativa, todayISO, weekday, yaPaso } from '../utils';

export function SelectorFecha({ fecha, onChange, id = 'fecha-dia' }) {
  return (
    <div className={s.dateNav}>
      <button type="button" className={s.iconBtn} onClick={() => onChange(addDays(fecha, -1))} aria-label="Día anterior">
        <Icon name="izq" />
      </button>
      <label className={s.dateLabel} htmlFor={id}>
        <Icon name="agenda" size={16} />
        <span>{capitalizar(fechaLarga(fecha))}</span>
        <input id={id} type="date" value={fecha} onChange={e => e.target.value && onChange(e.target.value)} aria-label="Elegir fecha" />
      </label>
      <button type="button" className={s.iconBtn} onClick={() => onChange(addDays(fecha, 1))} aria-label="Día siguiente">
        <Icon name="der" />
      </button>
      <Btn variant="ghost" size="sm" onClick={() => onChange(todayISO())} disabled={fecha === todayISO()}>
        Hoy
      </Btn>
    </div>
  );
}

export default function Resumen() {
  const { state, pacientesById, profesionalesById, sedesById } = useDemo();
  const { nuevoTurno, verTurno, invitarProfesional } = useUI();
  const navigate = useNavigate();
  const [fecha, setFecha] = useState(() => (weekday(todayISO()) === 0 ? addDays(todayISO(), 1) : todayISO()));
  const [filtro, setFiltro] = useState('todos');
  const sede = state.sedeActiva;

  const delDia = useMemo(
    () =>
      state.turnos
        .filter(t => t.fecha === fecha && (sede === 'todas' || t.sedeId === sede))
        .sort((a, b) => a.hora.localeCompare(b.hora) || a.profesionalId.localeCompare(b.profesionalId)),
    [state.turnos, fecha, sede]
  );

  const activos = delDia.filter(t => t.estado !== 'cancelado');
  const pendientes = delDia.filter(t => t.estado === 'pendiente');
  const cancelados = delDia.filter(t => t.estado === 'cancelado');
  const enEspera = delDia.filter(t => t.estado === 'espera');

  const profesHoy = state.profesionales
    .filter(p => p.estado === 'activo')
    .map(p => ({ p, bloques: bloquesDelDia(p, fecha, sede) }))
    .filter(x => x.bloques.length);
  const totalActivos = state.profesionales.filter(p => p.estado === 'activo').length;

  const huecos = useMemo(() => {
    const out = [];
    profesHoy.forEach(({ p }) => {
      horariosDelDia(state, p.id, fecha, sede)
        .filter(h => h.estado === 'libre')
        .slice(0, 3)
        .forEach(h => out.push({ ...h, prof: p }));
    });
    return out.sort((a, b) => a.hora.localeCompare(b.hora)).slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, fecha, sede]);

  const lista = filtro === 'todos' ? delDia : delDia.filter(t => t.estado === filtro);
  const irTurnos = estado => navigate(`${BASE}/turnos?fecha=${fecha}${estado ? `&estado=${estado}` : ''}`);

  const kpis = [
    { label: 'Turnos del día', valor: activos.length, detalle: `${enEspera.length} en sala de espera`, icon: 'agenda', tono: 'teal', onClick: () => irTurnos('') },
    { label: 'Por confirmar', valor: pendientes.length, detalle: 'Esperan respuesta del paciente', icon: 'reloj', tono: 'amber', onClick: () => irTurnos('pendiente') },
    { label: 'Cancelaciones', valor: cancelados.length, detalle: 'Horarios liberados', icon: 'prohibido', tono: 'rose', onClick: () => irTurnos('cancelado') },
    { label: 'Profesionales activos', valor: `${profesHoy.length}/${totalActivos}`, detalle: 'Atienden este día', icon: 'profesionales', tono: 'slate', onClick: () => navigate(`${BASE}/profesionales`) },
  ];

  return (
    <>
      <div className={s.pageHead}>
        <div>
          <h2>Resumen del día</h2>
          <p className={s.muted}>
            {fechaRelativa(fecha) === 'Hoy' ? 'Hoy, ' : ''}
            {fechaLarga(fecha)} · {sede === 'todas' ? 'todas las sedes' : `${sedesById[sede].nombre} (${sedesById[sede].barrio})`}
          </p>
        </div>
        <div className={s.pageActions}>
          <Btn icon="mas" onClick={() => nuevoTurno({ fecha, sedeId: sede })}>
            Nuevo turno
          </Btn>
          <Btn variant="soft" icon="usuarioMas" onClick={invitarProfesional}>
            Invitar profesional
          </Btn>
          <Btn variant="ghost" icon="agenda" onClick={() => navigate(`${BASE}/agenda`)}>
            Ver agenda
          </Btn>
        </div>
      </div>

      <div className={s.toolbar}>
        <SelectorFecha fecha={fecha} onChange={setFecha} />
      </div>

      <section className={s.kpis} aria-label="Indicadores del día">
        {kpis.map(k => (
          <button key={k.label} type="button" className={`${s.kpi} ${s['kpi_' + k.tono]}`} onClick={k.onClick}>
            <span className={s.kpiIcon}>
              <Icon name={k.icon} size={20} />
            </span>
            <span className={s.kpiLabel}>{k.label}</span>
            <strong className={s.kpiValor}>{k.valor}</strong>
            <span className={s.kpiDetalle}>{k.detalle}</span>
          </button>
        ))}
      </section>

      <div className={s.dashGrid}>
        <section className={s.card} aria-labelledby="agenda-hoy">
          <div className={s.cardHead}>
            <div>
              <h3 id="agenda-hoy">Agenda {fechaRelativa(fecha) === 'Hoy' ? 'de hoy' : 'del día'}</h3>
              <p className={s.muted}>{delDia.length} turnos en orden cronológico</p>
            </div>
            <Segmentado
              etiqueta="Filtrar agenda por estado"
              valor={filtro}
              onChange={setFiltro}
              opciones={[
                { value: 'todos', label: 'Todos' },
                { value: 'pendiente', label: `Pendientes (${pendientes.length})` },
                { value: 'espera', label: `En espera (${enEspera.length})` },
              ]}
            />
          </div>

          {lista.length === 0 ? (
            <Vacio
              icon="agenda"
              titulo={delDia.length ? 'No hay turnos con ese estado' : 'Sin turnos para este día'}
              texto={profesHoy.length ? 'Podés cargar uno nuevo desde acá.' : 'Ningún profesional atiende este día en la sede elegida.'}
              accion={
                profesHoy.length ? (
                  <Btn icon="mas" onClick={() => nuevoTurno({ fecha, sedeId: sede })}>
                    Nuevo turno
                  </Btn>
                ) : (
                  <Btn variant="soft" onClick={() => setFecha(addDays(fecha, 1))}>
                    Ver día siguiente
                  </Btn>
                )
              }
            />
          ) : (
            <ol className={s.timeline}>
              {lista.map(t => {
                const pac = pacientesById[t.pacienteId];
                const prof = profesionalesById[t.profesionalId];
                const pasado = yaPaso(t.fecha, t.hora) && t.estado !== 'espera';
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      className={`${s.timelineRow} ${t.estado === 'cancelado' ? s.rowCancelado : ''} ${pasado ? s.rowPasado : ''}`}
                      onClick={() => verTurno(t.id)}
                    >
                      <span className={s.tlHora}>{t.hora}</span>
                      <span className={s.tlPaciente}>
                        <Avatar nombre={pac.nombre} size={34} />
                        <span>
                          <strong>{pac.nombre}</strong>
                          <small>{serviciosById[t.servicioId].nombre}</small>
                        </span>
                      </span>
                      <span className={s.tlProf}>
                        <strong>{prof.nombre}</strong>
                        <small>{especialidadesById[prof.especialidadId].nombre}</small>
                      </span>
                      <span className={s.tlSede}>
                        <Icon name="puerta" size={14} />
                        <span>
                          {sedesById[t.sedeId].barrio} · {t.consultorio}
                        </span>
                      </span>
                      <EstadoBadge estado={t.estado} />
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className={s.sideCol}>
          <section className={s.card} aria-labelledby="profes-hoy">
            <div className={s.cardHead}>
              <h3 id="profes-hoy">Profesionales que atienden</h3>
              <button type="button" className={s.linkBtn} onClick={() => navigate(`${BASE}/profesionales`)}>
                Ver todos
              </button>
            </div>
            {profesHoy.length === 0 && <p className={s.muted}>Nadie atiende este día en la sede elegida.</p>}
            <ul className={s.profList}>
              {profesHoy.map(({ p, bloques }) => {
                const slots = horariosDelDia(state, p.id, fecha, sede).filter(h => h.estado !== 'bloqueado');
                const ocupados = slots.filter(h => h.estado === 'ocupado').length;
                const pct = slots.length ? Math.round((ocupados / slots.length) * 100) : 0;
                return (
                  <li key={p.id}>
                    <button type="button" className={s.profRow} onClick={() => navigate(`${BASE}/agenda?profesional=${p.id}&vista=dia&fecha=${fecha}`)}>
                      <Avatar nombre={p.nombre} size={36} />
                      <span className={s.profRowText}>
                        <strong>{p.nombre}</strong>
                        <small>
                          {especialidadesById[p.especialidadId].nombre} · {bloques.map(b => `${b.desde}–${b.hasta}`).join(', ')} · {sedesById[bloques[0].sedeId].barrio}
                        </small>
                        <span className={s.meter} aria-label={`Ocupación ${pct}%`}>
                          <span style={{ width: `${pct}%` }} />
                        </span>
                      </span>
                      <span className={s.profPct}>{pct}%</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={s.card} aria-labelledby="huecos">
            <div className={s.cardHead}>
              <h3 id="huecos">Próximos huecos disponibles</h3>
            </div>
            {huecos.length === 0 ? (
              <p className={s.muted}>No quedan horarios libres para este día.</p>
            ) : (
              <ul className={s.huecos}>
                {huecos.map(h => (
                  <li key={h.prof.id + h.hora}>
                    <span className={s.huecoHora}>{h.hora}</span>
                    <span className={s.huecoText}>
                      <strong>{h.prof.nombre}</strong>
                      <small>
                        {especialidadesById[h.prof.especialidadId].nombre} · {sedesById[h.sedeId].barrio}
                      </small>
                    </span>
                    <Btn variant="soft" size="sm" onClick={() => nuevoTurno({ profesionalId: h.prof.id, sedeId: h.sedeId, fecha, hora: h.hora })}>
                      Reservar
                    </Btn>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
