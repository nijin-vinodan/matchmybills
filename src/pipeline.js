import { PATHS, logLlmConfig } from "./config.js";
import { listInputFiles } from "./io/listInputFiles.js";
import { readTransactions } from "./io/excelReader.js";
import { writeResults } from "./io/excelWriter.js";
import { runMatchPass } from "./matching/matchPass.js";
import { runDriftRescuePass } from "./matching/driftRescuePass.js";
import { runVerifyPass } from "./matching/verifyPass.js";
import { buildResultsRows, buildOrphanRows } from "./reporting/buildRows.js";
import { printSummary } from "./reporting/summary.js";

const EXT_REGEX = /\.[a-zA-Z]{2,5}$/;

function logStartup(files) {
  console.log(`MatchMyBills — starting`);
  console.log(`  input:        ${PATHS.inputDir}`);
  console.log(`  transactions: ${PATHS.transactionsFile}`);
  console.log(`  output:       ${PATHS.outputFile}`);
  logLlmConfig();

  const noExtCount = files.filter((f) => !EXT_REGEX.test(f)).length;
  if (noExtCount > 0) {
    console.log(`Found ${files.length} receipt file(s) (${files.length - noExtCount} with extension, ${noExtCount} without — both are processed).`);
  } else {
    console.log(`Found ${files.length} receipt file(s).`);
  }
}

export async function runPipeline() {
  let transactions;
  try {
    transactions = readTransactions(PATHS.transactionsFile);
  } catch (err) {
    console.error(`Failed to read transactions.xlsx: ${err.message}`);
    process.exit(1);
  }

  const files = listInputFiles(PATHS.inputDir);
  logStartup(files);
  console.log(`Loaded ${transactions.length} transactions.`);

  const { matchedByRow, orphans, claimedRows, claimedBy, llmCallCount } =
    await runMatchPass({ files, transactions });

  const { stillOrphans, driftRescues } = runDriftRescuePass({
    orphans, transactions, matchedByRow, claimedRows, claimedBy,
  });

  const { verdictByRow, approved: verifyApproved, rejected: verifyRejected } =
    await runVerifyPass({ matchedByRow, transactions });

  writeResults(
    {
      results: buildResultsRows({ transactions, matchedByRow, verdictByRow }),
      orphans: buildOrphanRows(stillOrphans),
    },
    PATHS.outputFile,
  );

  printSummary({
    transactions,
    files,
    matchedByRow,
    orphans: stillOrphans,
    driftRescues,
    verifyApproved,
    verifyRejected,
    llmCallCount,
    outputFile: PATHS.outputFile,
  });
}
