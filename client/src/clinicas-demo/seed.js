// Datos de ejemplo 100 % ficticios. Las fechas se generan en torno a la fecha actual.
import { addDays, crearRng, hhmm, minutos, normalizar, todayISO, weekday, ahoraMinutos } from './utils';

export const SLOT_MIN = 30;

export const ESPECIALIDADES = [
  { id: 'clinica', nombre: 'Clínica médica' },
  { id: 'cardio', nombre: 'Cardiología' },
  { id: 'dermato', nombre: 'Dermatología' },
  { id: 'trauma', nombre: 'Traumatología' },
  { id: 'pediatria', nombre: 'Pediatría' },
  { id: 'nutricion', nombre: 'Nutrición' },
];

export const SERVICIOS = [
  { id: 's-clinica', especialidadId: 'clinica', nombre: 'Consulta clínica', duracion: 30 },
  { id: 's-clinica-control', especialidadId: 'clinica', nombre: 'Control de rutina', duracion: 30 },
  { id: 's-cardio', especialidadId: 'cardio', nombre: 'Consulta cardiológica', duracion: 30 },
  { id: 's-cardio-ecg', especialidadId: 'cardio', nombre: 'Electrocardiograma', duracion: 30 },
  { id: 's-dermato', especialidadId: 'dermato', nombre: 'Consulta dermatológica', duracion: 30 },
  { id: 's-dermato-control', especialidadId: 'dermato', nombre: 'Control dermatológico', duracion: 30 },
  { id: 's-trauma', especialidadId: 'trauma', nombre: 'Consulta traumatológica', duracion: 30 },
  { id: 's-trauma-control', especialidadId: 'trauma', nombre: 'Control traumatológico', duracion: 30 },
  { id: 's-pediatria', especialidadId: 'pediatria', nombre: 'Control pediátrico', duracion: 30 },
  { id: 's-nutricion', especialidadId: 'nutricion', nombre: 'Consulta nutricional', duracion: 30 },
];

const SEDES = [
  {
    id: 'palermo',
    nombre: 'Clínica del Parque',
    barrio: 'Palermo',
    direccion: 'Av. de los Jacarandás 2140, Palermo, CABA',
    telefono: '+54 11 5555-0100',
    horario: 'Lunes a viernes de 8 a 20 h · Sábados de 9 a 13 h',
    consultorios: ['Consultorio 1', 'Consultorio 2', 'Consultorio 3', 'Consultorio 4', 'Sala de estudios'],
    principal: true,
  },
  {
    id: 'belgrano',
    nombre: 'Consultorios Norte',
    barrio: 'Belgrano',
    direccion: 'Calle de los Tilos 3375, Belgrano, CABA',
    telefono: '+54 11 5555-0200',
    horario: 'Lunes a viernes de 9 a 19 h',
    consultorios: ['Consultorio A', 'Consultorio B', 'Consultorio C'],
    principal: false,
  },
];

const PROFESIONALES = [
  {
    id: 'p-lucia',
    nombre: 'Dra. Lucía Fernández',
    especialidadId: 'clinica',
    sedes: ['palermo', 'belgrano'],
    estado: 'activo',
    tipoAgenda: 'vinculada',
    compartido: 'Toda su disponibilidad en Palermo y Belgrano',
    email: 'lucia.fernandez@example.com',
    telefono: '+54 11 5555-0141',
    matricula: 'MN 000.101 (ficticia)',
    consultorios: { palermo: 'Consultorio 1', belgrano: 'Consultorio A' },
    horario: [
      { dia: 1, sedeId: 'palermo', desde: '08:00', hasta: '13:00' },
      { dia: 2, sedeId: 'belgrano', desde: '14:00', hasta: '19:00' },
      { dia: 3, sedeId: 'palermo', desde: '08:00', hasta: '13:00' },
      { dia: 4, sedeId: 'belgrano', desde: '14:00', hasta: '19:00' },
      { dia: 5, sedeId: 'palermo', desde: '08:00', hasta: '13:00' },
      { dia: 6, sedeId: 'palermo', desde: '09:00', hasta: '12:00' },
    ],
    bloqueos: [{ dia: 2, desde: '16:00', hasta: '16:30', motivo: 'Reunión de equipo' }],
  },
  {
    id: 'p-mateo',
    nombre: 'Dr. Mateo Ríos',
    especialidadId: 'cardio',
    sedes: ['palermo'],
    estado: 'activo',
    tipoAgenda: 'vinculada',
    compartido: 'Solo turnos de mañana en Palermo',
    email: 'mateo.rios@example.com',
    telefono: '+54 11 5555-0152',
    matricula: 'MN 000.202 (ficticia)',
    consultorios: { palermo: 'Consultorio 2' },
    horario: [
      { dia: 1, sedeId: 'palermo', desde: '09:00', hasta: '14:00' },
      { dia: 2, sedeId: 'palermo', desde: '09:00', hasta: '14:00' },
      { dia: 3, sedeId: 'palermo', desde: '09:00', hasta: '14:00' },
      { dia: 4, sedeId: 'palermo', desde: '09:00', hasta: '14:00' },
    ],
    bloqueos: [
      { dia: 3, desde: '11:00', hasta: '12:00', motivo: 'Estudios programados' },
      { dia: 1, desde: '12:30', hasta: '13:30', motivo: 'Bloqueado por el profesional' },
    ],
  },
  {
    id: 'p-sofia',
    nombre: 'Dra. Sofía Benítez',
    especialidadId: 'dermato',
    sedes: ['belgrano'],
    estado: 'activo',
    tipoAgenda: 'clinica',
    compartido: 'Agenda administrada por la clínica',
    email: 'sofia.benitez@example.com',
    telefono: '+54 11 5555-0163',
    matricula: 'MN 000.303 (ficticia)',
    consultorios: { belgrano: 'Consultorio B' },
    horario: [
      { dia: 1, sedeId: 'belgrano', desde: '10:00', hasta: '17:00' },
      { dia: 3, sedeId: 'belgrano', desde: '10:00', hasta: '17:00' },
      { dia: 5, sedeId: 'belgrano', desde: '10:00', hasta: '17:00' },
    ],
    bloqueos: [
      { dia: 1, desde: '13:00', hasta: '14:00', motivo: 'Almuerzo' },
      { dia: 3, desde: '13:00', hasta: '14:00', motivo: 'Almuerzo' },
      { dia: 5, desde: '13:00', hasta: '14:00', motivo: 'Almuerzo' },
    ],
  },
  {
    id: 'p-tomas',
    nombre: 'Dr. Tomás Vega',
    especialidadId: 'trauma',
    sedes: ['palermo', 'belgrano'],
    estado: 'activo',
    tipoAgenda: 'vinculada',
    compartido: 'Martes, jueves y sábados en Palermo; viernes en Belgrano',
    email: 'tomas.vega@example.com',
    telefono: '+54 11 5555-0174',
    matricula: 'MN 000.404 (ficticia)',
    consultorios: { palermo: 'Consultorio 3', belgrano: 'Consultorio C' },
    horario: [
      { dia: 2, sedeId: 'palermo', desde: '08:30', hasta: '13:30' },
      { dia: 3, sedeId: 'belgrano', desde: '15:00', hasta: '18:00' },
      { dia: 4, sedeId: 'palermo', desde: '08:30', hasta: '13:30' },
      { dia: 5, sedeId: 'belgrano', desde: '14:00', hasta: '18:00' },
      { dia: 6, sedeId: 'palermo', desde: '09:00', hasta: '13:00' },
    ],
    bloqueos: [],
  },
  {
    id: 'p-valentina',
    nombre: 'Dra. Valentina Acosta',
    especialidadId: 'pediatria',
    sedes: ['belgrano'],
    estado: 'activo',
    tipoAgenda: 'vinculada',
    compartido: 'Lun, mié y vie por la tarde; mar y jue por la mañana (Belgrano)',
    email: 'valentina.acosta@example.com',
    telefono: '+54 11 5555-0185',
    matricula: 'MN 000.505 (ficticia)',
    consultorios: { belgrano: 'Consultorio A' },
    horario: [1, 2, 3, 4, 5].map(dia => ({ dia, sedeId: 'belgrano', desde: '14:00', hasta: '19:00' })).map(b =>
      b.dia === 2 || b.dia === 4 ? { ...b, desde: '09:00', hasta: '13:00' } : b
    ),
    bloqueos: [],
  },
  {
    id: 'p-joaquin',
    nombre: 'Lic. Joaquín Medina',
    especialidadId: 'nutricion',
    sedes: ['palermo'],
    estado: 'invitado',
    tipoAgenda: 'pendiente',
    compartido: 'Todavía no vinculó su cuenta',
    email: 'joaquin.medina@example.com',
    telefono: '+54 11 5555-0196',
    matricula: 'MN 000.606 (ficticia)',
    consultorios: { palermo: 'Consultorio 4' },
    horario: [],
    bloqueos: [],
  },
];

const PACIENTES = [
  ['Martina Gómez', 'martina.gomez'],
  ['Juan Pablo Sosa', 'jp.sosa'],
  ['Camila Herrera', 'camila.herrera'],
  ['Federico Luna', 'fede.luna'],
  ['Agustina Paredes', 'agus.paredes'],
  ['Nicolás Ferreyra', 'nico.ferreyra'],
  ['Julieta Molina', 'juli.molina'],
  ['Santiago Ortiz', 'santi.ortiz'],
  ['Florencia Castro', 'flor.castro'],
  ['Ignacio Romero', 'nacho.romero'],
  ['Rocío Navarro', 'rocio.navarro'],
  ['Lautaro Giménez', 'lauti.gimenez'],
  ['Valeria Domínguez', 'vale.dominguez'],
  ['Bruno Aguirre', 'bruno.aguirre'],
  ['Micaela Suárez', 'mica.suarez'],
  ['Gonzalo Peralta', 'gonza.peralta'],
  ['Paula Ibáñez', 'pau.ibanez'],
  ['Emiliano Torres', 'emi.torres'],
  ...(() => {
    const nombres = ['Sol', 'Tomás', 'Carla', 'Matías', 'Lucía', 'Joaquina', 'Franco', 'Abril', 'Diego', 'Renata', 'Pedro', 'Milagros', 'Facundo', 'Ana', 'Ramiro', 'Belén', 'Marcos', 'Victoria', 'Andrés', 'Pilar', 'Hernán', 'Josefina', 'Leandro', 'Celeste', 'Julián', 'Lourdes', 'Mariano', 'Antonella', 'Esteban', 'Guadalupe'];
    const apellidos = ['Acuña', 'Bustos', 'Cabrera', 'Duarte', 'Escobar', 'Funes', 'Godoy', 'Herrero', 'Ledesma', 'Maidana', 'Núñez', 'Ojeda', 'Pereyra', 'Quinteros', 'Ríos Paz', 'Salinas', 'Toledo', 'Vallejos', 'Zalazar', 'Benavídez', 'Correa', 'Díaz Vélez', 'Figueroa', 'Gauna', 'Lucero', 'Montiel', 'Olivera', 'Rojas', 'Sánchez Mora', 'Villalba'];
    const sinTildes = x => normalizar(x).replace(/\s+/g, '');
    return nombres.map((n, i) => [`${n} ${apellidos[i]}`, `${sinTildes(n)}.${sinTildes(apellidos[i])}`]);
  })(),
].map(([nombre, user], i) => ({
  id: `pac-${i + 1}`,
  nombre,
  email: `${user}@example.com`,
  telefono: `+54 11 5555-${String(2100 + i * 37).padStart(4, '0')}`,
  alta: addDays(todayISO(), -(i % 7 === 3 ? 6 + i : 40 + i * 9)),
  sedePreferida: i % 3 === 0 ? 'belgrano' : 'palermo',
}));

export const CONFIG_INICIAL = {
  clinica: {
    nombre: 'Clínica del Parque',
    razonSocial: 'Clínica del Parque S.A. (ficticia)',
    email: 'contacto@clinicadelparque.example',
    telefono: '+54 11 5555-0100',
    web: 'clinicadelparque.example',
  },
  reglas: {
    anticipacionHoras: 2,
    ventanaDias: 30,
    cancelacionHoras: 24,
    reservaOnline: true,
    requiereConfirmacion: false,
    listaEspera: true,
  },
  recordatorios: {
    email: true,
    emailHoras: 48,
    whatsapp: true,
    whatsappHoras: 24,
    pedirConfirmacion: true,
    resumenDiario: true,
  },
  integraciones: { google: false, outlook: false, ical: false },
  usuarios: [
    { id: 'u-1', nombre: 'Carolina Paz', email: 'carolina.paz@example.com', rol: 'Administrador' },
    { id: 'u-2', nombre: 'Diego Luján', email: 'diego.lujan@example.com', rol: 'Recepción' },
    { id: 'u-3', nombre: 'Ana Quiroga', email: 'ana.quiroga@example.com', rol: 'Recepción' },
  ],
};

/** Bloques de trabajo de un profesional para una fecha (y opcionalmente una sede). */
export const bloquesDelDia = (prof, fecha, sedeId) =>
  (prof.horario || []).filter(b => b.dia === weekday(fecha) && (!sedeId || sedeId === 'todas' || b.sedeId === sedeId));

export const slotsDeBloque = b => {
  const out = [];
  for (let m = minutos(b.desde); m + SLOT_MIN <= minutos(b.hasta); m += SLOT_MIN) out.push(hhmm(m));
  return out;
};

export const bloqueoEn = (prof, fecha, hora) =>
  (prof.bloqueos || []).find(
    bl => (bl.dia === weekday(fecha) || bl.fecha === fecha) && minutos(hora) >= minutos(bl.desde) && minutos(hora) < minutos(bl.hasta)
  );

function generarTurnos(profesionales, pacientes, hoy) {
  const rng = crearRng(Number(hoy.replace(/-/g, '')));
  const turnos = [];
  const pick = arr => arr[Math.floor(rng() * arr.length)];

  for (let delta = -21; delta <= 21; delta++) {
    const fecha = addDays(hoy, delta);
    const libres = [];
    profesionales
      .filter(p => p.estado === 'activo')
      .forEach(p => {
        bloquesDelDia(p, fecha).forEach(b => {
          slotsDeBloque(b).forEach(hora => {
            if (!bloqueoEn(p, fecha, hora)) libres.push({ prof: p, sedeId: b.sedeId, hora });
          });
        });
      });
    if (!libres.length) continue;

    // Mezcla determinística
    for (let i = libres.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [libres[i], libres[j]] = [libres[j], libres[i]];
    }

    let cantidad;
    if (delta === 0) cantidad = Math.min(libres.length - 2, 12 + Math.floor(rng() * 4));
    else if (delta < 0) cantidad = Math.round(libres.length * (0.3 + rng() * 0.15));
    else cantidad = Math.round(libres.length * Math.max(0.12, 0.5 - delta * 0.025));

    const elegidos = libres.slice(0, Math.max(0, cantidad)).sort((a, b) => a.hora.localeCompare(b.hora));

    // Un paciente no se repite en el mismo día
    const disponibles = [...pacientes];
    for (let i = disponibles.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [disponibles[i], disponibles[j]] = [disponibles[j], disponibles[i]];
    }

    elegidos.forEach(({ prof, sedeId, hora }, idx) => {
      const servicios = SERVICIOS.filter(s => s.especialidadId === prof.especialidadId);
      let estado;
      const r = rng();
      if (delta < 0) estado = r < 0.86 ? 'atendido' : 'cancelado';
      else if (delta === 0) estado = r < 0.66 ? 'confirmado' : r < 0.86 ? 'pendiente' : 'cancelado';
      else estado = r < 0.55 ? 'confirmado' : r < 0.9 ? 'pendiente' : 'cancelado';
      const id = `t-${turnos.length + 1}`;
      turnos.push({
        id,
        fecha,
        hora,
        pacienteId: disponibles[idx % disponibles.length].id,
        profesionalId: prof.id,
        servicioId: pick(servicios).id,
        sedeId,
        consultorio: prof.consultorios[sedeId],
        estado,
        origen: rng() < 0.45 ? 'online' : 'recepcion',
        creado: addDays(fecha, -Math.ceil(rng() * 10)),
      });
    });

    // Hoy: los dos turnos más cercanos a la hora actual quedan "En espera"
    if (delta === 0) {
      const deHoy = turnos.filter(t => t.fecha === hoy && t.estado !== 'cancelado');
      const ahora = ahoraMinutos();
      deHoy
        .map(t => ({ t, d: Math.abs(minutos(t.hora) - ahora) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 2)
        .forEach(({ t }) => (t.estado = 'espera'));
      // Garantiza variedad visual
      if (!deHoy.some(t => t.estado === 'pendiente') && deHoy[0]) deHoy[deHoy.length - 1].estado = 'pendiente';
      if (!turnos.some(t => t.fecha === hoy && t.estado === 'cancelado') && deHoy[1]) deHoy[1].estado = 'cancelado';
    }
  }
  return turnos;
}

export function crearDatosIniciales() {
  const hoy = todayISO();
  const profesionales = PROFESIONALES.map(p => ({ ...p }));
  const pacientes = PACIENTES.map(p => ({ ...p }));
  return {
    version: 1,
    generado: hoy,
    sedes: SEDES.map(s => ({ ...s })),
    profesionales,
    pacientes,
    turnos: generarTurnos(profesionales, pacientes, hoy),
    config: JSON.parse(JSON.stringify(CONFIG_INICIAL)),
    notificaciones: [
      { id: 'n-1', texto: 'Martina Gómez reservó un turno online con Dra. Lucía Fernández.', cuando: 'Hace 12 min', leida: false, tipo: 'online' },
      { id: 'n-2', texto: 'Bruno Aguirre canceló su turno de Traumatología del viernes.', cuando: 'Hace 1 h', leida: false, tipo: 'cancelacion' },
      { id: 'n-3', texto: 'Dra. Valentina Acosta vinculó su cuenta de TurnoHub.', cuando: 'Ayer', leida: true, tipo: 'profesional' },
    ],
  };
}
