/* ============================================================================
   KronoRH - app/main.js
   Orquestador principal: inicialización de módulos, renderizado global y
   acciones globales (exportar CSV y restaurar datos demo).
   ============================================================================ */

document.addEventListener("DOMContentLoaded", () => {
  cargarDatos();
  configurarNavegacion();
  iniciarRelojEnVivo();

  configurarEventosCredenciales();
  configurarEventosChecador();
  configurarEventosAsistencias();
  configurarAccionesGlobales();

  renderizarTodo();

  if (personalList.length > 0) {
    cargarGafeteEnVista(personalList[0]);
  }
});

function configurarAccionesGlobales() {
  const btnExportar = document.getElementById("btnExportarCSV");
  const btnReset = document.getElementById("btnResetDemo");

  if (btnExportar) {
    btnExportar.addEventListener("click", exportarAsistenciasCSV);
  }

  if (btnReset) {
    btnReset.addEventListener("click", () => {
      if (typeof camaraActiva !== "undefined" && camaraActiva) {
        detenerCamaraQR();
      }
      localStorage.removeItem(STORAGE_KEYS.PERSONAL);
      localStorage.removeItem(STORAGE_KEYS.ASISTENCIAS);
      localStorage.removeItem(STORAGE_KEYS.HORARIO);
      cargarDatos();
      renderizarTodo();
      if (personalList.length > 0) cargarGafeteEnVista(personalList[0]);
      mostrarToast("Datos de demostración restaurados");
    });
  }
}

function renderizarTodo() {
  renderizarDashboard();
  renderizarChecadasHoy();
  renderizarAsistencias();
  renderizarDirectorio();
  renderizarSelectsEmpleados();
  renderizarEstadisticasPorEmpleado();
}