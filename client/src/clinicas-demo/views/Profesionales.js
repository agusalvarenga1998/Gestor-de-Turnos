import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import s from '../clinicas.module.css';
import { especialidadesById, proximaDisponibilidad, serviciosById, useDemo } from '../store';
import { Avatar, Btn, Chip, EstadoBadge, Icon, Modal, Segmentado, Vacio } from '../ui';
import { BASE, useUI } from '../uiContext';
import { DIAS, capitalizar, enmascararTelefono, fechaLarga, fechaRelativa, normalizar, todayISO } from '../utils';

export const TIPO_AGENDA = {
  vinculada: { label: 'Cuenta TurnoHub vinculada', icon: 'link', tono: 'teal' },
  clinica: { label: 'Gestionada por la clínica', icon: 'sedes', tono: 'neutral' },
  pendiente: { label: 'Esperando vinculación', icon: 'reloj', tono: 'amber' },
};

const ESTADO_PROF = {
  activo: { label: 'Activo', tono: 'ok' },
  invitado: { label: 'Invitación enviada', tono: 'amber' },
};

function PerfilProfesional({ prof, onClose }) {
  const { state, dispatch, pacientesById, sedesById } = useDemo();
  const { toast, nuevoTurno, verTurno } = useUI();
  const navigate = useNavigate();
  const proximos = state.turnos
    .filter(t => t.profesionalId === prof.id && t.fecha >= todayISO() && t.estado !== 'cancelado')
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora))
    .slice(0, 5);
  const prox = prof.estado === 'activo' ? proximaDisponibilidad(state, prof.id) : null;
  const tipo = TIPO_AGENDA[prof.tipoAgenda];

  const simularAceptacion = () => {
    const sedeId = prof.sedes[0];
    dispatch({
      type: 'updateProfesional',
      id: prof.id,
      cambios: {
        estado: 'activo',
        tipoAgenda: 'vinculada',
        compartido: 'Lunes, miércoles y viernes de 9 a 13 h',
        telefono: prof.telefono || '+54 11 5555-0999',
        horario: [1, 3, 5].map(dia => ({ dia, sedeId, desde: '09:00', hasta: '13:00' })),
      },
    });
    dispatch({ type: 'notificar', notificacion: { texto: `${prof.nombre} aceptó la invitación y compartió su disponibilidad.`, tipo: 'profesional' } });
    toast({ titulo: 'Invitación aceptada (simulación)', texto: `${prof.nombre} ya aparece en la agenda con sus horarios compartidos.` });
  };

  return (
    <Modal titulo={prof.nombre} subtitulo={especialidadesById[prof.especialidadId].nombre} onClose={onClose} lateral>
      <div className={s.profileTop}>
        <Avatar nombre={prof.nombre} size={64} />
        <div className={s.rowWrap}>
          <Chip tono={ESTADO_PROF[prof.estado].tono}>{ESTADO_PROF[prof.estado].label}</Chip>
          <Chip tono={tipo.tono} icon={tipo.icon}>
            {tipo.label}
          </Chip>
        </div>
      </div>

      <div className={s.drawerSection}>
        <h4>Datos de contacto (ficticios)</h4>
        <ul className={s.contactList}>
          <li>
            <Icon name="mail" size={16} /> {prof.email}
          </li>
          <li>
            <Icon name="telefono" size={16} /> {prof.telefono ? enmascararTelefono(prof.telefono) : 'A completar por el profesional'}
          </li>
          <li>
            <Icon name="escudo" size={16} /> Matrícula: {prof.matricula}
          </li>
        </ul>
      </div>

      <div className={s.drawerSection}>
        <h4>Sedes y consultorios</h4>
        <div className={s.rowWrap}>
          {prof.sedes.map(x => (
            <Chip key={x} icon="pin">
              {sedesById[x].barrio} · {prof.consultorios[x]}
            </Chip>
          ))}
        </div>
      </div>

      <div className={s.drawerSection}>
        <h4>Disponibilidad compartida con la clínica</h4>
        <p className={s.muted}>
          {prof.tipoAgenda === 'vinculada'
            ? 'La define el profesional desde su propia cuenta de TurnoHub. La clínica solo ve y reserva estos horarios.'
            : prof.tipoAgenda === 'clinica'
            ? 'Recepción administra esta agenda directamente desde el panel de la clínica.'
            : 'Cuando acepte la invitación, va a elegir qué días y horarios comparte con la clínica.'}
        </p>
        {prof.horario.length > 0 ? (
          <table className={s.miniTable}>
            <tbody>
              {prof.horario.map((b, i) => (
                <tr key={i}>
                  <th scope="row">{capitalizar(DIAS[b.dia])}</th>
                  <td>
                    {b.desde} a {b.hasta} h
                  </td>
                  <td>{sedesById[b.sedeId].barrio}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={s.helperBox}>
            <Icon name="reloj" size={16} /> Todavía no compartió horarios.
          </p>
        )}
        {prox && (
          <p className={s.nextSlot}>
            <Icon name="calendarioMas" size={16} /> Próximo turno libre: <strong>{fechaRelativa(prox.fecha)}, {prox.hora} h</strong> en {sedesById[prox.sedeId].barrio}
          </p>
        )}
      </div>

      {prof.estado === 'activo' && (
        <div className={s.drawerSection}>
          <h4>Próximos turnos</h4>
          {proximos.length === 0 ? (
            <p className={s.muted}>Sin turnos próximos.</p>
          ) : (
            <ul className={s.histList}>
              {proximos.map(t => (
                <li key={t.id}>
                  <button type="button" className={s.histRow} onClick={() => verTurno(t.id)}>
                    <span>
                      <strong>
                        {fechaRelativa(t.fecha)} · {t.hora} h
                      </strong>
                      <small>
                        {pacientesById[t.pacienteId].nombre} · {serviciosById[t.servicioId].nombre}
                      </small>
                    </span>
                    <EstadoBadge estado={t.estado} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className={s.drawerActions}>
        {prof.estado === 'activo' ? (
          <>
            <Btn icon="agenda" onClick={() => navigate(`${BASE}/agenda?profesional=${prof.id}`)}>
              Ver agenda completa
            </Btn>
            <Btn variant="soft" icon="mas" onClick={() => nuevoTurno({ profesionalId: prof.id })}>
              Nuevo turno
            </Btn>
          </>
        ) : (
          <>
            <Btn icon="mail" onClick={() => toast({ titulo: 'Invitación reenviada', texto: `Se reenvió a ${prof.email} (simulado).` })}>
              Reenviar invitación
            </Btn>
            <Btn variant="soft" icon="check" onClick={simularAceptacion}>
              Simular que acepta
            </Btn>
          </>
        )}
      </div>
    </Modal>
  );
}

export default function Profesionales() {
  const { state, profesionalesById, sedesById } = useDemo();
  const { invitarProfesional } = useUI();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const abiertoId = params.get('profesional');
  const abierto = abiertoId && profesionalesById[abiertoId];

  const lista = useMemo(() => {
    const n = normalizar(q.trim());
    return state.profesionales.filter(
      p =>
        (filtro === 'todos' || p.estado === filtro) &&
        (state.sedeActiva === 'todas' || p.sedes.includes(state.sedeActiva)) &&
        (!n || normalizar(p.nombre).includes(n) || normalizar(especialidadesById[p.especialidadId].nombre).includes(n))
    );
  }, [state.profesionales, state.sedeActiva, q, filtro]);

  const invitados = state.profesionales.filter(p => p.estado === 'invitado').length;

  return (
    <>
      <div className={s.pageHead}>
        <div>
          <h2>Profesionales</h2>
          <p className={s.muted}>
            {state.profesionales.length - invitados} activos · {invitados} {invitados === 1 ? 'invitación pendiente' : 'invitaciones pendientes'}
          </p>
        </div>
        <div className={s.pageActions}>
          <Btn icon="usuarioMas" onClick={invitarProfesional}>
            Invitar profesional
          </Btn>
        </div>
      </div>

      <div className={s.banner}>
        <span className={s.bannerIcon}>
          <Icon name="link" size={22} />
        </span>
        <div>
          <strong>Cada profesional puede vincular su propia cuenta de TurnoHub</strong>
          <p>
            Mantiene su agenda personal y decide qué días, horarios y sedes comparte con {state.config.clinica.nombre}. La clínica reserva solo dentro de esa disponibilidad, sin ver el resto de su agenda.
          </p>
        </div>
      </div>

      <div className={s.toolbar}>
        <label className={`${s.inputIcon} ${s.filterSearch}`}>
          <Icon name="buscar" size={16} />
          <input type="search" placeholder="Buscar por nombre o especialidad" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar profesionales" />
        </label>
        <Segmentado
          etiqueta="Filtrar por estado"
          valor={filtro}
          onChange={setFiltro}
          opciones={[
            { value: 'todos', label: 'Todos' },
            { value: 'activo', label: 'Activos' },
            { value: 'invitado', label: 'Invitados' },
          ]}
        />
      </div>

      {lista.length === 0 ? (
        <section className={s.card}>
          <Vacio icon="profesionales" titulo="No hay profesionales con ese criterio" texto="Probá con otra búsqueda o invitá a alguien nuevo." accion={<Btn icon="usuarioMas" onClick={invitarProfesional}>Invitar profesional</Btn>} />
        </section>
      ) : (
        <div className={s.cardsGrid}>
          {lista.map(p => {
            const prox = p.estado === 'activo' ? proximaDisponibilidad(state, p.id) : null;
            const tipo = TIPO_AGENDA[p.tipoAgenda];
            return (
              <article key={p.id} className={`${s.card} ${s.profCard}`}>
                <div className={s.profCardTop}>
                  <Avatar nombre={p.nombre} size={52} />
                  <div>
                    <h3>{p.nombre}</h3>
                    <p className={s.muted}>{especialidadesById[p.especialidadId].nombre}</p>
                  </div>
                  <Chip tono={ESTADO_PROF[p.estado].tono}>{ESTADO_PROF[p.estado].label}</Chip>
                </div>
                <dl className={s.profFacts}>
                  <div>
                    <dt>Sedes</dt>
                    <dd>{p.sedes.map(x => sedesById[x].barrio).join(' · ')}</dd>
                  </div>
                  <div>
                    <dt>Próxima disponibilidad</dt>
                    <dd>{prox ? `${fechaRelativa(prox.fecha)}, ${prox.hora} h` : p.estado === 'activo' ? 'Sin horarios libres' : '—'}</dd>
                  </div>
                  <div>
                    <dt>Tipo de agenda</dt>
                    <dd>
                      <Chip tono={tipo.tono} icon={tipo.icon}>
                        {tipo.label}
                      </Chip>
                    </dd>
                  </div>
                  <div>
                    <dt>Comparte con la clínica</dt>
                    <dd>{p.compartido}</dd>
                  </div>
                </dl>
                <div className={s.profCardActions}>
                  <Btn variant="soft" icon="ojo" onClick={() => setParams({ profesional: p.id })}>
                    Ver perfil
                  </Btn>
                  {p.invitado && <small className={s.muted}>Invitado el {fechaLarga(p.invitado)}</small>}
                </div>
              </article>
            );
          })}
          <button type="button" className={s.addCard} onClick={invitarProfesional}>
            <Icon name="usuarioMas" size={26} />
            <strong>Invitar profesional</strong>
            <span>Sumá a alguien a la clínica por email</span>
          </button>
        </div>
      )}

      {abierto && <PerfilProfesional prof={abierto} onClose={() => setParams({})} />}
    </>
  );
}
