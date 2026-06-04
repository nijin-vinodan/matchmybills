import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { OLLAMA } from "../config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROMPTS_DIR = path.resolve(__dirname, "../prompts");

const SYSTEM_PROMPT = fs.readFileSync(
  path.join(PROMPTS_DIR, "match-verifier.system.md"),
  "utf8"
).trim();

const USER_PROMPT_TEMPLATE = fs.readFileSync(
  path.join(PROMPTS_DIR, "match-verifier.user.md"),
  "utf8"
);

function buildUserPrompt({ filename, parsed, description }) {
  const payload = {
    filename,
    vendor: parsed?.ok ? parsed.vendor : null,
    tokens: parsed?.ok ? parsed.tokens : [],
    transaction_description: description ?? "",
  };
  return USER_PROMPT_TEMPLATE.split("{{MATCH_JSON}}").join(
    JSON.stringify(payload, null, 2)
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

function normalizeVerdict(value) {
  const v = String(value || "").trim().toLowerCase();
  if (v.startsWith("approve") || v === "approved" || v === "yes" || v === "true") return "Approved";
  if (v.startsWith("reject") || v === "rejected" || v === "no" || v === "false") return "Rejected";
  return null;
}

export async function verifyMatch({ filename, parsed, description }) {
  const fallback = {
    verified: "Rejected",
    reasoning: "Ollama API error",
  };

  try {
    const body = {
      model: OLLAMA.verifierModel,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt({ filename, parsed, description }) },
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
      console.error(`[verify-error] ${filename}: HTTP ${res.status} ${text.slice(0, 200)}`);
      return fallback;
    }

    const json = await res.json();
    const content = json?.message?.content;
    if (!content) {
      console.warn(`[verify-warn] ${filename}: empty content`);
      return fallback;
    }

    const result = extractJson(content);
    const verdict = normalizeVerdict(result.verified) || "Rejected";
    return {
      verified: verdict,
      reasoning: result.reasoning || "",
    };
  } catch (err) {
    console.error(`[verify-error] ${filename}: ${err.message}`);
    return fallback;
  }
}

