import { verifyMatch } from "../agents/matchVerifier.js";

const LABEL = {
  Approved: "Verified and Approved",
  Rejected: "Verified and Rejected",
};

/**
 * Third pass: for every matched row, ask the verify agent whether the
 * filename actually corresponds to the bank description.
 */
export async function runVerifyPass({ matchedByRow, transactions }) {
  const verdictByRow = new Map();
  let approved = 0;
  let rejected = 0;

  for (const [rowIndex, hit] of matchedByRow.entries()) {
    const tx = transactions.find((t) => t.rowIndex === rowIndex);
    const verdict = await verifyMatch({
      filename: hit.filename,
      parsed: hit.parsed,
      description: tx?.description ?? "",
    });
    const label = LABEL[verdict.verified] || LABEL.Rejected;
    verdictByRow.set(rowIndex, { label, reasoning: verdict.reasoning });
    if (verdict.verified === "Approved") approved++;
    else rejected++;
    const tail = verdict.reasoning ? ` (${verdict.reasoning})` : "";
    console.log(`[verify] ${hit.filename} ↔ row ${rowIndex} → ${label}${tail}`);
  }

  return { verdictByRow, approved, rejected };
}
