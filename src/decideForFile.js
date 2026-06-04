import { findCandidates, descriptionMatchesFilename } from "./matching/matcher.js";
import { classifyByKeyword } from "./categoryRules.js";

/**
 * decideForFile — route a single receipt through:
 *   (1) keyword rules → (2) vendor cache → (3) LLM fallback for classification
 *   matching is purely local (auto-match unique candidate; otherwise orphan)
 */
export async function decideForFile({
  parsed,
  transactions,
  vendorCache,
  claimedRows,
  claimedBy,
  classify,
}) {
  if (!parsed.ok) {
    return {
      matchedRowIndex: null,
      category: "Unknown",
      confidence: "low",
      reasoning: `[parse-fail] ${parsed.reason || ""}`.trim(),
      matchStatus: "No Match",
      tags: ["parse-fail"],
      llmCalled: false,
    };
  }

  const tags = [];
  const reasonParts = [];
  let llmCalled = false;

  let { category, confidence } = await resolveCategory({
    parsed,
    vendorCache,
    classify,
    tags,
    reasonParts,
    onLlmCalled: () => { llmCalled = true; },
  });

  const { matchedRowIndex, matchStatus } = resolveMatch({
    parsed,
    transactions,
    claimedRows,
    claimedBy,
    tags,
    reasonParts,
  });

  const tagPrefix = tags.length ? `[${tags.join("][")}] ` : "";
  const reasoning = (tagPrefix + reasonParts.join("; ")).trim();

  return { matchedRowIndex, category, confidence, reasoning, matchStatus, tags, llmCalled };
}

async function resolveCategory({ parsed, vendorCache, classify, tags, reasonParts, onLlmCalled }) {
  const isPerDiem = Array.isArray(parsed.tokens) &&
    parsed.tokens.some((t) => String(t).toLowerCase() === "perdiem");
  const keywordHit = isPerDiem ? null : classifyByKeyword(parsed);
  const vendorKey = parsed.vendor.toLowerCase();

  if (isPerDiem) {
    tags.push("perdiem-rule");
    reasonParts.push("PerDiem prefix → Food");
    return { category: "Food", confidence: "high" };
  }

  if (keywordHit) {
    tags.push("keyword-match");
    reasonParts.push(`keyword "${keywordHit.matchedKeyword}" → ${keywordHit.category}`);
    return { category: keywordHit.category, confidence: "high" };
  }

  if (vendorCache.has(vendorKey)) {
    const cached = vendorCache.get(vendorKey);
    tags.push("cache-hit");
    reasonParts.push(`vendor "${parsed.vendor}" cached → ${cached.category}`);
    return { category: cached.category, confidence: cached.confidence || "high" };
  }

  onLlmCalled();
  const result = await classify({ parsed });
  const category = result.category || "Unknown";
  const confidence = result.confidence || "low";
  tags.push("llm-classify");
  if (result.reasoning) reasonParts.push(result.reasoning);
  if (result.reasoning === "Ollama API error") tags.push("llm-error");
  if (category !== "Unknown") {
    vendorCache.set(vendorKey, { category, confidence, reasoning: result.reasoning || "" });
  }
  return { category, confidence };
}

function resolveMatch({ parsed, transactions, claimedRows, claimedBy, tags, reasonParts }) {
  const rawCandidates = findCandidates(parsed, transactions);
  const amountCandidates = rawCandidates.amountCandidates.filter((c) => !claimedRows.has(c.rowIndex));
  const dateMatches = rawCandidates.dateMatches.filter((c) => !claimedRows.has(c.rowIndex));

  const allAmountCandidatesClaimed =
    rawCandidates.amountCandidates.length > 0 && amountCandidates.length === 0;

  if (amountCandidates.length === 1) {
    const candidate = amountCandidates[0];
    if (descriptionMatchesFilename(candidate.description, parsed)) {
      tags.push("auto-match");
      reasonParts.push(`unique amount candidate (row ${candidate.rowIndex}); description verified`);
      return { matchedRowIndex: candidate.rowIndex, matchStatus: "Matched" };
    }
    tags.push("desc-mismatch");
    reasonParts.push(
      `amount candidate row ${candidate.rowIndex} ("${String(candidate.description).slice(0, 40)}") does not mention vendor "${parsed.vendor}" — declined`
    );
    return { matchedRowIndex: null, matchStatus: "Description Mismatch" };
  }

  if (amountCandidates.length > 1) {
    const descCandidates = amountCandidates.filter((c) =>
      descriptionMatchesFilename(c.description, parsed)
    );
    if (descCandidates.length === 1) {
      tags.push("desc-tiebreak");
      reasonParts.push(
        `description matched vendor — picked row ${descCandidates[0].rowIndex} from ${amountCandidates.length} amount candidates`
      );
      return { matchedRowIndex: descCandidates[0].rowIndex, matchStatus: "Matched" };
    }
    if (descCandidates.length === 0) {
      tags.push("desc-mismatch");
      reasonParts.push(
        `${amountCandidates.length} amount candidates (rows ${amountCandidates.map((c) => c.rowIndex).join(", ")}) — none mention vendor "${parsed.vendor}"`
      );
      return { matchedRowIndex: null, matchStatus: "Description Mismatch" };
    }
    reasonParts.push(
      `${amountCandidates.length} amount candidates; description matched ${descCandidates.length} (rows ${descCandidates.map((c) => c.rowIndex).join(", ")}) — still ambiguous, manual review`
    );
    return { matchedRowIndex: null, matchStatus: "Multiple Candidates" };
  }

  if (allAmountCandidatesClaimed) {
    const claimer = rawCandidates.amountCandidates
      .map((c) => claimedBy.get(c.rowIndex))
      .filter(Boolean)[0];
    tags.push("duplicate");
    return {
      matchedRowIndex: null,
      matchStatus: claimer
        ? `Duplicate (row already claimed by ${claimer})`
        : "Duplicate (row already claimed)",
    };
  }

  if (dateMatches.length > 0) {
    reasonParts.push(
      `${dateMatches.length} date-only candidate(s): rows ${dateMatches.map((c) => c.rowIndex).join(", ")}`
    );
    return { matchedRowIndex: null, matchStatus: "Date Only Match" };
  }

  return { matchedRowIndex: null, matchStatus: "No Match" };
}
