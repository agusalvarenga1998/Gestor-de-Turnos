// TurnoHub Clínicas — demo navegable y local. Ruta pública: /clinicas-demo
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import s from './clinicas.module.css';
import { DemoProvider, useDemo, especialidadesById } from './store';
import { BASE, UIContext, useUI } from './uiContext';
import { Avatar, Btn, Icon, Logo, Modal, Toasts } from './ui';
import { CancelarDialog, DetalleTurnoModal, NuevoTurnoModal, ReprogramarModal } from './TurnoModals';
import { InvitarProfesionalModal, NuevoPacienteModal } from './FormModals';
import Resumen from './views/Resumen';
import Turnos from './views/Turnos';
import Agenda from './views/Agenda';
import Profesionales from './views/Profesionales';
import Pacientes from './views/Pacientes';
import Sedes from './views/Sedes';
import Configuracion from './views/Configuracion';
import ReservaPaciente from './views/ReservaPaciente';
import { normalizar } from './utils';

const NAV = [
  { to: '', label: 'Resumen', icon: 'resumen', end: true },
  { to: 'turnos', label: 'Turnos', icon: 'turnos' },
  { to: 'agenda', label: 'Agenda', icon: 'agenda' },
  { to: 'profesionales', label: 'Profesionales', icon: 'profesionales' },
  { to: 'pacientes', label: 'Pacientes', icon: 'pacientes' },
  { to: 'sedes', label: 'Sedes', icon: 'sedes' },
  { to: 'configuracion', label: 'Configuración', icon: 'config' },
];

function useClickFuera(ref, onFuera, activo) {
  useEffect(() => {
    if (!activo) return undefined;
    const h = e => ref.current && !ref.current.contains(e.target) && onFuera();
    const k = e => e.key === 'Escape' && onFuera();
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', k);
    };
  }, [ref, onFuera, activo]);
}

function BuscadorGlobal() {
  const { state } = useDemo();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);
  const cerrar = useCallback(() => setAbierto(false), []);
  useClickFuera(ref, cerrar, abierto);

  const resultados = useMemo(() => {
    const n = normalizar(q.trim());
    if (n.length < 2) return null;
    return {
      pacientes: state.pacientes.filter(p => normalizar(p.nombre).includes(n)).slice(0, 5),
      profesionales: state.profesionales.filter(
        p => normalizar(p.nombre).includes(n) || normalizar(especialidadesById[p.especialidadId].nombre).includes(n)
      ).slice(0, 4),
    };
  }, [q, state.pacientes, state.profesionales]);

  const ir = url => {
    navigate(url);
    setQ('');
    setAbierto(false);
  };

  const total = resultados ? resultados.pacientes.length + resultados.profesionales.length : 0;

  return (
    <div className={s.search} ref={ref}>
      <Icon name="buscar" size={17} />
      <input
        type="search"
        placeholder="Buscar pacientes, profesionales o especialidades…"
        aria-label="Buscar en la clínica"
        value={q}
        onChange={e => {
          setQ(e.target.value);
          setAbierto(true);
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={e => {
          if (e.key === 'Enter' && resultados) {
            const p = resultados.pacientes[0];
            const pr = resultados.profesionales[0];
            if (p) ir(`${BASE}/pacientes?paciente=${p.id}`);
            else if (pr) ir(`${BASE}/profesionales?profesional=${pr.id}`);
          }
        }}
      />
      {abierto && resultados && (
        <div className={s.dropdown} role="listbox" aria-label="Resultados de búsqueda">
          {total === 0 && <p className={s.dropdownEmpty}>Sin resultados para “{q}”.</p>}
          {resultados.pacientes.length > 0 && <span className={s.dropdownLabel}>Pacientes</span>}
          {resultados.pacientes.map(p => (
            <button key={p.id} type="button" className={s.dropdownItem} onClick={() => ir(`${BASE}/pacientes?paciente=${p.id}`)}>
              <Avatar nombre={p.nombre} size={28} />
              <span>{p.nombre}</span>
            </button>
          ))}
          {resultados.profesionales.length > 0 && <span className={s.dropdownLabel}>Profesionales</span>}
          {resultados.profesionales.map(p => (
            <button key={p.id} type="button" className={s.dropdownItem} onClick={() => ir(`${BASE}/profesionales?profesional=${p.id}`)}>
              <Avatar nombre={p.nombre} size={28} />
              <span>
                {p.nombre} <small>{especialidadesById[p.especialidadId].nombre}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Notificaciones() {
  const { state, dispatch } = useDemo();
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);
  const cerrar = useCallback(() => setAbierto(false), []);
  useClickFuera(ref, cerrar, abierto);
  const sinLeer = state.notificaciones.filter(n => !n.leida).length;
  const iconos = { online: 'calendarioMas', cancelacion: 'prohibido', profesional: 'link' };

  return (
    <div className={s.popWrap} ref={ref}>
      <button
        type="button"
        className={s.iconBtn}
        aria-label={`Notificaciones${sinLeer ? `, ${sinLeer} sin leer` : ''}`}
        aria-expanded={abierto}
        onClick={() => setAbierto(v => !v)}
      >
        <Icon name="campana" size={19} />
        {sinLeer > 0 && <span className={s.dotCount}>{sinLeer}</span>}
      </button>
      {abierto && (
        <div className={`${s.dropdown} ${s.dropdownRight} ${s.notifPanel}`}>
          <div className={s.dropdownHead}>
            <strong>Notificaciones</strong>
            {sinLeer > 0 && (
              <button type="button" className={s.linkBtn} onClick={() => dispatch({ type: 'leerNotificaciones' })}>
                Marcar todas como leídas
              </button>
            )}
          </div>
          {state.notificaciones.slice(0, 8).map(n => (
            <div key={n.id} className={`${s.notif} ${n.leida ? '' : s.notifNueva}`}>
              <span className={s.notifIcon}>
                <Icon name={iconos[n.tipo] || 'info'} size={16} />
              </span>
              <div>
                <p>{n.texto}</p>
                <small>{n.cuando}</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Perfil({ onRestaurar }) {
  const { proximamente } = useUI();
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);
  const cerrar = useCallback(() => setAbierto(false), []);
  useClickFuera(ref, cerrar, abierto);
  const item = (icon, label, fn) => (
    <button
      type="button"
      className={s.dropdownItem}
      onClick={() => {
        setAbierto(false);
        fn();
      }}
    >
      <Icon name={icon} size={16} />
      <span>{label}</span>
    </button>
  );
  return (
    <div className={s.popWrap} ref={ref}>
      <button type="button" className={s.profileBtn} aria-expanded={abierto} aria-label="Menú de perfil" onClick={() => setAbierto(v => !v)}>
        <Avatar nombre="Carolina Paz" size={34} />
        <span className={s.profileText}>
          <strong>Carolina Paz</strong>
          <small>Administración</small>
        </span>
        <Icon name="abajo" size={15} />
      </button>
      {abierto && (
        <div className={`${s.dropdown} ${s.dropdownRight}`}>
          {item('usuarioMas', 'Mi perfil', () => proximamente('La edición del perfil de usuario'))}
          {item('ojo', 'Vista del paciente', () => navigate(`${BASE}/reservar`))}
          {item('refrescar', 'Restaurar datos de ejemplo', onRestaurar)}
          {item('salir', 'Cerrar sesión', () => proximamente('El inicio y cierre de sesión'))}
        </div>
      )}
    </div>
  );
}

function PanelLayout() {
  const { state, dispatch, sedesById } = useDemo();
  const { toast, abrir } = useUI();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuMovil, setMenuMovil] = useState(false);

  useEffect(() => {
    setMenuMovil(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const seccion = NAV.find(n => (n.to ? location.pathname.startsWith(`${BASE}/${n.to}`) : location.pathname.replace(/\/$/, '') === BASE)) || NAV[0];
  const sede = sedesById[state.sedeActiva];

  return (
    <div className={s.app}>
      <aside className={`${s.sidebar} ${menuMovil ? s.sidebarOpen : ''}`} aria-label="Navegación principal">
        <div className={s.sidebarTop}>
          <Logo claro />
          <button type="button" className={`${s.iconBtn} ${s.onlyMobile} ${s.iconBtnClaro}`} onClick={() => setMenuMovil(false)} aria-label="Cerrar menú">
            <Icon name="cerrar" />
          </button>
        </div>

        <label className={s.sedeSelect}>
          <span>Sede</span>
          <select value={state.sedeActiva} onChange={e => dispatch({ type: 'sede', sedeId: e.target.value })} aria-label="Sede activa">
            <option value="todas">Todas las sedes</option>
            {state.sedes.map(x => (
              <option key={x.id} value={x.id}>
                {x.nombre} — {x.barrio}
              </option>
            ))}
          </select>
        </label>

        <nav className={s.nav}>
          {NAV.map(n => (
            <NavLink key={n.label} to={n.to ? `${BASE}/${n.to}` : BASE} end={n.end} className={({ isActive }) => `${s.navItem} ${isActive ? s.navActive : ''}`}>
              <Icon name={n.icon} size={19} />
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className={s.sidebarFoot}>
          <button type="button" className={s.patientViewBtn} onClick={() => navigate(`${BASE}/reservar`)}>
            <Icon name="ojo" size={18} />
            <span>
              <strong>Vista del paciente</strong>
              <small>Reserva online pública</small>
            </span>
          </button>
          <button type="button" className={s.resetBtn} onClick={() => abrir({ tipo: 'restaurar' })}>
            <Icon name="refrescar" size={15} /> Restaurar datos de ejemplo
          </button>
        </div>
      </aside>
      {menuMovil && <div className={s.scrim} onClick={() => setMenuMovil(false)} aria-hidden="true" />}

      <div className={s.main}>
        <header className={s.topbar}>
          <button type="button" className={`${s.iconBtn} ${s.onlyMobile}`} onClick={() => setMenuMovil(true)} aria-label="Abrir menú">
            <Icon name="menu" />
          </button>
          <BuscadorGlobal />
          <span className={s.demoPill} title="Todos los datos de esta demo son inventados">
            <Icon name="chispa" size={14} /> Demo · Datos ficticios
          </span>
          <Btn variant="soft" icon="ojo" className={s.hideSm} onClick={() => navigate(`${BASE}/reservar`)}>
            Vista del paciente
          </Btn>
          <Notificaciones />
          <Perfil onRestaurar={() => abrir({ tipo: 'restaurar' })} />
        </header>

        <div className={s.clinicHeader}>
          <div className={s.clinicTitle}>
            <h1>{state.config.clinica.nombre}</h1>
            <span className={s.planBadge}>
              <Icon name="escudo" size={13} /> Plan Clínicas
            </span>
          </div>
          <span className={`${s.demoPill} ${s.demoPillMobile}`}>
            <Icon name="chispa" size={13} /> Demo · Datos ficticios
          </span>
          <p className={s.breadcrumb}>
            <Icon name="pin" size={14} />
            {sede ? `${sede.nombre} · ${sede.barrio}` : `Todas las sedes (${state.sedes.length})`}
            <span aria-hidden="true">/</span>
            <strong>{seccion.label}</strong>
          </p>
        </div>

        <main className={s.content} id="contenido">
          <Routes>
            <Route index element={<Resumen />} />
            <Route path="turnos" element={<Turnos />} />
            <Route path="agenda" element={<Agenda />} />
            <Route path="profesionales" element={<Profesionales />} />
            <Route path="pacientes" element={<Pacientes />} />
            <Route path="sedes" element={<Sedes />} />
            <Route path="configuracion" element={<Configuracion />} />
            <Route
              path="*"
              element={
                <div className={s.card}>
                  <p>Esta sección no existe en la demo.</p>
                  <Btn onClick={() => navigate(BASE)}>Ir al resumen</Btn>
                </div>
              }
            />
          </Routes>
        </main>
        <footer className={s.appFoot}>
          TurnoHub Clínicas · Prototipo de demostración. Todos los nombres, contactos y turnos son ficticios.
          <button type="button" className={s.linkBtn} onClick={() => toast({ titulo: 'Los cambios se guardan en este navegador', texto: 'Podés volver a los datos originales con “Restaurar datos de ejemplo”.', tipo: 'info' })}>
            ¿Dónde se guardan los cambios?
          </button>
        </footer>
      </div>
    </div>
  );
}

function ModalActivo({ modal, cerrar }) {
  const { dispatch } = useDemo();
  const { toast } = useUI();
  if (!modal) return null;
  switch (modal.tipo) {
    case 'nuevoTurno':
      return <NuevoTurnoModal prefill={modal.prefill} onClose={cerrar} />;
    case 'turno':
      return <DetalleTurnoModal id={modal.id} onClose={cerrar} />;
    case 'reprogramar':
      return <ReprogramarModal id={modal.id} onClose={cerrar} />;
    case 'cancelar':
      return <CancelarDialog id={modal.id} onClose={cerrar} />;
    case 'invitar':
      return <InvitarProfesionalModal onClose={cerrar} />;
    case 'nuevoPaciente':
      return <NuevoPacienteModal onClose={cerrar} onCreado={modal.onCreado} />;
    case 'restaurar':
      return (
        <Modal
          titulo="¿Restaurar los datos de ejemplo?"
          subtitulo="Se descartan los turnos, pacientes, sedes y ajustes que hayas creado en esta demo."
          onClose={cerrar}
          ancho={460}
          footer={
            <>
              <Btn variant="ghost" onClick={cerrar} data-autofocus>
                Cancelar
              </Btn>
              <Btn
                icon="refrescar"
                onClick={() => {
                  dispatch({ type: 'reset' });
                  cerrar();
                  toast({ titulo: 'Datos de ejemplo restaurados', texto: 'La demo volvió a su estado inicial.' });
                }}
              >
                Restaurar
              </Btn>
            </>
          }
        >
          <p className={s.muted}>Útil antes de cada presentación para empezar con la agenda completa.</p>
        </Modal>
      );
    default:
      return null;
  }
}

function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(null);

  const cerrarToast = useCallback(id => setToasts(ts => ts.filter(t => t.id !== id)), []);
  const toast = useCallback(
    t => {
      const id = Math.random().toString(36).slice(2);
      setToasts(ts => [...ts.slice(-2), { ...t, id }]);
      setTimeout(() => cerrarToast(id), 4800);
    },
    [cerrarToast]
  );

  const api = useMemo(
    () => ({
      toast,
      abrir: setModal,
      cerrarModal: () => setModal(null),
      proximamente: funcion =>
        toast({ titulo: 'Disponible próximamente', texto: `${funcion} no está incluido en esta demo.`, tipo: 'info' }),
      nuevoTurno: (prefill = {}) => setModal({ tipo: 'nuevoTurno', prefill }),
      verTurno: id => setModal({ tipo: 'turno', id }),
      reprogramar: id => setModal({ tipo: 'reprogramar', id }),
      cancelar: id => setModal({ tipo: 'cancelar', id }),
      invitarProfesional: () => setModal({ tipo: 'invitar' }),
      nuevoPaciente: onCreado => setModal({ tipo: 'nuevoPaciente', onCreado }),
    }),
    [toast]
  );

  return (
    <UIContext.Provider value={api}>
      {children}
      <ModalActivo modal={modal} cerrar={() => setModal(null)} />
      <Toasts toasts={toasts} onClose={cerrarToast} />
    </UIContext.Provider>
  );
}

export default function ClinicasDemo() {
  // La demo usa siempre su propia paleta clara, independiente del tema del producto.
  useEffect(() => {
    // El ThemeProvider del producto puede reescribir data-theme después de este efecto,
    // así que se observa el atributo y se mantiene en "light" mientras la demo está abierta.
    const root = document.documentElement;
    const tituloPrevio = document.title;
    const forzarClaro = () => root.getAttribute('data-theme') !== 'light' && root.setAttribute('data-theme', 'light');
    forzarClaro();
    const observer = new MutationObserver(forzarClaro);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    document.title = 'TurnoHub Clínicas · Demo';
    return () => {
      observer.disconnect();
      const temaProducto = localStorage.getItem('turnohub_theme');
      if (temaProducto) root.setAttribute('data-theme', temaProducto);
      document.title = tituloPrevio;
    };
  }, []);

  return (
    <div className={s.root}>
      <DemoProvider>
        <UIProvider>
          <Routes>
            <Route path="reservar" element={<ReservaPaciente />} />
            <Route path="*" element={<PanelLayout />} />
          </Routes>
        </UIProvider>
      </DemoProvider>
    </div>
  );
}
