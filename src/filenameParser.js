const KNOWN_CATEGORY_PREFIXES = ["PerDiem", "Business", "Misc"];

// Alphabetic-only and length-bounded so we don't strip numeric decimals like ".00"
// or the wrong dot from sub-dotted names like "12.05-MakeMyTrip-INR4250.75.pdf".
// Filenames without an extension are passed through unchanged and parse normally.
const EXTENSION_REGEX = /\.[a-zA-Z]{2,5}$/;

const FX_TO_INR = {
  USD: 99.85,
  HKD: 12.76,
  INR: 1,
};

const CURRENCY_REGEX = /^(USD|HKD|INR|EUR|GBP|SGD)(\d+(?:\.\d+)?)$/i;
const DATE_REGEX = /^(\d{1,2})\.(\d{1,2})$/;

export function parseFilename(filename) {
  const raw = filename;
  const stem = filename.replace(EXTENSION_REGEX, "");
  const tokens = stem.split("-").filter(Boolean);

  if (tokens.length < 3) {
    return { ok: false, reason: "fewer than 3 tokens", raw };
  }

  const dateMatch = tokens[0].match(DATE_REGEX);
  if (!dateMatch) {
    return { ok: false, reason: `first token "${tokens[0]}" is not DD.MM`, raw };
  }
  const day = parseInt(dateMatch[1], 10);
  const month = parseInt(dateMatch[2], 10);
  if (day < 1 || day > 31 || month < 1 || month > 12) {
    return { ok: false, reason: `invalid date ${day}.${month}`, raw };
  }

  const lastToken = tokens[tokens.length - 1];
  const currencyMatch = lastToken.match(CURRENCY_REGEX);
  if (!currencyMatch) {
    return { ok: false, reason: `last token "${lastToken}" is not <Currency><Amount>`, raw };
  }
  const currency = currencyMatch[1].toUpperCase();
  const originalAmount = parseFloat(currencyMatch[2]);

  const middle = tokens.slice(1, -1);
  let middleAfterCategory = [...middle];
  if (middleAfterCategory.length > 1 && KNOWN_CATEGORY_PREFIXES.includes(middleAfterCategory[0])) {
    middleAfterCategory = middleAfterCategory.slice(1);
  }
  const vendor = middleAfterCategory[0] ?? null;
  if (!vendor) {
    return { ok: false, reason: "no vendor token found", raw };
  }

  const fxRate = FX_TO_INR[currency];
  const inrAmount = fxRate != null ? Math.round(originalAmount * fxRate * 100) / 100 : null;

  const currentYear = new Date().getFullYear();

  return {
    ok: true,
    raw,
    date: { day, month, year: currentYear, jsDate: new Date(currentYear, month - 1, day) },
    vendor,
    tokens,
    currency,
    originalAmount,
    inrAmount,
  };
}

export const __test = { KNOWN_CATEGORY_PREFIXES, FX_TO_INR };
