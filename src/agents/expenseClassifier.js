import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { OLLAMA } from "../config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROMPTS_DIR = path.resolve(__dirname, "../prompts");

const SYSTEM_PROMPT = fs.readFileSync(
  path.join(PROMPTS_DIR, "expense-classifier.system.md"),
  "utf8"
).trim();

const USER_PROMPT_TEMPLATE = fs.readFileSync(
  path.join(PROMPTS_DIR, "expense-classifier.user.md"),
  "utf8"
);

function buildUserPrompt(parsed) {
  const parsedSummary = parsed.ok
    ? {
        filename: parsed.raw,
        vendor: parsed.vendor,
        tokens: parsed.tokens,
        currency: parsed.currency,
        original_amount: parsed.originalAmount,
      }
    : { filename: parsed.raw, parse_error: parsed.reason };

  return USER_PROMPT_TEMPLATE.split("{{RECEIPT_JSON}}").join(
    JSON.stringify(parsedSummary, null, 2)
  );
}

function extractJson(text) {
  let s = String(text).trim();
  if (s.startsWith("```")) {
    s = s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  }
  const firstBrace = s.indexOf("{");
  const lastBrace = s.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    s = s.slice(firstBrace, lastBrace + 1);
  }
  return JSON.parse(s);
}

export async function classifyExpense({ parsed }) {
  const fallback = {
    category: "Unknown",
    confidence: "low",
    reasoning: "Ollama API error",
  };

  try {
    const body = {
      model: OLLAMA.classifierModel,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(parsed) },
      ],
      stream: false,
      format: "json",
      options: { temperature: 0 },
    };

    const res = await fetch(`${OLLAMA.host}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error(`[ollama-error] ${parsed.raw || "unknown"}: HTTP ${res.status} ${text.slice(0, 200)}`);
      return fallback;
    }

    const json = await res.json();
    const content = json?.message?.content;
    if (!content) {
      console.warn(`[ollama-warn] ${parsed.raw}: empty content`);
      return fallback;
    }

    const result = extractJson(content);
    return {
      category: result.category || "Unknown",
      confidence: result.confidence || "low",
      reasoning: result.reasoning || "",
    };
  } catch (err) {
    console.error(`[ollama-error] ${parsed.raw || "unknown"}: ${err.message}`);
    return fallback;
  }
}

