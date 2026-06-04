import { findCandidates, descriptionMatchesFilename } from "./matcher.js";

const DAY_MS = 86400000;

/**
 * Second pass: widens the date window to ±2 days for orphan receipts to
 * absorb timezone drift between receipt upload time and bank posting date.
 * Mutates matchedByRow, claimedRows, claimedBy in place and returns the
 * still-orphan list plus a rescue count.
 */
export function runDriftRescuePass({ orphans, transactions, matchedByRow, claimedRows, claimedBy }) {
  let driftRescues = 0;
  const stillOrphans = [];

  for (const orphan of orphans) {
    if (!orphan.parsed?.ok) {
      stillOrphans.push(orphan);
      continue;
    }

    const raw = findCandidates(orphan.parsed, transactions, { dayDelta: 2 });
    const unclaimed = raw.amountCandidates.filter((c) => !claimedRows.has(c.rowIndex));
    const descMatched = unclaimed.filter((c) =>
      descriptionMatchesFilename(c.description, orphan.parsed)
    );

    if (descMatched.length !== 1) {
      stillOrphans.push(orphan);
      continue;
    }

    const winner = descMatched[0];
    const drift = Math.round((winner.date - orphan.parsed.date.jsDate) / DAY_MS);
    const driftStr = `${drift > 0 ? "+" : ""}${drift}d`;
    claimedRows.add(winner.rowIndex);
    claimedBy.set(winner.rowIndex, orphan.filename);
    const decision = {
      ...orphan.decision,
      matchedRowIndex: winner.rowIndex,
      matchStatus: "Matched",
      tags: [...orphan.decision.tags, "date-drift"],
      reasoning:
        orphan.decision.reasoning +
        `; [date-drift] rescued row ${winner.rowIndex} on ${winner.date.toISOString().slice(0, 10)} (${driftStr} from receipt)`,
    };
    matchedByRow.set(winner.rowIndex, { decision, parsed: orphan.parsed, filename: orphan.filename });
    driftRescues++;
    console.log(`[rescue] ${orphan.filename} → Matched row ${winner.rowIndex} (drift ${driftStr})`);
  }

  return { stillOrphans, driftRescues };
}
