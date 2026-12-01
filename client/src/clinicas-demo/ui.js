// Componentes de interfaz compartidos por la demo (sin dependencias externas).
import React, { useEffect, useId, useRef } from 'react';
import s from './clinicas.module.css';
import { ESTADOS } from './store';
import { iniciales } from './utils';

const PATHS = {
  resumen: 'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z',
  turnos: 'M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01',
  agenda: 'M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 13h3v3H8z',
  profesionales: 'M6 3v5a4 4 0 0 0 8 0V3M10 12v3a5 5 0 0 0 10 0v-2M20 11a2 2 0 1 0 0-.01M6 3H5M14 3h1',
  pacientes: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  sedes: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-5h6v5M10 9h4M12 7v4',
  config: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  buscar: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  campana: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',
  mas: 'M12 5v14M5 12h14',
  cerrar: 'M18 6 6 18M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  izq: 'M15 18l-6-6 6-6',
  der: 'M9 18l6-6-6-6',
  abajo: 'M6 9l6 6 6-6',
  reloj: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  pin: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  telefono: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  refrescar: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.8-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15',
  ojo: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  calendarioMas: 'M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM12 12v6M9 15h6',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
  alerta: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
  salir: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  menu: 'M3 12h18M3 6h18M3 18h18',
  filtro: 'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
  editar: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  prohibido: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM4.9 4.9l14.2 14.2',
  volver: 'M19 12H5M12 19l-7-7 7-7',
  escudo: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  usuarioMas: 'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 8v6M23 11h-6',
  puerta: 'M13 4h3a2 2 0 0 1 2 2v14M2 20h3M13 20h9M10 12v.01M13 4.56v16.16a1 1 0 0 1-1.24.97L5 20V5.56a2 2 0 0 1 1.52-1.94l4-1A2 2 0 0 1 13 4.56z',
  externo: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3',
  candado: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 10 0v4',
  chispa: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8',
  lista: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  columnas: 'M12 3v18M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
  sala: 'M7 21v-4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 21h18',
};

export function Icon({ name, size = 18, className, strokeWidth = 1.9 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d={PATHS[name] || PATHS.info} />
    </svg>
  );
}

export function Logo({ compacto = false, claro = false }) {
  return (
    <span className={`${s.logo} ${claro ? s.logoClaro : ''}`}>
      <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
        <rect x="2" y="5" width="32" height="29" rx="8" fill="currentColor" />
        <rect x="9" y="1.5" width="3.4" height="8" rx="1.7" fill="currentColor" />
        <rect x="23.6" y="1.5" width="3.4" height="8" rx="1.7" fill="currentColor" />
        <rect x="6" y="12" width="24" height="18" rx="4.5" fill="#fff" opacity="0.96" />
        <path d="M18 15.5v11M12.5 21h11" stroke="#e6865a" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
      {!compacto && (
        <span className={s.logoTexto}>
          <strong>TurnoHub</strong>
          <span>Clínicas</span>
        </span>
      )}
    </span>
  );
}

export function EstadoBadge({ estado }) {
  const e = ESTADOS[estado] || ESTADOS.pendiente;
  return (
    <span className={`${s.badge} ${s['badge_' + e.tono]}`}>
      <span className={s.badgeDot} aria-hidden="true" />
      {e.label}
    </span>
  );
}

export function Chip({ children, tono = 'neutral', icon }) {
  return (
    <span className={`${s.chip} ${s['chip_' + tono]}`}>
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  );
}

const AVATAR_TONOS = ['#0f766e', '#b45f3c', '#4d6b8a', '#7a5c99', '#3f7d4e', '#a0567a'];
export function Avatar({ nombre, size = 36 }) {
  const tono = AVATAR_TONOS[[...nombre].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONOS.length];
  return (
    <span className={s.avatar} style={{ width: size, height: size, background: tono, fontSize: size * 0.38 }} aria-hidden="true">
      {iniciales(nombre)}
    </span>
  );
}

let modalesAbiertos = 0;

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Modal accesible: cierra con botón, Escape y clic fuera (si `cerrarAfuera`). */
export function Modal({ titulo, subtitulo, onClose, children, footer, ancho = 560, cerrarAfuera = true, lateral = false }) {
  const ref = useRef(null);
  const tituloId = useId();

  useEffect(() => {
    const previo = document.activeElement;
    const nodo = ref.current;
    const primero = nodo && (nodo.querySelector('[data-autofocus]') || nodo.querySelector(FOCUSABLE));
    if (primero) primero.focus();
    const onKey = e => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && nodo) {
        const els = [...nodo.querySelectorAll(FOCUSABLE)];
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    nodo.addEventListener('keydown', onKey);
    modalesAbiertos += 1;
    document.body.style.overflow = 'hidden';
    return () => {
      nodo.removeEventListener('keydown', onKey);
      modalesAbiertos -= 1;
      if (!modalesAbiertos) document.body.style.overflow = '';
      if (previo && previo.focus) previo.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={`${s.overlay} ${lateral ? s.overlayLateral : ''}`}
      onMouseDown={e => {
        if (cerrarAfuera && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        className={lateral ? s.drawer : s.modal}
        style={lateral ? undefined : { maxWidth: ancho }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
      >
        <header className={s.modalHeader}>
          <div>
            <h2 id={tituloId}>{titulo}</h2>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
          <button type="button" className={s.iconBtn} onClick={onClose} aria-label="Cerrar">
            <Icon name="cerrar" />
          </button>
        </header>
        <div className={s.modalBody}>{children}</div>
        {footer && <footer className={s.modalFooter}>{footer}</footer>}
      </div>
    </div>
  );
}

export function Field({ label, children, hint, error, htmlFor }) {
  return (
    <div className={s.field}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? (
        <span className={s.fieldError} role="alert">
          {error}
        </span>
      ) : (
        hint && <span className={s.fieldHint}>{hint}</span>
      )}
    </div>
  );
}

export function Btn({ variant = 'primary', icon, children, loading, className = '', size, ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={`${s.btn} ${s['btn_' + variant]} ${size === 'sm' ? s.btnSm : ''} ${className}`}
      aria-busy={loading || undefined}
    >
      {loading ? <span className={s.spinner} aria-hidden="true" /> : icon && <Icon name={icon} size={17} />}
      {children}
    </button>
  );
}

export function Vacio({ icon = 'info', titulo, texto, accion }) {
  return (
    <div className={s.vacio}>
      <span className={s.vacioIcon}>
        <Icon name={icon} size={26} />
      </span>
      <h3>{titulo}</h3>
      {texto && <p>{texto}</p>}
      {accion}
    </div>
  );
}

export function Toasts({ toasts, onClose }) {
  return (
    <div className={s.toasts} role="status" aria-live="polite">
      {toasts.map(t => (
        <div key={t.id} className={`${s.toast} ${s['toast_' + (t.tipo || 'ok')]}`}>
          <Icon name={t.tipo === 'info' ? 'info' : t.tipo === 'warn' ? 'alerta' : 'check'} size={18} />
          <div>
            <strong>{t.titulo}</strong>
            {t.texto && <span>{t.texto}</span>}
          </div>
          <button type="button" className={s.toastClose} onClick={() => onClose(t.id)} aria-label="Cerrar aviso">
            <Icon name="cerrar" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label, descripcion, id }) {
  return (
    <label className={s.switchRow} htmlFor={id}>
      <span>
        <strong>{label}</strong>
        {descripcion && <small>{descripcion}</small>}
      </span>
      <span className={s.switch}>
        <input id={id} type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} />
        <span aria-hidden="true" />
      </span>
    </label>
  );
}

export function Segmentado({ opciones, valor, onChange, etiqueta }) {
  return (
    <div className={s.segmented} role="group" aria-label={etiqueta}>
      {opciones.map(o => (
        <button
          key={o.value}
          type="button"
          aria-pressed={valor === o.value}
          className={valor === o.value ? s.segActive : ''}
          onClick={() => onChange(o.value)}
        >
          {o.icon && <Icon name={o.icon} size={15} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}
