/* ============================================================================
   KronoRH - app/asistencias.js
   Configuración de reglas de horario, listado filtrable de asistencias,
   decisión del patrón sobre horas extra y estadísticas generales/por empleado.
   ============================================================================ */

function configurarEventosAsistencias() {
  const formHorario = document.getElementById("formConfigHorario");
  const selectStats = document.getElementById("selectStatsEmpleado");

  if (formHorario) {
    formHorario.addEventListener("submit", (e) => {
      e.preventDefault();
      configHorario = {
        entrada: document.getElementById("cfgEntrada").value,
        toleranciaMin: Math.max(0, parseInt(document.getElementById("cfgTolerancia").value, 10) || 0),
        salida: document.getElementById("cfgSalida").value,
        minExtraMin: Math.max(1, parseInt(document.getElementById("cfgMinExtra").value, 10) || 15)
      };
      guardarDatos();
      sincronizarInputsHorario();
      renderizarTodo();
      mostrarToast("Reglas de horario actualizadas");
    });
  }

  if (selectStats) {
    selectStats.addEventListener("change", renderizarEstadisticasPorEmpleado);
  }

  ["filtroAsistenciaTexto", "filtroAsistenciaFecha", "filtroPuntualidad", "filtroEstadoExtra"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener(id === "filtroAsistenciaTexto" ? "input" : "change", renderizarAsistencias);
  });
}

function decidirHoraExtra(asistenciaId, decision) {
  const reg = asistenciasList.find((a) => a.id === asistenciaId);
  if (!reg) return;

  reg.estadoExtra = decision; // "Aprobada" o "Rechazada"
  guardarDatos();
  renderizarTodo();

  const textoAccion = decision === "Aprobada" ? "aprobadas" : "marcadas como no extra";
  mostrarToast(`Horas extra de ${reg.nombre} ${textoAccion}`);
}

function renderizarAsistencias() {
  const tbody = document.getElementById("tablaAsistenciasBody");
  if (!tbody) return;

  const texto = (document.getElementById("filtroAsistenciaTexto")?.value || "").trim().toLowerCase();
  const fecha = document.getElementById("filtroAsistenciaFecha")?.value || "";
  const punt = document.getElementById("filtroPuntualidad")?.value || "Todos";
  const extra = document.getElementById("filtroEstadoExtra")?.value || "Todos";

  const filtrados = asistenciasList.filter((a) => {
    const matchTexto =
      !texto ||
      a.nombre.toLowerCase().includes(texto) ||
      a.empleadoId.toLowerCase().includes(texto) ||
      a.departamento.toLowerCase().includes(texto);
    const matchFecha = !fecha || a.fecha === fecha;
    const matchPunt = punt === "Todos" || a.puntualidadEstado === punt;
    const matchExtra = extra === "Todos" || a.estadoExtra === extra;
    return matchTexto && matchFecha && matchPunt && matchExtra;
  });

  if (filtrados.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-muted-sm">No hay registros que coincidan con los filtros.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtrados
    .map((a) => {
      const badgePuntualidad =
        a.puntualidadEstado === "Tarde"
          ? `<span class="badge badge-warning">Tarde (+${a.minutosRetardo} min)</span>`
          : `<span class="badge badge-success">${escaparHTML(a.puntualidadEstado)}</span>`;

      const excedenteTexto =
        a.minutosExtra > 0
          ? `<strong>+${formatearDuracion(a.minutosExtra)}</strong>`
          : `<span class="text-muted-sm">Sin extra</span>`;

      let controlesExtra = "";
      if (a.minutosExtra <= 0) {
        controlesExtra = `<span class="badge badge-neutral">Jornada normal</span>`;
      } else if (a.estadoExtra === "Pendiente") {
        controlesExtra = `
          <div class="action-group">
            <span class="badge badge-warning">Pendiente</span>
            <button type="button" class="btn-approve btn-sm" onclick="decidirHoraExtra('${a.id}', 'Aprobada')">✓ Sí, hora extra</button>
            <button type="button" class="btn-reject btn-sm" onclick="decidirHoraExtra('${a.id}', 'Rechazada')">✕ No</button>
          </div>
        `;
      } else if (a.estadoExtra === "Aprobada") {
        controlesExtra = `
          <div class="action-group">
            <span class="badge badge-success">Hora extra aprobada</span>
            <button type="button" class="btn-reject btn-sm" onclick="decidirHoraExtra('${a.id}', 'Rechazada')">Cambiar a No</button>
          </div>
        `;
      } else {
        controlesExtra = `
          <div class="action-group">
            <span class="badge badge-danger">No aprobada</span>
            <button type="button" class="btn-approve btn-sm" onclick="decidirHoraExtra('${a.id}', 'Aprobada')">Aprobar extra</button>
          </div>
        `;
      }

      return `
        <tr>
          <td>${a.fecha}</td>
          <td><strong>${escaparHTML(a.nombre)}</strong><br><small>${escaparHTML(a.empleadoId)} · ${escaparHTML(a.departamento)}</small></td>
          <td>${a.horaEntrada || "--:--"}</td>
          <td>${badgePuntualidad}</td>
          <td>${a.horaSalida || "<small>Pendiente</small>"}</td>
          <td>${excedenteTexto}</td>
          <td>${controlesExtra}</td>
        </tr>
      `;
    })
    .join("");
}

function renderizarDashboard() {
  document.getElementById("kpiPersonal").textContent = personalList.length;

  const totalRegistros = asistenciasList.length || 1;
  const puntuales = asistenciasList.filter((a) => a.puntualidadEstado !== "Tarde").length;
  const retardos = asistenciasList.filter((a) => a.puntualidadEstado === "Tarde").length;
  const pctPuntualidad = Math.round((puntuales / totalRegistros) * 100);

  const minAprobados = asistenciasList
    .filter((a) => a.estadoExtra === "Aprobada")
    .reduce((acc, a) => acc + (a.minutosExtra || 0), 0);

  const minPendientes = asistenciasList
    .filter((a) => a.estadoExtra === "Pendiente")
    .reduce((acc, a) => acc + (a.minutosExtra || 0), 0);

  document.getElementById("kpiPuntualidad").textContent = `${pctPuntualidad}%`;
  document.getElementById("kpiRetardos").textContent = retardos;
  document.getElementById("kpiHorasExtra").textContent = `${(minAprobados / 60).toFixed(1)} h`;
  document.getElementById("kpiHorasPendientes").textContent =
    `${(minPendientes / 60).toFixed(1)} h pendientes por revisar`;

  const pctTarde = Math.round((retardos / totalRegistros) * 100);
  document.getElementById("chartPuntualidad").innerHTML = `
    <div class="bar-row">
      <div class="bar-info"><span>Temprano / A tiempo</span><span>${puntuales} (${pctPuntualidad}%)</span></div>
      <div class="bar-track"><div class="bar-fill success" style="width:${pctPuntualidad}%"></div></div>
    </div>
    <div class="bar-row">
      <div class="bar-info"><span>Tarde (Retardo)</span><span>${retardos} (${pctTarde}%)</span></div>
      <div class="bar-track"><div class="bar-fill warning" style="width:${pctTarde}%"></div></div>
    </div>
  `;

  const extraPorDepto = {};
  asistenciasList
    .filter((a) => a.estadoExtra === "Aprobada")
    .forEach((a) => {
      extraPorDepto[a.departamento] = (extraPorDepto[a.departamento] || 0) + (a.minutosExtra || 0);
    });

  const entriesDepto = Object.entries(extraPorDepto);
  if (entriesDepto.length === 0) {
    document.getElementById("chartDepartamentos").innerHTML =
      `<p class="text-muted-sm">Aún no hay horas extra aprobadas en el periodo.</p>`;
  } else {
    const maxMin = Math.max(...entriesDepto.map(([, mins]) => mins)) || 1;
    document.getElementById("chartDepartamentos").innerHTML = entriesDepto
      .map(([depto, mins]) => {
        const pct = Math.round((mins / maxMin) * 100);
        const horas = (mins / 60).toFixed(1);
        return `
          <div class="bar-row">
            <div class="bar-info"><span>${escaparHTML(depto)}</span><span>${horas} h (${mins} min)</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      })
      .join("");
  }
}

function calcularMetricasEmpleado(empleadoId) {
  const regs = asistenciasList.filter((a) => a.empleadoId === empleadoId);
  const dias = regs.length;
  const puntuales = regs.filter((a) => a.puntualidadEstado !== "Tarde").length;
  const retardos = regs.filter((a) => a.puntualidadEstado === "Tarde").length;
  const minAprobada = regs
    .filter((a) => a.estadoExtra === "Aprobada")
    .reduce((acc, a) => acc + (a.minutosExtra || 0), 0);
  const minPendiente = regs
    .filter((a) => a.estadoExtra === "Pendiente")
    .reduce((acc, a) => acc + (a.minutosExtra || 0), 0);

  return { dias, puntuales, retardos, minAprobada, minPendiente };
}

function renderizarEstadisticasPorEmpleado() {
  const seleccion = document.getElementById("selectStatsEmpleado")?.value || "TODOS";
  const fichaBox = document.getElementById("fichaIndividualEmpleado");
  const tbody = document.getElementById("tablaStatsEmpleadosBody");
  if (!tbody) return;

  if (seleccion !== "TODOS" && fichaBox) {
    const emp = personalList.find((p) => p.id === seleccion);
    if (emp) {
      const m = calcularMetricasEmpleado(emp.id);
      fichaBox.classList.remove("hidden");

      const avatarEl = document.getElementById("statEmpFoto");
      avatarEl.innerHTML = emp.foto ? `<img src="${emp.foto}" alt="${escaparHTML(emp.nombre)}" />` : "👤";

      document.getElementById("statEmpNombre").textContent = emp.nombre;
      document.getElementById("statEmpMeta").textContent = `${emp.id} · ${emp.puesto} · ${emp.departamento}`;
      document.getElementById("statEmpDias").textContent = m.dias;
      document.getElementById("statEmpATiempo").textContent = m.puntuales;
      document.getElementById("statEmpRetardos").textContent = m.retardos;
      document.getElementById("statEmpExtraAprobada").textContent = `${(m.minAprobada / 60).toFixed(1)} h`;
      document.getElementById("statEmpExtraPendiente").textContent = `${(m.minPendiente / 60).toFixed(1)} h`;
    }
  } else if (fichaBox) {
    fichaBox.classList.add("hidden");
  }

  const listaFiltrada =
    seleccion !== "TODOS"
      ? personalList.filter((p) => p.id === seleccion)
      : personalList;

  tbody.innerHTML = listaFiltrada
    .map((emp) => {
      const m = calcularMetricasEmpleado(emp.id);
      return `
        <tr>
          <td><strong>${escaparHTML(emp.id)}</strong></td>
          <td>${escaparHTML(emp.nombre)}</td>
          <td>${escaparHTML(emp.departamento)}</td>
          <td>${m.dias}</td>
          <td><span class="badge badge-success">${m.puntuales}</span></td>
          <td><span class="badge ${m.retardos > 0 ? "badge-warning" : "badge-neutral"}">${m.retardos}</span></td>
          <td><strong>${(m.minAprobada / 60).toFixed(1)} h</strong></td>
          <td>${(m.minPendiente / 60).toFixed(1)} h</td>
        </tr>
      `;
    })
    .join("");
}