import fs from "node:fs";
import xlsx from "xlsx";

function pickKey(obj, candidates) {
  const keys = Object.keys(obj);
  for (const cand of candidates) {
    const found = keys.find((k) => k.trim().toLowerCase() === cand.toLowerCase());
    if (found) return found;
  }
  return null;
}

function toDate(value) {
  if (value instanceof Date) return value;
  if (typeof value === "number") {
    const parsed = xlsx.SSF.parse_date_code(value);
    if (parsed) return new Date(parsed.y, parsed.m - 1, parsed.d);
  }
  if (typeof value === "string") {
    const d = new Date(value);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

export function readTransactions(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`transactions.xlsx not found at ${filePath}`);
  }
  const wb = xlsx.readFile(filePath, { cellDates: true });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const json = xlsx.utils.sheet_to_json(sheet, { defval: null, raw: true });

  if (json.length === 0) return [];

  const sample = json[0];
  const dateKey = pickKey(sample, ["Date"]);
  const descKey = pickKey(sample, ["Description", "Desc", "Details"]);
  const amountKey = pickKey(sample, ["Amount", "Amount (INR)", "AmountINR", "INR"]);

  if (!dateKey || !descKey || !amountKey) {
    throw new Error(
      `transactions.xlsx must contain Date, Description, Amount columns. Found: ${Object.keys(sample).join(", ")}`
    );
  }

  const rows = json.map((row, i) => {
    const date = toDate(row[dateKey]);
    const amountRaw = row[amountKey];
    const amount = typeof amountRaw === "number" ? amountRaw : parseFloat(amountRaw);
    return {
      rowIndex: i + 2,
      date,
      description: row[descKey] != null ? String(row[descKey]) : "",
      amount: isNaN(amount) ? null : amount,
      raw: row,
    };
  });

  return rows.filter((r) => r.date != null);
}
