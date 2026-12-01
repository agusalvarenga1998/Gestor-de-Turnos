import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import s from '../clinicas.module.css';
import { especialidadesById, serviciosById, useDemo } from '../store';
import { Avatar, Btn, Chip, EstadoBadge, Icon, Modal, Segmentado, Vacio } from '../ui';
import { useUI } from '../uiContext';
import { addDays, enmascararEmail, enmascararTelefono, fechaCorta, fechaRelativa, normalizar, todayISO } from '../utils';

function FichaPaciente({ pac, turnos, onClose }) {
  const { profesionalesById, sedesById } = useDemo();
  const { nuevoTurno, verTurno } = useUI();
  const [tab, setTab] = useState('proximos');
  const hoy = todayISO();
  const proximos = turnos.filter(t => t.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora));
  const pasados = turnos.filter(t => t.fecha < hoy).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.hora.localeCompare(a.hora));
  const lista = tab === 'proximos' ? proximos : pasados;
  const cancelados = turnos.filter(t => t.estado === 'cancelado').length;
  const atendidos = turnos.filter(t => t.estado === 'atendido').length;

  return (
    <Modal titulo={pac.nombre} subtitulo={`Paciente desde ${fechaCorta(pac.alta)}`} onClose={onClose} lateral>
      <div className={s.profileTop}>
        <Avatar nombre={pac.nombre} size={60} />
        <ul className={s.contactList}>
          <li>
            <Icon name="mail" size={16} /> {enmascararEmail(pac.email)}
          </li>
          <li>
            <Icon name="telefono" size={16} /> {enmascararTelefono(pac.telefono)}
          </li>
          <li>
            <Icon name="pin" size={16} /> Sede habitual: {sedesById[pac.sedePreferida] ? sedesById[pac.sedePreferida].barrio : '—'}
          </li>
        </ul>
      </div>

      <div className={s.statRow}>
        <div>
          <strong>{turnos.length}</strong>
          <span>turnos en total</span>
        </div>
        <div>
          <strong>{atendidos}</strong>
          <span>atendidos</span>
        </div>
        <div>
          <strong>{cancelados}</strong>
          <span>cancelados</span>
        </div>
      </div>

      <div className={s.drawerSection}>
        <div className={s.cardHead}>
          <h4>Historial de turnos en esta clínica</h4>
          <Segmentado
            etiqueta="Historial"
            valor={tab}
            onChange={setTab}
            opciones={[
              { value: 'proximos', label: `Próximos (${proximos.length})` },
              { value: 'pasados', label: `Anteriores (${pasados.length})` },
            ]}
          />
        </div>
        {lista.length === 0 ? (
          <p className={s.muted}>{tab === 'proximos' ? 'No tiene turnos próximos.' : 'Todavía no tiene turnos anteriores.'}</p>
        ) : (
          <ul className={s.histList}>
            {lista.map(t => {
              const prof = profesionalesById[t.profesionalId];
              return (
                <li key={t.id}>
                  <button type="button" className={s.histRow} onClick={() => verTurno(t.id)}>
                    <span>
                      <strong>
                        {fechaRelativa(t.fecha)} · {t.hora} h
                      </strong>
                      <small>
                        {prof.nombre} · {serviciosById[t.servicioId].nombre} · {sedesById[t.sedeId].barrio}
                      </small>
                    </span>
                    <EstadoBadge estado={t.estado} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className={s.privacyNote}>
          <Icon name="candado" size={14} /> Esta vista muestra solo datos administrativos de turnos. No incluye historia clínica, diagnósticos ni notas médicas.
        </p>
      </div>

      <div className={s.drawerActions}>
        <Btn icon="mas" onClick={() => nuevoTurno({ pacienteId: pac.id })}>
          Nuevo turno para {pac.nombre.split(' ')[0]}
        </Btn>
      </div>
    </Modal>
  );
}

export default function Pacientes() {
  const { state, pacientesById, profesionalesById } = useDemo();
  const { nuevoPaciente } = useUI();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const hoy = todayISO();

  const porPaciente = useMemo(() => {
    const map = {};
    state.turnos.forEach(t => {
      (map[t.pacienteId] = map[t.pacienteId] || []).push(t);
    });
    return map;
  }, [state.turnos]);

  const filas = useMemo(() => {
    const n = normalizar(q.trim());
    return state.pacientes
      .map(p => {
        const ts = porPaciente[p.id] || [];
        const pasados = ts.filter(t => t.fecha < hoy && t.estado !== 'cancelado').sort((a, b) => b.fecha.localeCompare(a.fecha));
        const proximos = ts.filter(t => t.fecha >= hoy && t.estado !== 'cancelado').sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora));
        return { p, ultimo: pasados[0], proximo: proximos[0], cantProximos: proximos.length };
      })
      .filter(({ p, proximo }) => {
        if (n && !normalizar(p.nombre).includes(n) && !normalizar(p.email).includes(n) && !p.telefono.replace(/\D/g, '').includes(n.replace(/\D/g, '') || '§')) return false;
        if (filtro === 'conProximo' && !proximo) return false;
        if (filtro === 'sinProximo' && proximo) return false;
        if (filtro === 'nuevos' && p.alta < addDays(hoy, -30)) return false;
        return true;
      })
      .sort((a, b) => a.p.nombre.localeCompare(b.p.nombre));
  }, [state.pacientes, porPaciente, q, filtro, hoy]);

  const abiertoId = params.get('paciente');
  const abierto = abiertoId && pacientesById[abiertoId];

  return (
    <>
      <div className={s.pageHead}>
        <div>
          <h2>Pacientes</h2>
          <p className={s.muted}>{state.pacientes.length} pacientes registrados · los contactos se muestran parcialmente ocultos</p>
        </div>
        <div className={s.pageActions}>
          <Btn icon="usuarioMas" onClick={() => nuevoPaciente(p => setParams({ paciente: p.id }))}>
            Registrar paciente
          </Btn>
        </div>
      </div>

      <div className={s.toolbar}>
        <label className={`${s.inputIcon} ${s.filterSearch}`}>
          <Icon name="buscar" size={16} />
          <input type="search" placeholder="Buscar por nombre, email o teléfono" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar pacientes" />
        </label>
        <label className={s.filterField}>
          <span>Mostrar</span>
          <select value={filtro} onChange={e => setFiltro(e.target.value)}>
            <option value="todos">Todos</option>
            <option value="conProximo">Con turno próximo</option>
            <option value="sinProximo">Sin turno próximo</option>
            <option value="nuevos">Registrados en los últimos 30 días</option>
          </select>
        </label>
      </div>

      <section className={s.card}>
        {filas.length === 0 ? (
          <Vacio
            icon="pacientes"
            titulo="No encontramos pacientes"
            texto={q ? `No hay coincidencias para “${q}”.` : 'No hay pacientes con ese filtro.'}
            accion={
              <Btn icon="usuarioMas" onClick={() => nuevoPaciente(p => setParams({ paciente: p.id }))}>
                Registrar paciente
              </Btn>
            }
          />
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Paciente</th>
                  <th scope="col">Contacto</th>
                  <th scope="col">Último turno</th>
                  <th scope="col">Próximo turno</th>
                  <th scope="col" className={s.thActions}>
                    <span className={s.srOnly}>Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filas.map(({ p, ultimo, proximo, cantProximos }) => (
                  <tr key={p.id}>
                    <td data-label="Paciente">
                      <span className={s.cellPerson}>
                        <Avatar nombre={p.nombre} size={32} />
                        <button type="button" className={s.cellLink} onClick={() => setParams({ paciente: p.id })}>
                          {p.nombre}
                        </button>
                        {p.alta >= addDays(hoy, -30) && <Chip tono="teal">Nuevo</Chip>}
                      </span>
                    </td>
                    <td data-label="Contacto">
                      {enmascararEmail(p.email)}
                      <small className={s.cellSub}>{enmascararTelefono(p.telefono)}</small>
                    </td>
                    <td data-label="Último turno">
                      {ultimo ? (
                        <>
                          {fechaCorta(ultimo.fecha)}
                          <small className={s.cellSub}>{especialidadesById[profesionalesById[ultimo.profesionalId].especialidadId].nombre}</small>
                        </>
                      ) : (
                        <span className={s.muted}>—</span>
                      )}
                    </td>
                    <td data-label="Próximo turno">
                      {proximo ? (
                        <>
                          {fechaRelativa(proximo.fecha)}, {proximo.hora} h
                          <small className={s.cellSub}>
                            {profesionalesById[proximo.profesionalId].nombre}
                            {cantProximos > 1 ? ` · +${cantProximos - 1} más` : ''}
                          </small>
                        </>
                      ) : (
                        <span className={s.muted}>Sin turnos</span>
                      )}
                    </td>
                    <td className={s.tdActions}>
                      <Btn variant="ghost" size="sm" onClick={() => setParams({ paciente: p.id })}>
                        Ver historial
                      </Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {abierto && <FichaPaciente pac={abierto} turnos={porPaciente[abierto.id] || []} onClose={() => setParams({})} />}
    </>
  );
}
