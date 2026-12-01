import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import s from '../clinicas.module.css';
import { especialidadesById, useDemo } from '../store';
import { Avatar, Btn, Chip, Field, Icon, Modal } from '../ui';
import { BASE, useUI } from '../uiContext';
import { nuevoId, todayISO } from '../utils';

function NuevaSedeModal({ onClose }) {
  const { dispatch } = useDemo();
  const { toast } = useUI();
  const [f, setF] = useState({ nombre: '', barrio: '', direccion: '', horario: 'Lunes a viernes de 9 a 18 h', consultorios: 2 });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });

  const guardar = async () => {
    const e = {};
    if (f.nombre.trim().length < 3) e.nombre = 'Ingresá un nombre para la sede.';
    if (f.barrio.trim().length < 3) e.barrio = 'Indicá el barrio o la localidad.';
    if (f.direccion.trim().length < 5) e.direccion = 'Ingresá una dirección.';
    const n = Number(f.consultorios);
    if (!n || n < 1 || n > 20) e.consultorios = 'Entre 1 y 20 consultorios.';
    setErrores(e);
    if (Object.keys(e).length) return;
    setGuardando(true);
    await new Promise(r => setTimeout(r, 600));
    dispatch({
      type: 'addSede',
      sede: {
        id: nuevoId('sede'),
        nombre: f.nombre.trim(),
        barrio: f.barrio.trim(),
        direccion: f.direccion.trim(),
        telefono: '+54 11 5555-0300',
        horario: f.horario.trim(),
        consultorios: Array.from({ length: n }, (_, i) => `Consultorio ${i + 1}`),
        principal: false,
        demo: true,
        creada: todayISO(),
      },
    });
    toast({ titulo: 'Sede agregada', texto: `${f.nombre.trim()} (${f.barrio.trim()}) ya figura en el selector de sedes.` });
    onClose();
  };

  return (
    <Modal
      titulo="Agregar sede"
      subtitulo="Sede de demostración: se guarda solo en este navegador."
      onClose={onClose}
      ancho={560}
      cerrarAfuera={false}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            Cancelar
          </Btn>
          <Btn icon="check" onClick={guardar} loading={guardando}>
            Agregar sede
          </Btn>
        </>
      }
    >
      <div className={s.formGrid}>
        <Field label="Nombre" htmlFor="ns-nombre" error={errores.nombre}>
          <input id="ns-nombre" value={f.nombre} onChange={set('nombre')} placeholder="Ej.: Consultorios Sur" data-autofocus />
        </Field>
        <Field label="Barrio o localidad" htmlFor="ns-barrio" error={errores.barrio}>
          <input id="ns-barrio" value={f.barrio} onChange={set('barrio')} placeholder="Ej.: Caballito" />
        </Field>
        <div className={s.span2}>
          <Field label="Dirección" htmlFor="ns-dir" error={errores.direccion}>
            <input id="ns-dir" value={f.direccion} onChange={set('direccion')} placeholder="Calle y número" />
          </Field>
        </div>
        <Field label="Horario de atención" htmlFor="ns-horario">
          <input id="ns-horario" value={f.horario} onChange={set('horario')} />
        </Field>
        <Field label="Cantidad de consultorios" htmlFor="ns-cons" error={errores.consultorios}>
          <input id="ns-cons" type="number" min="1" max="20" value={f.consultorios} onChange={set('consultorios')} />
        </Field>
      </div>
    </Modal>
  );
}

export default function Sedes() {
  const { state, dispatch } = useDemo();
  const { proximamente } = useUI();
  const navigate = useNavigate();
  const [nueva, setNueva] = useState(false);
  const hoy = todayISO();

  return (
    <>
      <div className={s.pageHead}>
        <div>
          <h2>Sedes</h2>
          <p className={s.muted}>
            {state.sedes.length} sedes · {state.sedes.reduce((a, x) => a + x.consultorios.length, 0)} consultorios en total
          </p>
        </div>
        <div className={s.pageActions}>
          <Btn icon="mas" onClick={() => setNueva(true)}>
            Agregar sede
          </Btn>
        </div>
      </div>

      <div className={s.sedesGrid}>
        {state.sedes.map(x => {
          const profes = state.profesionales.filter(p => p.sedes.includes(x.id));
          const turnosHoy = state.turnos.filter(t => t.sedeId === x.id && t.fecha === hoy && t.estado !== 'cancelado').length;
          return (
            <article key={x.id} className={`${s.card} ${s.sedeCard}`}>
              <div className={s.sedeCover}>
                <span className={s.sedeIcon}>
                  <Icon name="sedes" size={24} />
                </span>
                <div>
                  <h3>{x.nombre}</h3>
                  <p>{x.barrio}</p>
                </div>
                <div className={s.rowWrap}>
                  {x.principal && <Chip tono="teal">Sede principal</Chip>}
                  {x.demo && <Chip tono="amber">Creada en la demo</Chip>}
                </div>
              </div>
              <ul className={s.contactList}>
                <li>
                  <Icon name="pin" size={16} /> {x.direccion}
                </li>
                <li>
                  <Icon name="reloj" size={16} /> {x.horario}
                </li>
                <li>
                  <Icon name="telefono" size={16} /> {x.telefono}
                </li>
              </ul>
              <div className={s.sedeStats}>
                <div>
                  <strong>{x.consultorios.length}</strong>
                  <span>consultorios</span>
                </div>
                <div>
                  <strong>{profes.length}</strong>
                  <span>profesionales</span>
                </div>
                <div>
                  <strong>{turnosHoy}</strong>
                  <span>turnos hoy</span>
                </div>
              </div>
              <div>
                <span className={s.labelLike}>Consultorios</span>
                <div className={s.rowWrap}>
                  {x.consultorios.map(c => (
                    <Chip key={c} icon="puerta">
                      {c}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <span className={s.labelLike}>Profesionales asociados</span>
                {profes.length === 0 ? (
                  <p className={s.muted}>Todavía no hay profesionales asignados.</p>
                ) : (
                  <ul className={s.sedeProfes}>
                    {profes.map(p => (
                      <li key={p.id}>
                        <button type="button" className={s.chipBtn} onClick={() => navigate(`${BASE}/profesionales?profesional=${p.id}`)}>
                          <Avatar nombre={p.nombre} size={24} />
                          {p.nombre}
                          <small>{especialidadesById[p.especialidadId].nombre}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className={s.sedeActions}>
                <Btn
                  variant="soft"
                  icon="agenda"
                  onClick={() => {
                    dispatch({ type: 'sede', sedeId: x.id });
                    navigate(`${BASE}/agenda?vista=dia`);
                  }}
                >
                  Ver agenda de la sede
                </Btn>
                <Btn variant="ghost" icon="editar" onClick={() => proximamente('La edición de sedes')}>
                  Editar
                </Btn>
              </div>
            </article>
          );
        })}
        <button type="button" className={s.addCard} onClick={() => setNueva(true)}>
          <Icon name="mas" size={26} />
          <strong>Agregar sede</strong>
          <span>Sumá una sede de demostración</span>
        </button>
      </div>
      {nueva && <NuevaSedeModal onClose={() => setNueva(false)} />}
    </>
  );
}
