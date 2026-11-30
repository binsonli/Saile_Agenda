// SaileReservas — conexión con Supabase
const SUPABASE_URL = "https://sbxjjyuuiozsgqafkmqa.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_GXf_QePhXOVGEXrrxk7kIQ_oC8k58DO";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const monthLabel = document.getElementById("monthLabel");
const grid = document.getElementById("calendarGrid");
const selectedDateBox = document.getElementById("selectedDate");
const reserveButton = document.getElementById("reserveButton");
const dialog = document.getElementById("bookingDialog");
const dialogDate = document.getElementById("dialogDate");
const bookingForm = document.getElementById("bookingForm");
const statusMessage = document.getElementById("statusMessage");

let viewDate = new Date();
viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
let selectedDate = null;
let availableDates = new Set();
let bookedDates = new Set();
let loading = false;

const monthNames = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const weekdays = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
document.getElementById("year").textContent = new Date().getFullYear();

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
function mondayStart(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
function showStatus(message, type = "info") {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
  statusMessage.hidden = false;
}
function clearStatus() {
  statusMessage.hidden = true;
  statusMessage.textContent = "";
}

async function loadAvailability() {
  loading = true;
  reserveButton.disabled = true;
  grid.innerHTML = '<p class="calendar-loading">Cargando disponibilidad…</p>';

  // El calendario muestra seis semanas, incluyendo los días del mes siguiente.
  const gridStart = mondayStart(new Date(viewDate.getFullYear(), viewDate.getMonth(), 1));
  const gridEnd = new Date(gridStart);
  gridEnd.setDate(gridEnd.getDate() + 41);
  const start = dateKey(gridStart);
  const end = dateKey(gridEnd);

  const [{ data: availableData, error: availableError }, { data: bookedData, error: bookedError }] = await Promise.all([
    supabaseClient.from("availability").select("session_date").eq("is_available", true).gte("session_date", start).lte("session_date", end),
    supabaseClient.rpc("get_public_booked_dates", { p_start: start, p_end: end })
  ]);

  if (availableError || bookedError) {
    console.error("Error cargando calendario:", availableError || bookedError);
    grid.innerHTML = '<p class="calendar-loading">No se pudo cargar el calendario. Revisá la conexión y la configuración de Supabase.</p>';
    loading = false;
    return;
  }

  availableDates = new Set((availableData || []).map(row => row.session_date));
  bookedDates = new Set((bookedData || []).map(row => row.session_date));
  loading = false;

  if (selectedDate && !availableDates.has(dateKey(selectedDate))) selectedDate = null;
  renderCalendar();
  updateSelection();
}

function renderCalendar() {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  monthLabel.textContent = `${monthNames[month][0].toUpperCase()+monthNames[month].slice(1)} ${year}`;
  grid.innerHTML = "";

  const firstCell = mondayStart(new Date(year, month, 1));
  const today = new Date(); today.setHours(0,0,0,0);

  for (let i = 0; i < 42; i++) {
    const date = new Date(firstCell);
    date.setDate(firstCell.getDate() + i);
    const key = dateKey(date);
    const inCurrentMonth = date.getMonth() === month;
    const isFuture = date >= today;
    const isBooked = bookedDates.has(key);
    const isAvailable = isFuture && availableDates.has(key) && !isBooked;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "day";
    button.textContent = date.getDate();
    button.setAttribute("aria-label", `${date.getDate()} de ${monthNames[date.getMonth()]}${isBooked ? ", reservado" : isAvailable ? ", disponible" : ", no disponible"}`);

    if (!inCurrentMonth) button.classList.add("outside-month");
    if (date.getTime() === today.getTime()) {
      button.classList.add("today");
      button.setAttribute("aria-current", "date");
    }
    if (selectedDate && key === dateKey(selectedDate)) button.classList.add("selected");

    if (isBooked) {
      button.classList.add("booked");
      const mark = document.createElement("span");
      mark.className = "booked-mark";
      mark.textContent = "×";
      mark.setAttribute("aria-hidden", "true");
      button.appendChild(mark);
      button.disabled = true;
    } else if (isAvailable && !loading) {
      button.classList.add("available");
      button.addEventListener("click", () => {
        if (!inCurrentMonth) {
          viewDate = new Date(date.getFullYear(), date.getMonth(), 1);
          selectedDate = date;
          loadAvailability();
        } else {
          selectedDate = date;
          renderCalendar();
          updateSelection();
        }
        clearStatus();
      });
    } else {
      button.disabled = true;
    }
    grid.appendChild(button);
  }
}

function updateSelection() {
  if (!selectedDate) {
    selectedDateBox.innerHTML = '<span class="date-placeholder">Elegí un día<br>en el calendario</span>';
    reserveButton.disabled = true;
    return;
  }
  const dayName = weekdays[selectedDate.getDay()];
  selectedDateBox.textContent = `${dayName[0].toUpperCase()+dayName.slice(1)}, ${selectedDate.getDate()} de ${monthNames[selectedDate.getMonth()]}`;
  reserveButton.disabled = false;
}

document.getElementById("prevMonth").addEventListener("click", async () => {
  viewDate = new Date(viewDate.getFullYear(),viewDate.getMonth()-1,1);
  selectedDate = null; clearStatus(); await loadAvailability();
});
document.getElementById("nextMonth").addEventListener("click", async () => {
  viewDate = new Date(viewDate.getFullYear(),viewDate.getMonth()+1,1);
  selectedDate = null; clearStatus(); await loadAvailability();
});
reserveButton.addEventListener("click", () => {
  if (!selectedDate) return;
  dialogDate.textContent = selectedDateBox.textContent;
  dialog.showModal();
});
document.getElementById("closeDialog").addEventListener("click", () => dialog.close());

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!selectedDate) return;
  const modelName = document.getElementById("modelName").value.trim();
  const instagram = document.getElementById("instagram").value.trim();
  const reservationType = document.getElementById("reservationType").value;
  const timeSlot = document.getElementById("timeSlot").value;
  const bookingNotes = document.getElementById("bookingNotes").value.trim();
  const submitButton = bookingForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Enviando…";
  const { data, error } = await supabaseClient.rpc("request_booking", {
    p_session_date: dateKey(selectedDate),
    p_model_name: modelName,
    p_instagram: instagram || null,
    p_reservation_type: reservationType,
    p_time_slot: timeSlot,
    p_notes: bookingNotes || null
  });
  submitButton.disabled = false;
  submitButton.innerHTML = 'Enviar solicitud <span>↗</span>';
  if (error) {
    console.error("Error enviando reserva:", error);
    showStatus("No se pudo enviar la solicitud. Intentá nuevamente.", "error");
    return;
  }
  const result = Array.isArray(data) ? data[0] : data;
  if (!result?.success) {
    showStatus(result?.message || "La fecha ya no está disponible.", "error");
    dialog.close(); await loadAvailability(); return;
  }
  dialog.close(); bookingForm.reset(); selectedDate = null;
  showStatus("¡Solicitud recibida! Tu fecha quedó reservada. Saile iE se pondrá en contacto con vos.", "success");
  await loadAvailability();
});

loadAvailability();







// =================================
// BIENVENIDA SAILE iE
// =================================

function iniciarBienvenida() {

    const intro = document.getElementById("logoIntro");
    const boton = document.getElementById("bajarIntro");

    if (!intro || !boton) return;

    let posicionInicialY = 0;
    let posicionInicialX = 0;
    let cerrada = false;

    // Bloquear desplazamiento inicial
    document.body.classList.add("intro-activa");
    window.scrollTo(0, 0);

    function cerrarIntro() {

        if (cerrada) return;

        cerrada = true;

        // Asegurar que la página comience desde arriba
        window.scrollTo(0, 0);

        // Activar animación de cortina
        intro.classList.add("oculto");

        // Habilitar el desplazamiento de la página
        document.body.classList.remove("intro-activa");
    }

    // Cerrar con el botón
    boton.addEventListener("click", cerrarIntro);

    // Detectar inicio del deslizamiento
    intro.addEventListener("touchstart", function(e) {

        posicionInicialY = e.touches[0].clientY;
        posicionInicialX = e.touches[0].clientX;

    }, { passive: true });

    // Detectar final del deslizamiento
    intro.addEventListener("touchend", function(e) {

        if (cerrada) return;

        const finalY = e.changedTouches[0].clientY;
        const finalX = e.changedTouches[0].clientX;

        const movimientoY = posicionInicialY - finalY;
        const movimientoX = Math.abs(posicionInicialX - finalX);

        // Deslizar hacia arriba
        if (movimientoY > 60 && movimientoY > movimientoX) {
            cerrarIntro();
        }

    }, { passive: true });

}

// Ejecutar cuando el HTML esté disponible
if (document.readyState === "loading") {

    document.addEventListener("DOMContentLoaded", iniciarBienvenida);

} else {

    iniciarBienvenida();

}