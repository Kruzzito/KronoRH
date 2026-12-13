/* ============================================================================
   KronoRH - app/core.js
   Constantes, configuración de horario, persistencia en localStorage,
   navegación SPA, reloj en vivo, utilidades de tiempo/texto y exportación CSV.
   ============================================================================ */

const STORAGE_KEYS = {
  PERSONAL: "kronorh_personal_v1",
  ASISTENCIAS: "kronorh_asistencias_v1",
  HORARIO: "kronorh_horario_v1"
};

const HORARIO_DEFAULT = {
  entrada: "09:00",      // Hora oficial de entrada (HH:MM)
  toleranciaMin: 10,    // Minutos de tolerancia antes de marcar retardo
  salida: "18:00",       // Hora oficial de salida (HH:MM)
  minExtraMin: 15       // Minutos excedentes mínimos para considerar tiempo extra
};

const SEED_PERSONAL = [
  {
    id: "EMP-101",
    nombre: "Valeria Mendoza Ríos",
    puesto: "Especialista de Nómina",
    departamento: "Recursos Humanos",
    sede: "Oficinas Centrales",
    email: "v.mendoza@kronorh-demo.com",
    foto: ""
  },
  {
    id: "EMP-102",
    nombre: "Alejandro Morales Soto",
    puesto: "Analista de Sistemas",
    departamento: "Tecnologías de la Información",
    sede: "Corporativo Norte",
    email: "a.morales@kronorh-demo.com",
    foto: ""
  },
  {
    id: "EMP-103",
    nombre: "Daniela Hernández Cruz",
    puesto: "Coordinadora de Almacén",
    departamento: "Operaciones y Logística",
    sede: "Centro Logístico Sur",
    email: "d.hernandez@kronorh-demo.com",
    foto: ""
  },
  {
    id: "EMP-104",
    nombre: "Ricardo Gómez Navarro",
    puesto: "Contador General",
    departamento: "Administración y Finanzas",
    sede: "Oficinas Centrales",
    email: "r.gomez@kronorh-demo.com",
    foto: ""
  },
  {
    id: "EMP-105",
    nombre: "Nohemí García Pérez",
    puesto: "Promotora",
    departamento: "Marketing digital",
    sede: "Corporativo",
    email: "n.garcia@kronorh-demo.com",
    foto: ""
  }
];

function construirSeedAsistencias() {
  const hoy = obtenerFechaHoyISO();
  const ayer = obtenerFechaRelativaISO(-1);
  const antier = obtenerFechaRelativaISO(-2);

  return [
    {
      id: "CHK-1001",
      fecha: antier,
      empleadoId: "EMP-101",
      nombre: "Valeria Mendoza Ríos",
      departamento: "Recursos Humanos",
      horaEntrada: "08:52",
      puntualidadEstado: "Temprano / A tiempo",
      minutosRetardo: 0,
      horaSalida: "18:05",
      minutosExtra: 0,
      estadoExtra: "Sin extra"
    },
    {
      id: "CHK-1002",
      fecha: antier,
      empleadoId: "EMP-102",
      nombre: "Alejandro Morales Soto",
      departamento: "Tecnologías de la Información",
      horaEntrada: "09:22",
      puntualidadEstado: "Tarde",
      minutosRetardo: 12,
      horaSalida: "19:30",
      minutosExtra: 90,
      estadoExtra: "Aprobada"
    },
    {
      id: "CHK-1003",
      fecha: ayer,
      empleadoId: "EMP-103",
      nombre: "Daniela Hernández Cruz",
      departamento: "Operaciones y Logística",
      horaEntrada: "08:58",
      puntualidadEstado: "Temprano / A tiempo",
      minutosRetardo: 0,
      horaSalida: "19:00",
      minutosExtra: 60,
      estadoExtra: "Pendiente"
    },
    {
      id: "CHK-1004",
      fecha: ayer,
      empleadoId: "EMP-104",
      nombre: "Ricardo Gómez Navarro",
      departamento: "Administración y Finanzas",
      horaEntrada: "09:05",
      puntualidadEstado: "Temprano / A tiempo",
      minutosRetardo: 0,
      horaSalida: "18:02",
      minutosExtra: 0,
      estadoExtra: "Sin extra"
    },
    {
      id: "CHK-1005",
      fecha: hoy,
      empleadoId: "EMP-101",
      nombre: "Valeria Mendoza Ríos",
      departamento: "Recursos Humanos",
      horaEntrada: "08:55",
      puntualidadEstado: "Temprano / A tiempo",
      minutosRetardo: 0,
      horaSalida: null,
      minutosExtra: 0,
      estadoExtra: "Sin extra"
    }
  ];
}

// Estado global compartido entre módulos de app/
let personalList = [];
let asistenciasList = [];
let configHorario = { ...HORARIO_DEFAULT };

const TITULOS_VISTA = {
  dashboard: [
    "Estadísticas y Resumen",
    "Indicadores generales de puntualidad, asistencia y horas extra"
  ],
  checador: [
    "Checador QR (Cámara)",
    "Escanea la credencial física para registrar entrada, salida y tiempo extra"
  ],
  asistencias: [
    "Asistencias y Horas Extra",
    "Revisa retardos, filtra registros y aprueba o rechaza horas extra"
  ],
  credenciales: [
    "Credenciales y Personal",
    "Registra colaboradores, genera su código QR único e imprime gafetes"
  ]
};

function cargarDatos() {
  const savedPersonal = localStorage.getItem(STORAGE_KEYS.PERSONAL);
  const savedAsistencias = localStorage.getItem(STORAGE_KEYS.ASISTENCIAS);
  const savedHorario = localStorage.getItem(STORAGE_KEYS.HORARIO);

  personalList = savedPersonal ? JSON.parse(savedPersonal) : [...SEED_PERSONAL];
  asistenciasList = savedAsistencias ? JSON.parse(savedAsistencias) : construirSeedAsistencias();
  configHorario = savedHorario
    ? { ...HORARIO_DEFAULT, ...JSON.parse(savedHorario) }
    : { ...HORARIO_DEFAULT };

  if (!savedPersonal) localStorage.setItem(STORAGE_KEYS.PERSONAL, JSON.stringify(personalList));
  if (!savedAsistencias) localStorage.setItem(STORAGE_KEYS.ASISTENCIAS, JSON.stringify(asistenciasList));
  if (!savedHorario) localStorage.setItem(STORAGE_KEYS.HORARIO, JSON.stringify(configHorario));

  sincronizarInputsHorario();
}

function guardarDatos() {
  localStorage.setItem(STORAGE_KEYS.PERSONAL, JSON.stringify(personalList));
  localStorage.setItem(STORAGE_KEYS.ASISTENCIAS, JSON.stringify(asistenciasList));
  localStorage.setItem(STORAGE_KEYS.HORARIO, JSON.stringify(configHorario));
}

function sincronizarInputsHorario() {
  const elEntrada = document.getElementById("cfgEntrada");
  const elTol = document.getElementById("cfgTolerancia");
  const elSalida = document.getElementById("cfgSalida");
  const elMinExtra = document.getElementById("cfgMinExtra");
  const badge = document.getElementById("badgeHorarioActivo");

  if (elEntrada) elEntrada.value = configHorario.entrada;
  if (elTol) elTol.value = configHorario.toleranciaMin;
  if (elSalida) elSalida.value = configHorario.salida;
  if (elMinExtra) elMinExtra.value = configHorario.minExtraMin;
  if (badge) {
    badge.textContent = `Horario: ${configHorario.entrada} - ${configHorario.salida} (Tol. ${configHorario.toleranciaMin}m)`;
  }
}

function configurarNavegacion() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      cambiarVista(btn.dataset.view);
    });
  });
}

function cambiarVista(viewName) {
  if (!TITULOS_VISTA[viewName]) return;

  if (viewName !== "checador" && typeof camaraActiva !== "undefined" && camaraActiva) {
    detenerCamaraQR();
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  document.querySelectorAll(".view-section").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `view-${viewName}`);
  });

  const [titulo, subtitulo] = TITULOS_VISTA[viewName];
  document.getElementById("viewTitle").textContent = titulo;
  document.getElementById("viewSubtitle").textContent = subtitulo;
}

function iniciarRelojEnVivo() {
  const relojEl = document.getElementById("relojTopbar");
  if (!relojEl) return;
  const actualizar = () => {
    relojEl.textContent = new Date().toTimeString().slice(0, 8);
  };
  actualizar();
  setInterval(actualizar, 1000);
}

function renderizarSelectsEmpleados() {
  const manualSelect = document.getElementById("selectCheckManual");
  const statsSelect = document.getElementById("selectStatsEmpleado");
  const valorStatsActual = statsSelect ? statsSelect.value || "TODOS" : "TODOS";

  if (manualSelect) {
    manualSelect.innerHTML =
      `<option value="">-- Seleccionar colaborador --</option>` +
      personalList
        .map((emp) => `<option value="${emp.id}">${escaparHTML(emp.id)} - ${escaparHTML(emp.nombre)}</option>`)
        .join("");
  }

  if (statsSelect) {
    statsSelect.innerHTML =
      `<option value="TODOS">-- Todos los empleados (Tabla comparativa) --</option>` +
      personalList
        .map((emp) => `<option value="${emp.id}">${escaparHTML(emp.id)} - ${escaparHTML(emp.nombre)}</option>`)
        .join("");
    statsSelect.value = valorStatsActual;
  }
}

function exportarAsistenciasCSV() {
  const encabezados = [
    "ID_Registro",
    "Fecha",
    "ID_Empleado",
    "Colaborador",
    "Departamento",
    "Hora_Entrada",
    "Puntualidad",
    "Minutos_Retardo",
    "Hora_Salida",
    "Minutos_Excedentes",
    "Horas_Extra_Decimales",
    "Estado_Horas_Extra"
  ];

  const filas = asistenciasList.map((a) => {
    const horasDecimales = ((a.minutosExtra || 0) / 60).toFixed(2);
    return [
      a.id,
      a.fecha,
      a.empleadoId,
      `"${String(a.nombre).replace(/"/g, '""')}"`,
      `"${String(a.departamento).replace(/"/g, '""')}"`,
      a.horaEntrada || "",
      `"${a.puntualidadEstado}"`,
      a.minutosRetardo || 0,
      a.horaSalida || "",
      a.minutosExtra || 0,
      horasDecimales,
      a.estadoExtra
    ].join(",");
  });

  const bom = "\uFEFF";
  const csvContent = bom + [encabezados.join(","), ...filas].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `KronoRH_Asistencias_HorasExtra_${obtenerFechaHoyISO()}.csv`;
  link.click();
  URL.revokeObjectURL(url);

  mostrarToast("Reporte CSV exportado para Excel");
}

function obtenerFechaHoyISO() {
  return new Date().toISOString().split("T")[0];
}

function obtenerFechaRelativaISO(diasOffset) {
  const d = new Date();
  d.setDate(d.getDate() + diasOffset);
  return d.toISOString().split("T")[0];
}

function obtenerHoraActualHHMM() {
  return new Date().toTimeString().slice(0, 5);
}

function horaAMinutos(hhmm) {
  if (!hhmm || !hhmm.includes(":")) return 0;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatearDuracion(totalMinutos) {
  const horas = Math.floor(totalMinutos / 60);
  const mins = totalMinutos % 60;
  if (horas > 0 && mins > 0) return `${horas}h ${mins}m`;
  if (horas > 0) return `${horas}h`;
  return `${mins}m`;
}

function escaparHTML(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function mostrarToast(mensaje) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = mensaje;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3200);
}
