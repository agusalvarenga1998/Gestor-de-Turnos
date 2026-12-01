import React, { useState } from 'react';
import s from '../clinicas.module.css';
import { useDemo } from '../store';
import { Btn, Chip, Field, Icon, Switch } from '../ui';
import { useUI } from '../uiContext';
import { addDays, fechaLarga, todayISO } from '../utils';

const SECCIONES = [
  { id: 'clinica', label: 'Datos de la clínica', icon: 'sedes' },
  { id: 'reglas', label: 'Reservas y cancelaciones', icon: 'agenda' },
  { id: 'recordatorios', label: 'Recordatorios', icon: 'campana' },
  { id: 'integraciones', label: 'Integración de agenda', icon: 'link' },
  { id: 'roles', label: 'Roles y permisos', icon: 'escudo' },
];

const espera = ms => new Promise(r => setTimeout(r, ms));

function useBorrador(seccion) {
  const { state, dispatch } = useDemo();
  const { toast } = useUI();
  const [borrador, setBorrador] = useState(state.config[seccion]);
  const [guardando, setGuardando] = useState(false);
  const cambiado = JSON.stringify(borrador) !== JSON.stringify(state.config[seccion]);
  const guardar = async () => {
    setGuardando(true);
    await espera(500);
    dispatch({ type: 'configRaw', seccion, valor: borrador });
    setGuardando(false);
    toast({ titulo: 'Cambios guardados', texto: 'La configuración se actualizó en esta demo.' });
  };
  const descartar = () => setBorrador(state.config[seccion]);
  const set = (k, v) => setBorrador(b => ({ ...b, [k]: v }));
  return { borrador, set, guardar, descartar, guardando, cambiado };
}

function Acciones({ b }) {
  return (
    <div className={s.configActions}>
      {b.cambiado && <span className={s.unsaved}>Cambios sin guardar</span>}
      <Btn variant="ghost" onClick={b.descartar} disabled={!b.cambiado}>
        Descartar
      </Btn>
      <Btn icon="check" onClick={b.guardar} loading={b.guardando} disabled={!b.cambiado}>
        Guardar cambios
      </Btn>
    </div>
  );
}

function DatosClinica() {
  const b = useBorrador('clinica');
  const f = b.borrador;
  const input = (k, label, type = 'text') => (
    <Field label={label} htmlFor={`cl-${k}`}>
      <input id={`cl-${k}`} type={type} value={f[k]} onChange={e => b.set(k, e.target.value)} />
    </Field>
  );
  return (
    <>
      <div className={s.formGrid}>
        {input('nombre', 'Nombre comercial')}
        {input('razonSocial', 'Razón social')}
        {input('email', 'Email de contacto', 'email')}
        {input('telefono', 'Teléfono')}
        <div className={s.span2}>{input('web', 'Sitio web')}</div>
      </div>
      <p className={s.fieldHint}>El nombre comercial se muestra en el encabezado del panel y en la reserva online.</p>
      <Acciones b={b} />
    </>
  );
}

function Reglas() {
  const b = useBorrador('reglas');
  const f = b.borrador;
  const num = (k, label, hint, min, max) => (
    <Field label={label} htmlFor={`rg-${k}`} hint={hint}>
      <input id={`rg-${k}`} type="number" min={min} max={max} value={f[k]} onChange={e => b.set(k, Number(e.target.value))} />
    </Field>
  );
  return (
    <>
      <div className={s.formGrid3}>
        {num('anticipacionHoras', 'Anticipación mínima (horas)', 'Para reservar online.', 0, 72)}
        {num('ventanaDias', 'Ventana de reserva (días)', 'Hasta cuándo se puede reservar.', 1, 180)}
        {num('cancelacionHoras', 'Cancelación sin cargo (horas)', 'Antes del turno.', 0, 72)}
      </div>
      <div className={s.switchList}>
        <Switch id="rg-online" label="Reserva online para pacientes" descripcion="Habilita la página pública de reserva." checked={f.reservaOnline} onChange={v => b.set('reservaOnline', v)} />
        <Switch id="rg-conf" label="Los turnos online requieren aprobación" descripcion="Si está activo, entran como Pendiente hasta que recepción los confirme." checked={f.requiereConfirmacion} onChange={v => b.set('requiereConfirmacion', v)} />
        <Switch id="rg-espera" label="Lista de espera" descripcion="Ofrecer turnos liberados por cancelaciones (próximamente)." checked={f.listaEspera} onChange={v => b.set('listaEspera', v)} />
      </div>
      <Acciones b={b} />
    </>
  );
}

function Recordatorios() {
  const { state } = useDemo();
  const b = useBorrador('recordatorios');
  const f = b.borrador;
  return (
    <>
      <div className={s.switchList}>
        <Switch id="rc-email" label="Recordatorio por email" descripcion={`Se envía ${f.emailHoras} h antes del turno.`} checked={f.email} onChange={v => b.set('email', v)} />
        {f.email && (
          <div className={s.subField}>
            <Field label="Horas antes (email)" htmlFor="rc-emailh">
              <select id="rc-emailh" value={f.emailHoras} onChange={e => b.set('emailHoras', Number(e.target.value))}>
                {[12, 24, 48, 72].map(h => (
                  <option key={h} value={h}>
                    {h} horas
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        <Switch id="rc-wa" label="Recordatorio por WhatsApp" descripcion={`Se envía ${f.whatsappHoras} h antes del turno.`} checked={f.whatsapp} onChange={v => b.set('whatsapp', v)} />
        {f.whatsapp && (
          <div className={s.subField}>
            <Field label="Horas antes (WhatsApp)" htmlFor="rc-wah">
              <select id="rc-wah" value={f.whatsappHoras} onChange={e => b.set('whatsappHoras', Number(e.target.value))}>
                {[2, 6, 12, 24, 48].map(h => (
                  <option key={h} value={h}>
                    {h} horas
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        <Switch id="rc-conf" label="Pedir confirmación de asistencia" descripcion="El paciente responde y el turno pasa a Confirmado." checked={f.pedirConfirmacion} onChange={v => b.set('pedirConfirmacion', v)} />
        <Switch id="rc-resumen" label="Resumen diario para profesionales" descripcion="Cada mañana, la lista de turnos del día." checked={f.resumenDiario} onChange={v => b.set('resumenDiario', v)} />
      </div>
      <div className={s.preview}>
        <span className={s.labelLike}>Vista previa del mensaje</span>
        <div className={s.previewBubble}>
          Hola Martina 👋 Te recordamos tu turno en <strong>{state.config.clinica.nombre}</strong> el <strong>{fechaLarga(addDays(todayISO(), 1))} a las 10:30 h</strong> con Dra. Lucía Fernández (Palermo, Consultorio 1).
          {f.pedirConfirmacion && ' Respondé 1 para confirmar o 2 para cancelar.'}
        </div>
        <small className={s.muted}>En esta demo no se envían mensajes reales.</small>
      </div>
      <Acciones b={b} />
    </>
  );
}

function Integraciones() {
  const { proximamente } = useUI();
  const items = [
    { id: 'google', nombre: 'Google Calendar', texto: 'Sincroniza turnos con calendarios de Google de cada profesional.' },
    { id: 'outlook', nombre: 'Microsoft Outlook', texto: 'Publica la agenda en calendarios de Outlook / Microsoft 365.' },
    { id: 'ical', nombre: 'Enlace iCal', texto: 'Suscripción de solo lectura desde cualquier app de calendario.' },
  ];
  return (
    <>
      <div className={s.infoBox}>
        <Icon name="info" size={18} />
        <p>
          La conexión con calendarios externos es una <strong>capacidad configurable</strong> de TurnoHub Clínicas: cada profesional o la clínica eligen qué calendarios sincronizar. <strong>Esta demo no conecta cuentas reales</strong> ni solicita permisos a ningún servicio.
        </p>
      </div>
      <ul className={s.integrations}>
        {items.map(i => (
          <li key={i.id}>
            <span className={s.integrationIcon}>
              <Icon name="agenda" size={20} />
            </span>
            <div>
              <strong>{i.nombre}</strong>
              <small>{i.texto}</small>
            </div>
            <Chip tono="neutral">No conectado</Chip>
            <Btn variant="soft" size="sm" icon="externo" onClick={() => proximamente(`La conexión con ${i.nombre}`)}>
              Conectar
            </Btn>
          </li>
        ))}
      </ul>
      <p className={s.fieldHint}>
        Los profesionales con cuenta TurnoHub vinculada ya sincronizan su disponibilidad con la clínica sin pasos adicionales.
      </p>
    </>
  );
}

const PERMISOS = [
  ['Ver agenda de todos los profesionales', true, true, false],
  ['Crear, reprogramar y cancelar turnos', true, true, 'Solo propios'],
  ['Registrar pacientes', true, true, false],
  ['Invitar profesionales', true, false, false],
  ['Definir disponibilidad compartida', true, false, true],
  ['Gestionar sedes y consultorios', true, false, false],
  ['Editar configuración de la clínica', true, false, false],
];

function Roles() {
  const { state, dispatch } = useDemo();
  const { toast, proximamente } = useUI();
  const celda = v =>
    v === true ? (
      <span className={s.permYes} aria-label="Permitido">
        <Icon name="check" size={16} />
      </span>
    ) : v === false ? (
      <span className={s.permNo} aria-label="No permitido">
        —
      </span>
    ) : (
      <span className={s.permPartial}>{v}</span>
    );
  return (
    <>
      <div className={s.rolesCards}>
        {[
          ['Administrador', 'Control total de la clínica, sedes, usuarios y configuración.', 'escudo'],
          ['Recepción', 'Gestiona turnos y pacientes de todas las sedes.', 'pacientes'],
          ['Profesional', 'Ve su agenda y define qué disponibilidad comparte.', 'profesionales'],
        ].map(([rol, texto, icon]) => (
          <div key={rol} className={s.roleCard}>
            <Icon name={icon} size={20} />
            <strong>{rol}</strong>
            <small>{texto}</small>
          </div>
        ))}
      </div>
      <div className={s.tableWrap}>
        <table className={`${s.table} ${s.permTable}`}>
          <thead>
            <tr>
              <th scope="col">Permiso</th>
              <th scope="col">Administrador</th>
              <th scope="col">Recepción</th>
              <th scope="col">Profesional</th>
            </tr>
          </thead>
          <tbody>
            {PERMISOS.map(([p, a, r, pr]) => (
              <tr key={p}>
                <td data-label="Permiso">{p}</td>
                <td data-label="Administrador">{celda(a)}</td>
                <td data-label="Recepción">{celda(r)}</td>
                <td data-label="Profesional">{celda(pr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={s.cardHead} style={{ marginTop: 24 }}>
        <h4>Usuarios del equipo</h4>
        <Btn variant="soft" size="sm" icon="usuarioMas" onClick={() => proximamente('La invitación de usuarios administrativos')}>
          Invitar usuario
        </Btn>
      </div>
      <ul className={s.userList}>
        {state.config.usuarios.map(u => (
          <li key={u.id}>
            <div>
              <strong>{u.nombre}</strong>
              <small>{u.email}</small>
            </div>
            <label className={s.srOnly} htmlFor={`rol-${u.id}`}>
              Rol de {u.nombre}
            </label>
            <select
              id={`rol-${u.id}`}
              value={u.rol}
              disabled={u.id === 'u-1'}
              onChange={e => {
                dispatch({ type: 'configRaw', seccion: 'usuarios', valor: state.config.usuarios.map(x => (x.id === u.id ? { ...x, rol: e.target.value } : x)) });
                toast({ titulo: 'Rol actualizado', texto: `${u.nombre} ahora es ${e.target.value}.` });
              }}
            >
              <option>Administrador</option>
              <option>Recepción</option>
            </select>
          </li>
        ))}
      </ul>
      <p className={s.fieldHint}>Los profesionales obtienen su rol automáticamente al aceptar la invitación.</p>
    </>
  );
}

export default function Configuracion() {
  const [activa, setActiva] = useState('clinica');
  const sec = SECCIONES.find(x => x.id === activa);
  const contenido = {
    clinica: <DatosClinica />,
    reglas: <Reglas />,
    recordatorios: <Recordatorios />,
    integraciones: <Integraciones />,
    roles: <Roles />,
  }[activa];

  return (
    <>
      <div className={s.pageHead}>
        <div>
          <h2>Configuración</h2>
          <p className={s.muted}>Ajustes de la clínica. Los cambios se guardan solo en esta demo.</p>
        </div>
      </div>
      <div className={s.configLayout}>
        <nav className={s.configNav} aria-label="Secciones de configuración">
          {SECCIONES.map(x => (
            <button key={x.id} type="button" className={activa === x.id ? s.configNavActive : ''} aria-current={activa === x.id ? 'page' : undefined} onClick={() => setActiva(x.id)}>
              <Icon name={x.icon} size={17} />
              {x.label}
            </button>
          ))}
        </nav>
        <section className={s.card} aria-labelledby="config-titulo">
          <div className={s.cardHead}>
            <h3 id="config-titulo">{sec.label}</h3>
          </div>
          {React.cloneElement(contenido, { key: activa })}
        </section>
      </div>
    </>
  );
}
