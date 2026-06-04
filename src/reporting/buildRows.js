import { formatTxnDate, formatParsedDate } from "../io/formatDates.js";

export function buildResultsRows({ transactions, matchedByRow, verdictByRow }) {
  return transactions.map((tx) => {
    const hit = matchedByRow.get(tx.rowIndex);
    if (!hit) {
      return {
        txnDate: formatTxnDate(tx.date),
        txnDescription: tx.description,
        txnAmount: tx.amount,
        currency: "",
        originalAmount: "",
        filename: "",
        category: "",
        vendor: "",
        tokens: "",
        confidence: "",
        reasoning: "",
        matchStatus: "Unmatched (no receipt)",
        verified: "",
      };
    }
    const { decision, parsed, filename } = hit;
    return {
      txnDate: formatTxnDate(tx.date),
      txnDescription: tx.description,
      txnAmount: tx.amount,
      currency: parsed.ok ? parsed.currency : "",
      originalAmount: parsed.ok ? parsed.originalAmount : "",
      filename,
      category: decision.category,
      vendor: parsed.ok ? parsed.vendor : "",
      tokens: parsed.ok ? parsed.tokens : [],
      confidence: decision.confidence,
      reasoning: decision.reasoning,
      matchStatus: "Matched",
      verified: verdictByRow.get(tx.rowIndex)?.label ?? "",
    };
  });
}

export function buildOrphanRows(orphans) {
  return orphans.map(({ decision, parsed, filename }) => ({
    filename,
    parsedDate: formatParsedDate(parsed),
    vendor: parsed.ok ? parsed.vendor : "",
    currency: parsed.ok ? parsed.currency : "",
    originalAmount: parsed.ok ? parsed.originalAmount : "",
    inrAmount: parsed.ok && parsed.inrAmount != null ? parsed.inrAmount : "",
    tokens: parsed.ok ? parsed.tokens : [],
    category: decision.category,
    confidence: decision.confidence,
    reasoning: decision.reasoning,
    matchStatus: decision.matchStatus,
  }));
}
