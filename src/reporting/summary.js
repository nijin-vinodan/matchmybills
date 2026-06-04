function tallyOrphanStatuses(orphans) {
  const counts = {};
  for (const o of orphans) {
    const key = o.decision.matchStatus.startsWith("Duplicate") ? "Duplicate" : o.decision.matchStatus;
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

function tallyCategories({ matchedByRow, orphans }) {
  const counts = {};
  for (const { decision } of matchedByRow.values()) {
    counts[decision.category] = (counts[decision.category] || 0) + 1;
  }
  for (const { decision } of orphans) {
    counts[decision.category] = (counts[decision.category] || 0) + 1;
  }
  return counts;
}

export function printSummary({
  transactions,
  files,
  matchedByRow,
  orphans,
  driftRescues,
  verifyApproved,
  verifyRejected,
  llmCallCount,
  outputFile,
}) {
  const matchedTxnCount = matchedByRow.size;
  const unmatchedTxnCount = transactions.length - matchedTxnCount;
  const orphanCount = orphans.length;

  console.log("\n=== Summary ===");
  console.log(`Transactions: ${transactions.length} (${matchedTxnCount} matched, ${unmatchedTxnCount} unmatched)`);
  console.log(`Receipts:     ${files.length} (${matchedTxnCount} claimed a row, ${orphanCount} orphans)`);
  console.log(`Date-drift rescues (2nd pass, ±2 days): ${driftRescues}`);
  console.log(`Verification: ${verifyApproved} approved, ${verifyRejected} rejected (of ${matchedTxnCount} matched)`);
  console.log(`LLM calls:    ${llmCallCount} / ${files.length} (only for novel vendors not in keyword table or cache)`);

  if (orphanCount > 0) {
    console.log(`Orphan breakdown:`);
    Object.entries(tallyOrphanStatuses(orphans)).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
  }

  console.log(`Category breakdown:`);
  Object.entries(tallyCategories({ matchedByRow, orphans })).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
  console.log(`\nResults written to ${outputFile}`);
}
