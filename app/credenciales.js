/* ============================================================================
   KronoRH - app/credenciales.js
   Alta/actualización de empleados, vista previa de gafete (anverso/reverso),
   generación de código QR único e impresión.
   ============================================================================ */

let fotoBase64Temp = "";

function configurarEventosCredenciales() {
  const inputFoto = document.getElementById("credFoto");
  const formCred = document.getElementById("formCredencial");
  const btnImprimir = document.getElementById("btnImprimirCredencial");

  if (inputFoto) {
    inputFoto.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        fotoBase64Temp = ev.target.result;
        document.getElementById("prevFoto").innerHTML = `<img src="${fotoBase64Temp}" alt="Foto del empleado" />`;
      };
      reader.readAsDataURL(file);
    });
  }

  if (formCred) {
    formCred.addEventListener("submit", (e) => {
      e.preventDefault();
      const idLimpio = document.getElementById("credId").value.trim().toUpperCase();
      const existente = personalList.find((p) => p.id === idLimpio);

      const empleado = {
        id: idLimpio,
        nombre: document.getElementById("credNombre").value.trim(),
        puesto: document.getElementById("credPuesto").value.trim(),
        departamento: document.getElementById("credDepartamento").value,
        sede: document.getElementById("credSede").value.trim(),
        email: document.getElementById("credEmail").value.trim(),
        foto: fotoBase64Temp || (existente ? existente.foto : "")
      };

      const idx = personalList.findIndex((p) => p.id === empleado.id);
      if (idx >= 0) {
        personalList[idx] = empleado;
        mostrarToast(`Credencial actualizada para ${empleado.nombre}`);
      } else {
        personalList.unshift(empleado);
        mostrarToast(`Credencial QR generada para ${empleado.nombre}`);
      }

      guardarDatos();
      renderizarTodo();
      cargarGafeteEnVista(empleado);

      fotoBase64Temp = "";
      e.target.reset();
    });
  }

  if (btnImprimir) {
    btnImprimir.addEventListener("click", () => {
      window.print();
    });
  }
}

function cargarGafeteEnVista(emp) {
  if (!emp) return;

  document.getElementById("prevNombre").textContent = emp.nombre;
  document.getElementById("prevPuesto").textContent = emp.puesto;
  document.getElementById("prevId").textContent = `ID: ${emp.id}`;
  document.getElementById("prevDepartamento").textContent = emp.departamento;
  document.getElementById("prevSede").textContent = emp.sede;
  document.getElementById("prevEmail").textContent = emp.email;

  const fotoDiv = document.getElementById("prevFoto");
  fotoDiv.innerHTML = emp.foto
    ? `<img src="${emp.foto}" alt="${escaparHTML(emp.nombre)}" />`
    : `<span>👤</span>`;

  const qrContainer = document.getElementById("qrcode");
  qrContainer.innerHTML = "";
  if (typeof QRCode !== "undefined") {
    new QRCode(qrContainer, {
      text: `KRONORH|${emp.id}`,
      width: 102,
      height: 102,
      correctLevel: QRCode.CorrectLevel.M
    });
  }
}

function renderizarDirectorio() {
  const tbody = document.getElementById("tablaPersonalBody");
  if (!tbody) return;

  tbody.innerHTML = personalList
    .map(
      (emp, index) => `
      <tr>
        <td><strong>${escaparHTML(emp.id)}</strong></td>
        <td>${escaparHTML(emp.nombre)}</td>
        <td>${escaparHTML(emp.puesto)}</td>
        <td>${escaparHTML(emp.departamento)}</td>
        <td>${escaparHTML(emp.sede)}</td>
        <td>
          <button type="button" class="btn-secondary btn-sm" onclick="cargarGafeteEnVista(personalList[${index}])">
            Ver Gafete QR
          </button>
        </td>
      </tr>
    `
    )
    .join("");
}