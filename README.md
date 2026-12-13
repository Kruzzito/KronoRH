# KronoRH — Credencialización QR, Asistencia y Horas Extra
**Ver demo https://cdnjs.com/libraries/qrcodejs)](https://kruzzito.github.io/KronoRH**

Aplicación web *frontend* desarrollada en **HTML5, CSS3 y JavaScript (Vanilla JS)** para la gestión de credenciales con código QR, registro de asistencia mediante cámara o respaldo manual, control de puntualidad/retardos, aprobación de horas extra, estadísticas por colaborador y exportación de reportes en CSV.

## Características principales

- **Estadísticas y Resumen (Dashboard):**
  - Indicadores clave (KPIs) de plantilla activa, puntualidad global, retardos acumulados y horas extra aprobadas/pendientes.
  - Gráficas comparativas de puntualidad y de horas extra aprobadas por departamento.
  - Consulta individual por empleado o tabla comparativa general.
- **Checador QR con cámara y respaldo manual:**
  - Lectura de códigos QR en credenciales desde la cámara del dispositivo mediante `html5-qrcode`.
  - Registro manual / simulador de checadas para pruebas o equipos sin cámara.
  - Detección automática de **entrada** y **salida**, cálculo de tolerancia/retardo y detección de tiempo excedente.
- **Control de asistencia y horas extra:**
  - Configuración de hora oficial de entrada, minutos de tolerancia, hora de salida y umbral mínimo para considerar tiempo extra.
  - Filtros por empleado/ID, fecha, puntualidad y estado de horas extra.
  - Flujo de decisión para aprobar o rechazar horas extra (`Pendiente`, `Aprobada`, `Rechazada`, `Sin extra`).
- **Credencialización QR y directorio:**
  - Alta o actualización de colaboradores con fotografía opcional y generación de código QR único (`KRONORH|<ID>`).
  - Vista previa de gafete (anverso y reverso) con estilos optimizados para impresión (`@media print`).
  - Directorio de personal credencializado.
- **Persistencia local y exportación:**
  - Almacenamiento automático en `localStorage` con datos de demostración restaurables en un clic.
  - Exportación de asistencias y horas extra a archivo `.csv` compatible con hojas de cálculo.

## Tecnologías y librerías utilizadas

- **HTML5** y **CSS3** (diseño modular, diseño responsivo y reglas de impresión).
- **JavaScript (ES6+)** organizado en módulos cargados en el navegador.
- **[QRCode.js](https://cdnjs.com/libraries/qrcodejs)** (vía CDN) para generar los códigos QR en las credenciales.
- **[html5-qrcode](https://github.com/mebjas/html5-qrcode)** (`2.3.8` vía CDN) para el escaneo QR con cámara.

## Estructura del proyecto

```text
.
├── index.html
├── styles/
│   ├── base.css
│   ├── checador.css
│   ├── credenciales.css
│   └── dashboard.css
└── app/
    ├── core.js
    ├── credenciales.js
    ├── checador.js
    ├── asistencias.js
    └── main.js
