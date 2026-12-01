# TurnoHub Clínicas — demo comercial

Prototipo navegable de la modalidad **TurnoHub Clínicas**: panel para que una clínica privada administre profesionales, agendas, sedes y turnos, más la experiencia pública de reserva del paciente.

> Demo · Datos ficticios. No incluye historia clínica, diagnósticos ni información médica. No se conecta a ningún backend ni servicio externo.

## Cómo ejecutarla

Requisitos: Node.js 18 o superior.

```powershell
cd client
npm install
npm start
```

Después abrí:

- Panel de la clínica: http://localhost:3000/clinicas-demo
- Vista del paciente (reserva pública, sin login): http://localhost:3000/clinicas-demo/reservar

No hace falta levantar el servidor (`server/`) ni la base de datos. Si el puerto 3000 está ocupado, `npm start` ofrece otro puerto.

## Qué incluye

| Sección | Ruta | Qué se puede hacer |
|---|---|---|
| Resumen | `/clinicas-demo` | Indicadores del día, agenda cronológica, profesionales que atienden, próximos huecos, cambio de fecha, accesos rápidos |
| Turnos | `/clinicas-demo/turnos` | Búsqueda, filtros (fecha, sede, especialidad, estado), detalle, nuevo turno, reprogramar, cancelar con confirmación |
| Agenda | `/clinicas-demo/agenda` | Grilla semanal (lunes a sábado) por profesional y vista diaria por profesionales; tocar un espacio libre crea un turno |
| Profesionales | `/clinicas-demo/profesionales` | Perfiles, disponibilidad compartida, invitar profesional, simular que acepta la invitación |
| Pacientes | `/clinicas-demo/pacientes` | Tabla con contactos enmascarados, filtros, historial de turnos en la clínica, registrar paciente |
| Sedes | `/clinicas-demo/sedes` | Palermo y Belgrano con consultorios y profesionales; agregar una sede de demostración |
| Configuración | `/clinicas-demo/configuracion` | Datos de la clínica, reglas de reserva y cancelación, recordatorios, integración de agenda, roles y permisos |
| Vista del paciente | `/clinicas-demo/reservar` | Especialidad o profesional → sede → disponibilidad → horario → datos → confirmación |

## Qué es simulado

- **Persistencia:** todo se guarda en `localStorage` del navegador (clave `turnohub_clinicas_demo_v1`). "Restaurar datos de ejemplo" (barra lateral o menú de perfil) vuelve al estado inicial.
- **Datos:** se generan automáticamente alrededor de la fecha actual. Si abrís la demo otro día, se regeneran para que "hoy" siempre tenga agenda (se pierden los cambios del día anterior).
- **Emails, WhatsApp y recordatorios:** no se envía nada; los avisos lo indican como "(simulado)".
- **Invitaciones a profesionales:** cambian el estado a "Invitación enviada"; "Simular que acepta" muestra cómo quedaría vinculado.
- **Integración con calendarios** (Google, Outlook, iCal) y "Agregar al calendario": no conectan cuentas reales; muestran un aviso.
- **Funciones fuera de alcance** (editar sede, perfil de usuario, cerrar sesión, invitar usuarios administrativos): muestran "Disponible próximamente".

## Cómo encaja en el proyecto

- Vive en `client/src/clinicas-demo/` y se monta en `App.js` como ruta pública `/clinicas-demo/*`, antes de la lógica de sesión: no requiere login ni toca rutas, contextos ni API del producto actual.
- Usa su propia paleta (verde petróleo) en un CSS Module y fuerza el tema claro solo mientras está abierta; al salir se restaura el tema del producto.
- Sin dependencias nuevas.

### Archivos

```
client/src/clinicas-demo/
  ClinicasDemo.js        Layout, rutas internas, barra superior, modales globales y avisos
  store.js               Estado (useReducer + localStorage) y cálculo de disponibilidad
  seed.js                Datos ficticios: sedes, profesionales, pacientes y turnos
  utils.js               Fechas en formato argentino, máscaras de contacto
  ui.js                  Íconos SVG, logo, badges, modal accesible, botones, switches
  uiContext.js           Acciones de interfaz compartidas
  TurnoModals.js         Nuevo turno, detalle, reprogramar, cancelar
  FormModals.js          Invitar profesional, registrar paciente
  clinicas.module.css    Estilos y responsive
  views/                 Resumen, Turnos, Agenda, Profesionales, Pacientes, Sedes, Configuración, ReservaPaciente
client/src/App.js        +10 líneas: importa y monta la ruta de la demo
```
