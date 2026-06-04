// Per-foreign-currency-unit tolerance: the bank's effective FX rate may drift
// by N INR per unit of the receipt's currency. Window stays constant in rate
// space regardless of receipt size (e.g. ±10 INR/USD → rate window 89.85–109.85).
const TOLERANCE_INR_PER_UNIT = {
  USD: 10,
  HKD: 5,
};

// INR receipts have no FX drift (1:1); small fixed fudge for rounding.
const TOLERANCE_FIXED_INR = {
  INR: 5,
};

const CATEGORY_PREFIXES = new Set(["PerDiem", "Business", "Misc"]);

function tokenToWords(token) {
  return String(token)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/\s+/)
    .map((w) => w.toLowerCase())
    .filter((w) => w.length >= 3);
}

function normDescription(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function descriptionMatchesFilename(description, parsed) {
  const normDesc = normDescription(description);
  if (!normDesc || !parsed?.ok || !Array.isArray(parsed.tokens)) return false;
  const matchTokens = parsed.tokens
    .slice(1, -1)
    .filter((t) => !CATEGORY_PREFIXES.has(t));
  for (const token of matchTokens) {
    for (const word of tokenToWords(token)) {
      if (normDesc.includes(word)) return true;
    }
  }
  return false;
}

function daysBetween(a, b) {
  const dayA = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const dayB = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return (dayA - dayB) / 86400000;
}

export function findCandidates(parsed, rows, { dayDelta = 0 } = {}) {
  if (!parsed.ok) {
    return { dateMatches: [], amountCandidates: [], usedAmountFilter: false };
  }

  const dateMatches = rows.filter((r) => {
    if (!r.date) return false;
    if (dayDelta === 0) {
      return (
        r.date.getDate() === parsed.date.day &&
        r.date.getMonth() + 1 === parsed.date.month
      );
    }
    return Math.abs(daysBetween(r.date, parsed.date.jsDate)) <= dayDelta;
  });

  const perUnit = TOLERANCE_INR_PER_UNIT[parsed.currency];
  const fixed = TOLERANCE_FIXED_INR[parsed.currency];
  const tolerance =
    perUnit != null ? parsed.originalAmount * perUnit : fixed;
  const canFilterByAmount = parsed.inrAmount != null && tolerance != null;

  let amountCandidates = [];
  if (canFilterByAmount) {
    amountCandidates = dateMatches.filter(
      (r) => r.amount != null && Math.abs(r.amount - parsed.inrAmount) <= tolerance
    );
  }

  return {
    dateMatches,
    amountCandidates,
    usedAmountFilter: canFilterByAmount,
  };
}
