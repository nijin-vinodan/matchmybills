import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";

const RESULTS_HEADERS = [
  "Date",
  "Description",
  "Amount",
  "Currency",
  "Original Amount",
  "Filename",
  "Category",
  "Vendor",
  "Tokens",
  "Confidence",
  "Reasoning",
  "Match Status",
  "Verified",
];

const RESULTS_COL_WIDTHS = [
  { wch: 12 }, // Date
  { wch: 36 }, // Description
  { wch: 12 }, // Amount
  { wch: 8 },  // Currency
  { wch: 14 }, // Original Amount
  { wch: 36 }, // Filename
  { wch: 16 }, // Category
  { wch: 18 }, // Vendor
  { wch: 32 }, // Tokens
  { wch: 10 }, // Confidence
  { wch: 50 }, // Reasoning
  { wch: 22 }, // Match Status
  { wch: 24 }, // Verified
];

const ORPHAN_HEADERS = [
  "Filename",
  "Parsed Date",
  "Vendor",
  "Currency",
  "Original Amount",
  "INR Amount",
  "Tokens",
  "Category",
  "Confidence",
  "Reasoning",
  "Match Status",
];

const ORPHAN_COL_WIDTHS = [
  { wch: 36 }, // Filename
  { wch: 12 }, // Parsed Date
  { wch: 18 }, // Vendor
  { wch: 8 },  // Currency
  { wch: 14 }, // Original Amount
  { wch: 12 }, // INR Amount
  { wch: 32 }, // Tokens
  { wch: 16 }, // Category
  { wch: 10 }, // Confidence
  { wch: 50 }, // Reasoning
  { wch: 30 }, // Match Status
];

function resultsRowToArray(r) {
  return [
    r.txnDate ?? "",
    r.txnDescription ?? "",
    r.txnAmount ?? "",
    r.currency ?? "",
    r.originalAmount ?? "",
    r.filename ?? "",
    r.category ?? "",
    r.vendor ?? "",
    Array.isArray(r.tokens) ? r.tokens.join("|") : (r.tokens ?? ""),
    r.confidence ?? "",
    r.reasoning ?? "",
    r.matchStatus ?? "",
    r.verified ?? "",
  ];
}

function orphanRowToArray(r) {
  return [
    r.filename ?? "",
    r.parsedDate ?? "",
    r.vendor ?? "",
    r.currency ?? "",
    r.originalAmount ?? "",
    r.inrAmount ?? "",
    Array.isArray(r.tokens) ? r.tokens.join("|") : (r.tokens ?? ""),
    r.category ?? "",
    r.confidence ?? "",
    r.reasoning ?? "",
    r.matchStatus ?? "",
  ];
}

export function writeResults({ results, orphans }, outPath) {
  const dir = path.dirname(outPath);
  fs.mkdirSync(dir, { recursive: true });

  const resultsAOA = [RESULTS_HEADERS, ...results.map(resultsRowToArray)];
  const resultsSheet = xlsx.utils.aoa_to_sheet(resultsAOA);
  resultsSheet["!cols"] = RESULTS_COL_WIDTHS;

  const orphansAOA = [ORPHAN_HEADERS, ...orphans.map(orphanRowToArray)];
  const orphansSheet = xlsx.utils.aoa_to_sheet(orphansAOA);
  orphansSheet["!cols"] = ORPHAN_COL_WIDTHS;

  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, resultsSheet, "Results");
  xlsx.utils.book_append_sheet(wb, orphansSheet, "Unmatched Receipts");
  xlsx.writeFile(wb, outPath);
}
