const KEY = "last-time-records-v2";
const LEGACY_KEY = "last-time-records-v1";

export function loadRecords() {
  try {
    let raw = localStorage.getItem(KEY);
    if (!raw) {
      // Migra automáticamente datos de la versión anterior si existen
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        raw = legacy;
        localStorage.setItem(KEY, legacy);
      }
    }
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecords(records) {
  localStorage.setItem(KEY, JSON.stringify(records));
}

export function exportRecordsToJson(records) {
  const payload = {
    app: "LAST TIME",
    version: 2,
    exportedAt: new Date().toISOString(),
    records
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toLocaleDateString("en-CA");
  a.href = url;
  a.download = `last-time-respaldo-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportedJson(text) {
  const parsed = JSON.parse(text);
  const list = Array.isArray(parsed) ? parsed : parsed?.records;
  if (!Array.isArray(list)) {
    throw new Error("El archivo no tiene el formato esperado.");
  }
  return list
    .filter(item => item && typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date))
    .map(item => ({
      id: typeof item.id === "string" && item.id ? item.id : String(Date.now()) + Math.random().toString(16).slice(2),
      date: item.date,
      time: typeof item.time === "string" ? item.time : "",
      person: typeof item.person === "string" ? item.person.slice(0, 80) : "",
      note: typeof item.note === "string" ? item.note.slice(0, 500) : ""
    }));
}
