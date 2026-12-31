import { loadRecords, saveRecords, exportRecordsToJson, parseImportedJson } from "./storage.js";
import { dateValue, esc, generateId, formatRecordDate, formatDurationShort, sortDesc } from "./utils.js";

const $ = id => document.getElementById(id);

let records = loadRecords();
let searchQuery = "";
let toastTimer = null;

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function getLatest() {
  return sortDesc(records)[0] || null;
}

function updateCounter() {
  const r = getLatest();
  if (!r) {
    $("days").textContent = "—";
    $("since").textContent = "Todavía no agregaste ningún registro";
    $("hours").textContent = $("minutes").textContent = $("seconds").textContent = "00";
    return;
  }
  const diff = Math.max(0, Date.now() - dateValue(r));
  const total = Math.floor(diff / 1000);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  $("days").textContent = `${d} ${d === 1 ? "día" : "días"}`;
  $("hours").textContent = String(h).padStart(2, "0");
  $("minutes").textContent = String(m).padStart(2, "0");
  $("seconds").textContent = String(s).padStart(2, "0");
  $("since").textContent = "Desde el " + formatRecordDate(r);
}

function updateStats() {
  $("statTotal").textContent = String(records.length);
  if (records.length < 2) {
    $("statAvg").textContent = "—";
    $("statMax").textContent = records.length === 1
      ? formatDurationShort(Math.max(0, Date.now() - dateValue(records[0])))
      : "—";
    return;
  }
  const sorted = sortDesc(records);
  const gaps = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    gaps.push(Math.max(0, dateValue(sorted[i]) - dateValue(sorted[i + 1])));
  }
  const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  const max = Math.max(...gaps, Math.max(0, Date.now() - dateValue(sorted[0])));
  $("statAvg").textContent = formatDurationShort(avg);
  $("statMax").textContent = formatDurationShort(max);
}

function getFiltered(sorted) {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return sorted;
  return sorted.filter(r =>
    (r.person || "").toLowerCase().includes(q) ||
    (r.note || "").toLowerCase().includes(q) ||
    formatRecordDate(r).toLowerCase().includes(q)
  );
}

function render() {
  const sorted = sortDesc(records);
  const filtered = getFiltered(sorted);
  const latestId = sorted[0]?.id;

  $("count").textContent = searchQuery
    ? `${filtered.length} de ${sorted.length} ${sorted.length === 1 ? "registro" : "registros"}`
    : `${sorted.length} ${sorted.length === 1 ? "registro" : "registros"}`;

  if (!filtered.length) {
    $("history").innerHTML = `<div class="empty">${
      sorted.length
        ? "No se encontraron registros que coincidan con tu búsqueda."
        : "Todavía no hay registros. Cuando agregues uno, aparecerá aquí."
    }</div>`;
  } else {
    $("history").innerHTML = filtered.map(r => `
      <article class="item">
        <div class="itemtop">
          <div class="itemdate">${formatRecordDate(r)}</div>
          ${r.id === latestId ? '<span class="tag">Más reciente</span>' : ""}
        </div>
        ${r.person ? `<div class="person">Persona: ${esc(r.person)}</div>` : ""}
        ${r.note ? `<p class="note">${esc(r.note)}</p>` : ""}
        <div class="itemactions">
          <button class="btn secondary tiny" data-edit="${esc(r.id)}" type="button">Editar</button>
          <button class="btn danger tiny" data-delete="${esc(r.id)}" type="button">Eliminar</button>
        </div>
      </article>
    `).join("");
  }

  updateCounter();
  updateStats();
}

function openForm(record = null) {
  $("formPanel").hidden = false;
  if (record) {
    $("formTitle").textContent = "Editar registro";
    $("submitBtn").textContent = "Actualizar registro";
    $("editId").value = record.id;
    $("date").value = record.date;
    $("time").value = record.time || "";
    $("person").value = record.person || "";
    $("note").value = record.note || "";
  } else {
    $("formTitle").textContent = "Agregar un registro";
    $("submitBtn").textContent = "Guardar registro";
    $("editId").value = "";
    $("date").value = new Date().toLocaleDateString("en-CA");
    $("time").value = new Date().toTimeString().slice(0, 5);
    $("person").value = "";
    $("note").value = "";
  }
  $("formPanel").scrollIntoView({ behavior: "smooth", block: "start" });
  $("date").focus();
}

function closeForm() {
  $("formPanel").hidden = true;
  $("recordForm").reset();
  $("editId").value = "";
}

$("showForm").addEventListener("click", () => openForm());
$("cancel").addEventListener("click", closeForm);
$("closeFormX").addEventListener("click", closeForm);

$("quickNow").addEventListener("click", () => {
  const now = new Date();
  const entry = {
    id: generateId(),
    date: now.toLocaleDateString("en-CA"),
    time: now.toTimeString().slice(0, 5),
    person: "",
    note: ""
  };
  records.push(entry);
  try {
    saveRecords(records);
    render();
    showToast("Registro rápido guardado.");
  } catch {
    records.pop();
    alert("No se pudo guardar. Revisá el espacio disponible del navegador.");
  }
});

$("recordForm").addEventListener("submit", e => {
  e.preventDefault();
  const date = $("date").value;
  const time = $("time").value;
  const editId = $("editId").value;

  if (!date) {
    alert("Elegí una fecha.");
    return;
  }
  const when = new Date(date + (time ? "T" + time : "T00:00"));
  if (when > Date.now()) {
    alert("La fecha no puede estar en el futuro.");
    return;
  }

  const data = {
    date,
    time,
    person: $("person").value.trim(),
    note: $("note").value.trim()
  };

  if (editId) {
    const idx = records.findIndex(r => r.id === editId);
    if (idx !== -1) {
      const prev = records[idx];
      records[idx] = { ...prev, ...data };
      try {
        saveRecords(records);
        showToast("Registro actualizado.");
      } catch {
        records[idx] = prev;
        alert("No se pudo guardar los cambios.");
        return;
      }
    }
  } else {
    const newRec = { id: generateId(), ...data };
    records.push(newRec);
    try {
      saveRecords(records);
      showToast("Registro guardado.");
    } catch {
      records.pop();
      alert("No se pudo guardar. Revisá el espacio disponible del navegador.");
      return;
    }
  }

  closeForm();
  render();
});

$("history").addEventListener("click", e => {
  const editBtn = e.target.closest("[data-edit]");
  if (editBtn) {
    const rec = records.find(r => r.id === editBtn.dataset.edit);
    if (rec) openForm(rec);
    return;
  }
  const delBtn = e.target.closest("[data-delete]");
  if (delBtn) {
    if (!confirm("¿Eliminar este registro del historial?")) return;
    records = records.filter(r => r.id !== delBtn.dataset.delete);
    saveRecords(records);
    render();
    showToast("Registro eliminado.");
  }
});

$("searchInput").addEventListener("input", e => {
  searchQuery = e.target.value;
  render();
});

$("exportBtn").addEventListener("click", () => {
  if (!records.length) {
    showToast("No hay registros para exportar.");
    return;
  }
  exportRecordsToJson(records);
  showToast("Respaldo JSON descargado.");
});

$("importFile").addEventListener("change", async e => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    const text = await file.text();
    const imported = parseImportedJson(text);
    if (!imported.length) {
      alert("No se encontraron registros válidos en el archivo.");
      return;
    }
    const existingIds = new Set(records.map(r => r.id));
    let added = 0;
    for (const item of imported) {
      if (!existingIds.has(item.id)) {
        records.push(item);
        added++;
      }
    }
    saveRecords(records);
    render();
    showToast(`Importación lista: ${added} registro(s) nuevo(s).`);
  } catch (err) {
    alert("Error al importar el archivo: " + (err?.message || "JSON inválido"));
  }
});

$("clearAllBtn").addEventListener("click", () => {
  if (!records.length) return;
  if (!confirm("¿Seguro que querés borrar todos los registros de este navegador?")) return;
  records = [];
  saveRecords(records);
  render();
  showToast("Todos los registros fueron eliminados.");
});

render();
setInterval(updateCounter, 1000);
