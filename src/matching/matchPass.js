import { parseFilename } from "../filenameParser.js";
import { decideForFile } from "../decideForFile.js";
import { classifyExpense } from "../agents/expenseClassifier.js";

export async function runMatchPass({ files, transactions }) {
  const vendorCache = new Map();
  const claimedRows = new Set();
  const claimedBy = new Map();
  const matchedByRow = new Map();
  const orphans = [];
  let llmCallCount = 0;

  for (let i = 0; i < files.length; i++) {
    const filename = files[i];
    const parsed = parseFilename(filename);

    const decision = await decideForFile({
      parsed,
      transactions,
      vendorCache,
      claimedRows,
      claimedBy,
      classify: classifyExpense,
    });

    if (decision.llmCalled) llmCallCount++;

    if (parsed.ok) {
      const tagSuffix = decision.tags.length ? ` [${decision.tags.join(", ")}]` : "";
      console.log(
        `[${i + 1}/${files.length}] ${filename} → ${decision.matchStatus} (${decision.category}, ${decision.confidence})${tagSuffix}`
      );
    } else {
      console.warn(`[${i + 1}/${files.length}] ${filename} → parse failed (${parsed.reason})`);
    }

    if (decision.matchedRowIndex != null && decision.matchStatus === "Matched") {
      claimedRows.add(decision.matchedRowIndex);
      claimedBy.set(decision.matchedRowIndex, filename);
      matchedByRow.set(decision.matchedRowIndex, { decision, parsed, filename });
    } else {
      orphans.push({ decision, parsed, filename });
    }
  }

  return { matchedByRow, orphans, claimedRows, claimedBy, llmCallCount };
}
