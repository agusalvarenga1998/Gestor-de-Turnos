import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import s from '../clinicas.module.css';
import { ESPECIALIDADES } from '../seed';
import { ESTADOS, especialidadesById, serviciosById, useDemo } from '../store';
import { Avatar, Btn, EstadoBadge, Icon, Vacio } from '../ui';
import { useUI } from '../uiContext';
import { addDays, fechaMini, normalizar, plural, todayISO } from '../utils';

const PAGINA = 40;

export default function Turnos() {
  const { state, pacientesById, profesionalesById, sedesById } = useDemo();
  const { nuevoTurno, verTurno, reprogramar, cancelar } = useUI();
  const [params, setParams] = useSearchParams();

  const [q, setQ] = useState('');
  const [rango, setRango] = useState(params.get('fecha') ? 'dia' : 'dia');
  const [fecha, setFecha] = useState(params.get('fecha') || todayISO());
  const [sede, setSede] = useState(state.sedeActiva);
  const [esp, setEsp] = useState('todas');
  const [estado, setEstado] = useState(params.get('estado') || 'todos');
  const [limite, setLimite] = useState(PAGINA);

  // La sede global del panel también filtra el listado
  useEffect(() => setSede(state.sedeActiva), [state.sedeActiva]);
  useEffect(() => setLimite(PAGINA), [q, rango, fecha, sede, esp, estado]);
  useEffect(() => {
    if (params.get('fecha') || params.get('estado')) setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtrados = useMemo(() => {
    const n = normalizar(q.trim());
    const hoy = todayISO();
    return state.turnos
      .filter(t => {
        if (rango === 'dia' && t.fecha !== fecha) return false;
        if (rango === 'semana' && (t.fecha < hoy || t.fecha > addDays(hoy, 6))) return false;
        if (rango === 'proximos' && t.fecha < hoy) return false;
        if (rango === 'pasados' && t.fecha >= hoy) return false;
        if (sede !== 'todas' && t.sedeId !== sede) return false;
        if (estado !== 'todos' && t.estado !== estado) return false;
        const prof = profesionalesById[t.profesionalId];
        if (esp !== 'todas' && prof.especialidadId !== esp) return false;
        if (n) {
          const pac = pacientesById[t.pacienteId];
          if (!normalizar(pac.nombre).includes(n) && !normalizar(prof.nombre).includes(n)) return false;
        }
        return true;
      })
      .sort((a, b) => (rango === 'pasados' ? -1 : 1) * (a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora)));
  }, [state.turnos, q, rango, fecha, sede, esp, estado, pacientesById, profesionalesById]);

  const hayFiltros = q || rango !== 'dia' || fecha !== todayISO() || sede !== 'todas' || esp !== 'todas' || estado !== 'todos';
  const limpiar = () => {
    setQ('');
    setRango('dia');
    setFecha(todayISO());
    setSede('todas');
    setEsp('todas');
    setEstado('todos');
  };

  const conteo = estadoId => filtrados.filter(t => t.estado === estadoId).length;

  return (
    <>
      <div className={s.pageHead}>
        <div>
          <h2>Turnos</h2>
          <p className={s.muted}>Buscá, filtrá y gestioná los turnos de todas las sedes.</p>
        </div>
        <div className={s.pageActions}>
          <Btn icon="mas" onClick={() => nuevoTurno({ fecha: rango === 'dia' ? fecha : todayISO(), sedeId: sede })}>
            Nuevo turno
          </Btn>
        </div>
      </div>

      <section className={`${s.card} ${s.filtersCard}`} aria-label="Filtros de turnos">
        <div className={s.filters}>
          <label className={`${s.inputIcon} ${s.filterSearch}`}>
            <Icon name="buscar" size={16} />
            <input type="search" placeholder="Paciente o profesional" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar por paciente o profesional" />
          </label>
          <label className={s.filterField}>
            <span>Fecha</span>
            <select value={rango} onChange={e => setRango(e.target.value)}>
              <option value="dia">Un día</option>
              <option value="semana">Próximos 7 días</option>
              <option value="proximos">Todos los próximos</option>
              <option value="pasados">Anteriores</option>
              <option value="todos">Todas las fechas</option>
            </select>
          </label>
          {rango === 'dia' && (
            <label className={s.filterField}>
              <span>Día</span>
              <input type="date" value={fecha} onChange={e => e.target.value && setFecha(e.target.value)} />
            </label>
          )}
          <label className={s.filterField}>
            <span>Sede</span>
            <select value={sede} onChange={e => setSede(e.target.value)}>
              <option value="todas">Todas</option>
              {state.sedes.map(x => (
                <option key={x.id} value={x.id}>
                  {x.barrio}
                </option>
              ))}
            </select>
          </label>
          <label className={s.filterField}>
            <span>Especialidad</span>
            <select value={esp} onChange={e => setEsp(e.target.value)}>
              <option value="todas">Todas</option>
              {ESPECIALIDADES.map(e => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className={s.filterField}>
            <span>Estado</span>
            <select value={estado} onChange={e => setEstado(e.target.value)}>
              <option value="todos">Todos</option>
              {Object.entries(ESTADOS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className={s.filterSummary}>
          <span>
            <strong>{filtrados.length}</strong> {filtrados.length === 1 ? 'turno' : 'turnos'}
            {filtrados.length > 0 && (
              <>
                {' '}
                · {plural(conteo('confirmado'), 'confirmado', 'confirmados')} · {plural(conteo('pendiente'), 'pendiente', 'pendientes')} · {plural(conteo('cancelado'), 'cancelado', 'cancelados')}
              </>
            )}
          </span>
          {hayFiltros && (
            <button type="button" className={s.linkBtn} onClick={limpiar}>
              Limpiar filtros
            </button>
          )}
        </div>
      </section>

      <section className={s.card}>
        {filtrados.length === 0 ? (
          <Vacio
            icon="filtro"
            titulo="No encontramos turnos con esos filtros"
            texto="Probá con otra fecha, otra sede o limpiá la búsqueda."
            accion={
              <div className={s.rowGap}>
                {hayFiltros && (
                  <Btn variant="soft" onClick={limpiar}>
                    Limpiar filtros
                  </Btn>
                )}
                <Btn icon="mas" onClick={() => nuevoTurno({ fecha: rango === 'dia' ? fecha : todayISO() })}>
                  Nuevo turno
                </Btn>
              </div>
            }
          />
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Hora</th>
                  <th scope="col">Paciente</th>
                  <th scope="col">Profesional</th>
                  <th scope="col">Servicio / especialidad</th>
                  <th scope="col">Sede</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className={s.thActions}>
                    <span className={s.srOnly}>Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtrados.slice(0, limite).map(t => {
                  const pac = pacientesById[t.pacienteId];
                  const prof = profesionalesById[t.profesionalId];
                  const editable = t.estado !== 'cancelado' && t.estado !== 'atendido';
                  return (
                    <tr key={t.id} className={t.estado === 'cancelado' ? s.rowCancelado : ''}>
                      <td data-label="Hora">
                        <strong className={s.mono}>{t.hora}</strong>
                        {rango !== 'dia' && <small className={s.cellSub}>{fechaMini(t.fecha)}</small>}
                      </td>
                      <td data-label="Paciente">
                        <span className={s.cellPerson}>
                          <Avatar nombre={pac.nombre} size={30} />
                          <button type="button" className={s.cellLink} onClick={() => verTurno(t.id)}>
                            {pac.nombre}
                          </button>
                        </span>
                      </td>
                      <td data-label="Profesional">{prof.nombre}</td>
                      <td data-label="Servicio">
                        {serviciosById[t.servicioId].nombre}
                        <small className={s.cellSub}>{especialidadesById[prof.especialidadId].nombre}</small>
                      </td>
                      <td data-label="Sede">
                        {sedesById[t.sedeId].barrio}
                        <small className={s.cellSub}>{t.consultorio}</small>
                      </td>
                      <td data-label="Estado">
                        <EstadoBadge estado={t.estado} />
                      </td>
                      <td className={s.tdActions}>
                        <button type="button" className={s.iconBtn} onClick={() => verTurno(t.id)} aria-label={`Ver detalle del turno de ${pac.nombre}`} title="Ver detalle">
                          <Icon name="ojo" size={17} />
                        </button>
                        <button
                          type="button"
                          className={s.iconBtn}
                          onClick={() => reprogramar(t.id)}
                          disabled={!editable}
                          aria-label={`Reprogramar turno de ${pac.nombre}`}
                          title="Reprogramar"
                        >
                          <Icon name="calendarioMas" size={17} />
                        </button>
                        <button
                          type="button"
                          className={`${s.iconBtn} ${s.iconBtnDanger}`}
                          onClick={() => cancelar(t.id)}
                          disabled={!editable}
                          aria-label={`Cancelar turno de ${pac.nombre}`}
                          title="Cancelar"
                        >
                          <Icon name="prohibido" size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {filtrados.length > limite && (
          <div className={s.moreRow}>
            <Btn variant="soft" onClick={() => setLimite(l => l + PAGINA)}>
              Mostrar más ({filtrados.length - limite} restantes)
            </Btn>
          </div>
        )}
      </section>
    </>
  );
}
