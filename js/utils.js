export function dateValue(r) {
  return new Date(r.date + (r.time ? "T" + r.time : "T00:00"));
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

export function generateId() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
}

export function formatRecordDate(r) {
  return dateValue(r).toLocaleString("es-PY", {
    dateStyle: "long",
    timeStyle: r.time ? "short" : undefined
  });
}

export function formatDurationShort(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "—";
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function sortDesc(records) {
  return [...records].sort((a, b) => dateValue(b) - dateValue(a));
}
