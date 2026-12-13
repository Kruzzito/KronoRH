/* ============================================================================
   KronoRH - app/checador.js
   Escaneo de credencial física con cámara (html5-qrcode), respaldo manual,
   detección de entrada/salida, cálculo de puntualidad/retardo y tiempo extra.
   ============================================================================ */

let html5QrCodeInstance = null;
let camaraActiva = false;
let ultimoEscaneo = { codigo: "", timestamp: 0 };

function configurarEventosChecador() {
  const btnIniciar = document.getElementById("btnIniciarCamara");
  const btnDetener = document.getElementById("btnDetenerCamara");
  const btnManual = document.getElementById("btnCheckManual");

  if (btnIniciar) btnIniciar.addEventListener("click", iniciarCamaraQR);
  if (btnDetener) btnDetener.addEventListener("click", detenerCamaraQR);

  if (btnManual) {
    btnManual.addEventListener("click", () => {
      const idSeleccionado = document.getElementById("selectCheckManual").value;
      if (!idSeleccionado) {
        mostrarToast("Selecciona un colaborador para registrar su checada");
        return;
      }
      procesarChecadaPorId(idSeleccionado, "Manual");
    });
  }
}

async function iniciarCamaraQR() {
  if (typeof Html5Qrcode === "undefined") {
    mostrarToast("No cargó el lector QR. Usa el registro manual como respaldo.");
    return;
  }

  try {
    if (!html5QrCodeInstance) {
      html5QrCodeInstance = new Html5Qrcode("qr-reader");
    }

    document.getElementById("scannerPlaceholder").classList.add("hidden");
    document.getElementById("btnIniciarCamara").classList.add("hidden");
    document.getElementById("btnDetenerCamara").classList.remove("hidden");

    await html5QrCodeInstance.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 210, height: 210 } },
      (decodedText) => {
        manejarLecturaQR(decodedText);
      },
      () => {}
    );

    camaraActiva = true;
    mostrarToast("Cámara activada. Acerca el código QR del gafete.");
  } catch (err) {
    console.error("Error al iniciar cámara:", err);
    document.getElementById("scannerPlaceholder").classList.remove("hidden");
    document.getElementById("btnIniciarCamara").classList.remove("hidden");
    document.getElementById("btnDetenerCamara").classList.add("hidden");
    camaraActiva = false;
    mostrarToast("No se pudo acceder a la cámara. Verifica permisos o usa el modo manual.");
  }
}

async function detenerCamaraQR() {
  try {
    if (html5QrCodeInstance && camaraActiva) {
      await html5QrCodeInstance.stop();
      await html5QrCodeInstance.clear();
    }
  } catch (err) {
    console.warn("Aviso al detener cámara:", err);
  } finally {
    camaraActiva = false;
    document.getElementById("scannerPlaceholder").classList.remove("hidden");
    document.getElementById("btnIniciarCamara").classList.remove("hidden");
    document.getElementById("btnDetenerCamara").classList.add("hidden");
  }
}

function manejarLecturaQR(textoLeido) {
  const ahoraMs = Date.now();
  if (ultimoEscaneo.codigo === textoLeido && ahoraMs - ultimoEscaneo.timestamp < 3000) {
    return;
  }
  ultimoEscaneo = { codigo: textoLeido, timestamp: ahoraMs };

  const partes = textoLeido.trim().split("|");
  const idCandidato = (partes.length >= 2 ? partes[1] : partes[0]).trim().toUpperCase();

  procesarChecadaPorId(idCandidato, "QR Cámara");
}

function procesarChecadaPorId(empleadoId, origen = "QR Cámara") {
  const empleado = personalList.find((p) => p.id.toUpperCase() === empleadoId.toUpperCase());
  if (!empleado) {
    mostrarResultadoChecada({
      tipo: "warning",
      icono: "⚠️",
      titulo: `Credencial no reconocida (${empleadoId})`,
      mensaje: "Verifica que el código QR corresponda a un empleado registrado en el directorio.",
      etiquetas: [origen]
    });
    mostrarToast(`Código QR no encontrado: ${empleadoId}`);
    return;
  }

  const hoy = obtenerFechaHoyISO();
  const horaActual = obtenerHoraActualHHMM();

  const registroAbierto = asistenciasList.find(
    (a) => a.fecha === hoy && a.empleadoId === empleado.id && a.horaEntrada && !a.horaSalida
  );

  if (!registroAbierto) {
    const minutosEntradaOficial = horaAMinutos(configHorario.entrada);
    const minutosReal = horaAMinutos(horaActual);
    const limiteTolerancia = minutosEntradaOficial + configHorario.toleranciaMin;

    const llegoTarde = minutosReal > limiteTolerancia;
    const minutosRetardo = llegoTarde ? minutosReal - minutosEntradaOficial : 0;
    const puntualidadEstado = llegoTarde ? "Tarde" : "Temprano / A tiempo";

    const nuevaAsistencia = {
      id: `CHK-${Date.now().toString().slice(-6)}`,
      fecha: hoy,
      empleadoId: empleado.id,
      nombre: empleado.nombre,
      departamento: empleado.departamento,
      horaEntrada: horaActual,
      puntualidadEstado,
      minutosRetardo,
      horaSalida: null,
      minutosExtra: 0,
      estadoExtra: "Sin extra"
    };

    asistenciasList.unshift(nuevaAsistencia);
    guardarDatos();
    renderizarTodo();

    mostrarResultadoChecada({
      tipo: llegoTarde ? "warning" : "success",
      icono: llegoTarde ? "⏰" : "✅",
      titulo: `Entrada registrada — ${empleado.nombre}`,
      mensaje: llegoTarde
        ? `Llegó tarde (${minutosRetardo} min después de la hora de entrada).`
        : `Llegó temprano o a tiempo (dentro de la tolerancia de ${configHorario.toleranciaMin} min).`,
      etiquetas: [
        `Hora: ${horaActual}`,
        llegoTarde ? `Tarde (+${minutosRetardo}m)` : "A tiempo",
        origen
      ]
    });

    mostrarToast(`Entrada de ${empleado.nombre} (${horaActual})`);
  } else {
    registroAbierto.horaSalida = horaActual;

    const minutosSalidaOficial = horaAMinutos(configHorario.salida);
    const minutosSalidaReal = horaAMinutos(horaActual);
    const diferenciaMin = minutosSalidaReal - minutosSalidaOficial;

    let mensajeExtra = "Salida registrada dentro de la jornada ordinaria.";
    const etiquetas = [`Salida: ${horaActual}`, origen];

    if (diferenciaMin >= configHorario.minExtraMin) {
      registroAbierto.minutosExtra = diferenciaMin;
      registroAbierto.estadoExtra = "Pendiente";
      mensajeExtra = `Se quedó ${formatearDuracion(diferenciaMin)} extra. Quedó pendiente para que el patrón decida si aplica como hora extra.`;
      etiquetas.push(`+${formatearDuracion(diferenciaMin)} pendiente`);
    } else {
      registroAbierto.minutosExtra = 0;
      registroAbierto.estadoExtra = "Sin extra";
      etiquetas.push("Sin tiempo extra");
    }

    guardarDatos();
    renderizarTodo();

    mostrarResultadoChecada({
      tipo: registroAbierto.estadoExtra === "Pendiente" ? "info" : "success",
      icono: registroAbierto.estadoExtra === "Pendiente" ? "🕒" : "👋",
      titulo: `Salida registrada — ${empleado.nombre}`,
      mensaje: mensajeExtra,
      etiquetas
    });

    mostrarToast(`Salida de ${empleado.nombre} (${horaActual})`);
  }
}

function mostrarResultadoChecada({ tipo, icono, titulo, mensaje, etiquetas = [] }) {
  const box = document.getElementById("resultadoChecada");
  if (!box) return;
  box.className = `scan-result-card ${tipo}`;
  box.innerHTML = `
    <div class="scan-status-icon">${icono}</div>
    <h4>${escaparHTML(titulo)}</h4>
    <p>${escaparHTML(mensaje)}</p>
    <div class="scan-meta-pills">
      ${etiquetas.map((et) => `<span class="badge badge-neutral">${escaparHTML(et)}</span>`).join("")}
    </div>
  `;
}

function renderizarChecadasHoy() {
  const tbody = document.getElementById("tablaChecadasHoyBody");
  if (!tbody) return;

  const hoy = obtenerFechaHoyISO();
  const hoyList = asistenciasList.filter((a) => a.fecha === hoy).slice(0, 6);

  if (hoyList.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-muted-sm">Sin checadas registradas hoy todavía.</td></tr>`;
    return;
  }

  tbody.innerHTML = hoyList
    .map((a) => {
      const badgePunt =
        a.puntualidadEstado === "Tarde"
          ? `<span class="badge badge-warning">Tarde (+${a.minutosRetardo}m)</span>`
          : `<span class="badge badge-success">A tiempo</span>`;
      return `
        <tr>
          <td><strong>${escaparHTML(a.nombre)}</strong><br><small>${escaparHTML(a.empleadoId)}</small></td>
          <td>${a.horaEntrada || "--:--"}</td>
          <td>${a.horaSalida || "<small>En jornada</small>"}</td>
          <td>${badgePunt}</td>
        </tr>
      `;
    })
    .join("");
}