export function formatParsedDate(parsed) {
  if (!parsed.ok) return "";
  const dd = String(parsed.date.day).padStart(2, "0");
  const mm = String(parsed.date.month).padStart(2, "0");
  return `${dd}.${mm}.${parsed.date.year}`;
}

export function formatTxnDate(d) {
  if (!(d instanceof Date) || isNaN(d.getTime())) return d ?? "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${d.getFullYear()}`;
}
