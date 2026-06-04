import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// Resolve env-provided paths: expand ~, then resolve relative paths against
// the project root so the script behaves the same regardless of cwd.
function resolvePath(envValue, defaultRel) {
  let raw = envValue && envValue.trim() ? envValue.trim() : defaultRel;
  if (raw.startsWith("~/") || raw === "~") {
    raw = path.join(os.homedir(), raw.slice(1));
  }
  return path.isAbsolute(raw) ? raw : path.resolve(ROOT, raw);
}

export const PATHS = {
  inputDir: resolvePath(process.env.INPUT_DIR, "input"),
  transactionsFile: resolvePath(process.env.TRANSACTIONS_FILE, "transactions.xlsx"),
  outputFile: resolvePath(process.env.OUTPUT_FILE, "output/results.xlsx"),
};

const DEFAULT_MODEL = process.env.OLLAMA_MODEL || "llama3.2";

export const OLLAMA = {
  host: process.env.OLLAMA_HOST || "http://localhost:11434",
  classifierModel: process.env.OLLAMA_CLASSIFIER_MODEL || DEFAULT_MODEL,
  verifierModel: process.env.OLLAMA_VERIFIER_MODEL || DEFAULT_MODEL,
};

export function logLlmConfig() {
  console.log(`  ollama host:  ${OLLAMA.host}`);
  console.log(`  classifier:   ${OLLAMA.classifierModel}`);
  console.log(`  verifier:     ${OLLAMA.verifierModel}`);
}
