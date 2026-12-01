// Utilidades de fecha (formato argentino), máscaras y helpers de la demo.

export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const pad = n => String(n).padStart(2, '0');

export const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const fromISO = iso => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const todayISO = () => toISO(new Date());

export const addDays = (iso, n) => {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export const diffDays = (a, b) => Math.round((fromISO(a) - fromISO(b)) / 86400000);

export const weekday = iso => fromISO(iso).getDay();

/** Lunes de la semana que contiene la fecha. */
export const startOfWeek = iso => {
  const wd = weekday(iso);
  return addDays(iso, wd === 0 ? -6 : 1 - wd);
};

/** "martes 25 de noviembre" */
export const fechaLarga = iso => {
  const d = fromISO(iso);
  return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
};

export const capitalizar = s => s.charAt(0).toUpperCase() + s.slice(1);

/** "25/11/2026" */
export const fechaCorta = iso => {
  const d = fromISO(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

/** "mar 25/11" */
export const fechaMini = iso => {
  const d = fromISO(iso);
  return `${DIAS_CORTOS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
};

/** "Hoy", "Mañana", "Ayer" o "martes 25 de noviembre". */
export const fechaRelativa = iso => {
  const delta = diffDays(iso, todayISO());
  if (delta === 0) return 'Hoy';
  if (delta === 1) return 'Mañana';
  if (delta === -1) return 'Ayer';
  return capitalizar(fechaLarga(iso));
};

export const minutos = hhmm => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const hhmm = mins => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

export const ahoraMinutos = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

/** true si el horario (fecha + hora) ya pasó. */
export const yaPaso = (fecha, hora) => {
  const hoy = todayISO();
  if (fecha < hoy) return true;
  if (fecha > hoy) return false;
  return minutos(hora) <= ahoraMinutos();
};

export const enmascararEmail = email => {
  if (!email) return '—';
  const [user, domain] = email.split('@');
  return `${user.slice(0, 2)}•••@${domain}`;
};

export const enmascararTelefono = tel => {
  if (!tel) return '—';
  const digits = tel.replace(/\D/g, '');
  return `+54 •• ••••-${digits.slice(-4)}`;
};

export const iniciales = nombre =>
  nombre
    .replace(/^(Dra?\.|Lic\.)\s*/, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase();

export const normalizar = s =>
  (s || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

export const nuevoId = prefijo => `${prefijo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** Generador pseudoaleatorio determinístico para que los datos de ejemplo sean estables. */
export const crearRng = semilla => {
  let s = semilla % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
