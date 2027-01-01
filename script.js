const ALL_TIMES = [
  "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM", "06:00 PM"
];

let bookings = JSON.parse(localStorage.getItem("slotfinder_bookings")) || [];

const aiInput = document.getElementById("aiInput");
const aiBtn = document.getElementById("aiBtn");
const aiMessage = document.getElementById("aiMessage");
const eventTitle = document.getElementById("eventTitle");
const eventDate = document.getElementById("eventDate");
const eventTime = document.getElementById("eventTime");
const addBtn = document.getElementById("addBtn");
const suggestedSlots = document.getElementById("suggestedSlots");
const slotsList = document.getElementById("slotsList");

function getDateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}

// Set today as default date
eventDate.value = getDateString(0);

function saveBookings() {
  localStorage.setItem("slotfinder_bookings", JSON.stringify(bookings));
}

function showMessage(text, type) {
  aiMessage.textContent = text;
  aiMessage.className = `message ${type}`;
}

function isConflict(date, time) {
  return bookings.some(b => b.date === date && b.time === time);
}

function addBooking(title, date, time) {
  if (!title.trim()) {
    showMessage("⚠️ Please enter an event name.", "error");
    return false;
  }
  if (isConflict(date, time)) {
    showMessage(`❌ Conflict! ${date} at ${time} is already booked. Pick another slot.`, "error");
    return false;
  }
  bookings.push({ id: Date.now(), title: title.trim(), date, time });
  bookings.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  saveBookings();
  renderAll();
  showMessage(`✅ Booked "${title.trim()}" on ${date} at ${time}!`, "success");
  return true;
}

function deleteBooking(id) {
  bookings = bookings.filter(b => b.id !== id);
  saveBookings();
  renderAll();
}

function parseNaturalLanguage(text) {
  const lower = text.toLowerCase();

  // Detect Date
  let date = getDateString(0); // default today
  if (lower.includes("tomorrow")) {
    date = getDateString(1);
  }

  // Detect Time
  let matchedTime = null;
  const timeMatch = lower.match(/\b(\d{1,2})\s*(am|pm)\b/);
  if (timeMatch) {
    let hour = parseInt(timeMatch[1], 10);
    const period = timeMatch[2].toUpperCase();
    const formatted = `${hour.toString().padStart(2, "0")}:00 ${period}`;
    if (ALL_TIMES.includes(formatted)) {
      matchedTime = formatted;
    }
  } else if (lower.includes("morning")) {
    matchedTime = ALL_TIMES.find(t => t.includes("AM") && !isConflict(date, t)) || "09:00 AM";
  } else if (lower.includes("afternoon")) {
    matchedTime = ["02:00 PM", "03:00 PM", "04:00 PM"].find(t => !isConflict(date, t)) || "02:00 PM";
  } else if (lower.includes("evening")) {
    matchedTime = ["05:00 PM", "06:00 PM"].find(t => !isConflict(date, t)) || "05:00 PM";
  }

  // If no time specified, pick first free slot
  if (!matchedTime) {
    matchedTime = ALL_TIMES.find(t => !isConflict(date, t)) || "09:00 AM";
  }

  // Clean title
  let title = text
    .replace(/\b(today|tomorrow|morning|afternoon|evening|at|on|book|schedule)\b/gi, "")
    .replace(/\b\d{1,2}\s*(am|pm)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!title) title = "Scheduled Task";

  return { title, date, time: matchedTime };
}

function renderSuggestions() {
  const today = getDateString(0);
  const free = ALL_TIMES.filter(t => !isConflict(today, t)).slice(0, 4);

  suggestedSlots.innerHTML = "";
  if (free.length === 0) {
    suggestedSlots.innerHTML = `<p class="empty">All slots booked for today! Try tomorrow.</p>`;
    return;
  }

  free.forEach(time => {
    const chip = document.createElement("button");
    chip.className = "chip";
    chip.textContent = `Today • ${time}`;
    chip.onclick = () => {
      eventDate.value = today;
      eventTime.value = time;
      eventTitle.focus();
      showMessage(`Selected free slot: Today at ${time}. Enter a title and click "Book Slot"!`, "success");
    };
    suggestedSlots.appendChild(chip);
  });
}

function renderBookings() {
  slotsList.innerHTML = "";
  if (bookings.length === 0) {
    slotsList.innerHTML = `<p class="empty">No slots booked yet. Add one above!</p>`;
    return;
  }

  bookings.forEach(b => {
    const div = document.createElement("div");
    div.className = "slot-item";
    div.innerHTML = `
      <div class="slot-info">
        <strong>${b.title}</strong>
        <span>📅 ${b.date} • ⏰ ${b.time}</span>
      </div>
      <button class="delete-btn" onclick="deleteBooking(${b.id})">Cancel</button>
    `;
    slotsList.appendChild(div);
  });
}

function renderAll() {
  renderSuggestions();
  renderBookings();
}

aiBtn.addEventListener("click", () => {
  const text = aiInput.value.trim();
  if (!text) {
    showMessage("⚠️ Type something like: Study tomorrow 4 pm", "error");
    return;
  }
  const parsed = parseNaturalLanguage(text);
  if (addBooking(parsed.title, parsed.date, parsed.time)) {
    aiInput.value = "";
  }
});

addBtn.addEventListener("click", () => {
  if (addBooking(eventTitle.value, eventDate.value, eventTime.value)) {
    eventTitle.value = "";
  }
});

renderAll();